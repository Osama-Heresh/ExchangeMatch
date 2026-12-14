import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import {
  createDefaultOrganizationSubscription,
  createEmptyUsagePeriod,
  evaluateFeatureEntitlement,
  evaluateQuotaCheck,
  getCurrentPeriodKey,
  resolveEffectiveEntitlements,
} from '../src/engine/entitlements.ts';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  PLAN_ORDER,
  getPlanDefinition,
} from '../src/engine/subscriptionPlans.ts';
import type {
  BillingInterval,
  BillingLifecycleEvent,
  OrganizationBillingOverview,
  OrganizationSubscription,
  OrganizationUsagePeriod,
  PlanEntitlementFeatures,
  PlanQuotas,
  PlatformSubscriptionAdminOverview,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
  SubscriptionStatus,
  UsageMetricKey,
} from '../src/types/billing.ts';
import type { VerifiedCaller } from './authMiddleware.ts';
import { getFirebaseAdminServices } from './firebaseAdmin.ts';
import { getPaymentProviderAdapter } from './paymentProvider.ts';
import { WorkspaceHttpError, assertSafeId, sanitizeShortString } from './workspaceService.ts';

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

// Isolated in-memory development/test adapter store used ONLY when Firebase Admin is not configured.
// Never bypasses requireAuth / requireOrgRole / requirePlatformRole middleware.
const devPlanOverrides = new Map<SubscriptionPlanId, SubscriptionPlanDefinition>();
const devSubscriptions = new Map<string, OrganizationSubscription>();
const devUsagePeriods = new Map<string, OrganizationUsagePeriod>();
const devBillingEvents = new Map<string, BillingLifecycleEvent[]>();

export function resetDevBillingStoreForTests(): void {
  devPlanOverrides.clear();
  devSubscriptions.clear();
  devUsagePeriods.clear();
  devBillingEvents.clear();
}

function usageKey(orgId: string, periodKey = getCurrentPeriodKey()): string {
  return `${orgId}__${periodKey}`;
}

function getDbIfReady() {
  const { configured, db } = getFirebaseAdminServices();
  return configured && db ? db : null;
}

export async function getConfigurablePlanCatalog(): Promise<SubscriptionPlanDefinition[]> {
  const db = getDbIfReady();
  if (!db) {
    return PLAN_ORDER.map(
      (id) => devPlanOverrides.get(id) ?? structuredClone(getPlanDefinition(id))
    );
  }

  const snap = await db.collection('platform').doc('billingConfig').collection('plans').get();
  const byId = new Map<SubscriptionPlanId, SubscriptionPlanDefinition>();
  for (const def of DEFAULT_SUBSCRIPTION_PLANS) {
    byId.set(def.planId, structuredClone(def));
  }
  for (const doc of snap.docs) {
    const data = doc.data() as Partial<SubscriptionPlanDefinition>;
    const pid = data.planId;
    if (pid && PLAN_ORDER.includes(pid)) {
      const base = getPlanDefinition(pid);
      byId.set(pid, {
        ...base,
        ...data,
        quotas: { ...base.quotas, ...(data.quotas ?? {}) },
        features: { ...base.features, ...(data.features ?? {}) },
      });
    }
  }
  return PLAN_ORDER.map((id) => byId.get(id)!);
}

export async function getOrCreateOrgSubscription(orgId: string): Promise<OrganizationSubscription> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();

  if (!db) {
    let existing = devSubscriptions.get(safeOrgId);
    if (!existing) {
      existing = createDefaultOrganizationSubscription(safeOrgId);
      devSubscriptions.set(safeOrgId, existing);
    }
    return existing;
  }

  const ref = db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('billing')
    .doc('subscription');
  const snap = await ref.get();
  if (snap.exists) {
    return snap.data() as OrganizationSubscription;
  }
  const created = createDefaultOrganizationSubscription(safeOrgId);
  await ref.set(created);
  return created;
}

export async function getOrCreateOrgUsagePeriod(
  orgId: string,
  periodKey = getCurrentPeriodKey()
): Promise<OrganizationUsagePeriod> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();

  if (!db) {
    const key = usageKey(safeOrgId, periodKey);
    let existing = devUsagePeriods.get(key);
    if (!existing) {
      existing = createEmptyUsagePeriod(safeOrgId, periodKey);
      devUsagePeriods.set(key, existing);
    }
    return existing;
  }

  const ref = db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('usage')
    .doc(periodKey);
  const snap = await ref.get();
  if (snap.exists) {
    return snap.data() as OrganizationUsagePeriod;
  }

  // Reconcile current member/project/storage counts on initial creation of a monthly usage doc
  const [membersSnap, projectsSnap] = await Promise.all([
    db
      .collection('organizations')
      .doc(safeOrgId)
      .collection('members')
      .where('status', '==', 'active')
      .get(),
    db
      .collection('organizations')
      .doc(safeOrgId)
      .collection('projects')
      .where('status', '==', 'active')
      .get(),
  ]);

  const created: OrganizationUsagePeriod = {
    ...createEmptyUsagePeriod(safeOrgId, periodKey),
    seatsUsedCount: Math.max(1, membersSnap.size),
    activeProjectsCount: projectsSnap.size,
  };
  await ref.set(created);
  return created;
}

export async function appendBillingEvent(
  orgId: string,
  event: Omit<BillingLifecycleEvent, 'eventId' | 'orgId' | 'createdAt'>
): Promise<BillingLifecycleEvent> {
  const full: BillingLifecycleEvent = {
    ...event,
    eventId: createId('bill_evt'),
    orgId,
    createdAt: nowIso(),
  };

  const db = getDbIfReady();
  if (!db) {
    const list = devBillingEvents.get(orgId) ?? [];
    devBillingEvents.set(orgId, [full, ...list].slice(0, 50));
    return full;
  }

  await db
    .collection('organizations')
    .doc(orgId)
    .collection('billingEvents')
    .doc(full.eventId)
    .set(full);
  return full;
}

export async function listOrgBillingEvents(orgId: string): Promise<BillingLifecycleEvent[]> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();
  if (!db) {
    return devBillingEvents.get(safeOrgId) ?? [];
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('billingEvents')
    .orderBy('createdAt', 'desc')
    .limit(40)
    .get();
  return snap.docs.map((d) => d.data() as BillingLifecycleEvent);
}

export async function getOrganizationBillingOverview(
  orgId: string
): Promise<OrganizationBillingOverview> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const [plans, subscription, usage, events] = await Promise.all([
    getConfigurablePlanCatalog(),
    getOrCreateOrgSubscription(safeOrgId),
    getOrCreateOrgUsagePeriod(safeOrgId),
    listOrgBillingEvents(safeOrgId),
  ]);
  const effectiveEntitlements = resolveEffectiveEntitlements(subscription, plans);
  const adapter = getPaymentProviderAdapter();

  return {
    subscription,
    effectiveEntitlements,
    usage,
    events,
    plans,
    billingProfile: {
      orgId: safeOrgId,
      billingName: `Organization (${safeOrgId})`,
      billingEmail: '',
      billingAddress: '',
      billingCountry: 'US',
      taxRegistrationNumber: '',
      currency: 'USD',
      updatedAt: new Date().toISOString(),
    },
    taxConfig: {
      taxEnabled: false,
      taxName: 'VAT / Sales Tax',
      taxRatePercent: 0,
      taxBehavior: 'exclusive',
      additionalServiceFeeUsd: 0,
      defaultCurrency: 'USD',
      applicableCountries: [],
      updatedAt: new Date().toISOString(),
    },
    invoices: [],
    transactions: [],
    refunds: [],
    providers: [],
    paymentProviderMode: adapter.getStatusSummary(),
  };
}

export async function syncOrgResourceUsageCounts(
  orgId: string,
  patch: Partial<
    Pick<OrganizationUsagePeriod, 'activeProjectsCount' | 'seatsUsedCount' | 'storageUsedBytes'>
  >
): Promise<void> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const periodKey = getCurrentPeriodKey();
  const ts = nowIso();
  const db = getDbIfReady();

  if (!db) {
    const current = await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
    devUsagePeriods.set(usageKey(safeOrgId, periodKey), {
      ...current,
      ...patch,
      lastUpdatedAt: ts,
    });
    return;
  }

  await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
  await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('usage')
    .doc(periodKey)
    .set({ ...patch, lastUpdatedAt: ts }, { merge: true });
}

export async function incrementOrgResourceCounters(
  orgId: string,
  deltas: {
    activeProjectsDelta?: number;
    seatsDelta?: number;
    storageBytesDelta?: number;
    documentsUploadedDelta?: number;
  },
  featureEventKey?: string
): Promise<void> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const periodKey = getCurrentPeriodKey();
  const ts = nowIso();
  const db = getDbIfReady();

  if (!db) {
    const current = await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
    const nextBreakdown = { ...current.breakdownByFeature };
    if (featureEventKey) {
      nextBreakdown[featureEventKey] = (nextBreakdown[featureEventKey] || 0) + 1;
    }
    devUsagePeriods.set(usageKey(safeOrgId, periodKey), {
      ...current,
      activeProjectsCount: Math.max(
        0,
        current.activeProjectsCount + (deltas.activeProjectsDelta ?? 0)
      ),
      seatsUsedCount: Math.max(1, current.seatsUsedCount + (deltas.seatsDelta ?? 0)),
      storageUsedBytes: Math.max(0, current.storageUsedBytes + (deltas.storageBytesDelta ?? 0)),
      documentsUploadedCount: Math.max(
        0,
        current.documentsUploadedCount + (deltas.documentsUploadedDelta ?? 0)
      ),
      breakdownByFeature: nextBreakdown,
      lastUpdatedAt: ts,
    });
    return;
  }

  await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
  const ref = db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('usage')
    .doc(periodKey);

  const updatePayload: Record<string, unknown> = {
    lastUpdatedAt: ts,
  };
  if (deltas.activeProjectsDelta) {
    updatePayload.activeProjectsCount = FieldValue.increment(deltas.activeProjectsDelta);
  }
  if (deltas.seatsDelta) {
    updatePayload.seatsUsedCount = FieldValue.increment(deltas.seatsDelta);
  }
  if (deltas.storageBytesDelta) {
    updatePayload.storageUsedBytes = FieldValue.increment(deltas.storageBytesDelta);
  }
  if (deltas.documentsUploadedDelta) {
    updatePayload.documentsUploadedCount = FieldValue.increment(deltas.documentsUploadedDelta);
  }
  if (featureEventKey) {
    updatePayload[`breakdownByFeature.${featureEventKey}`] = FieldValue.increment(1);
  }
  await ref.set(updatePayload, { merge: true });
}

export async function recordOrgAiMeteredUsage(
  orgId: string | null | undefined,
  taskKind: string,
  tokensDelta: number
): Promise<void> {
  if (!orgId || typeof orgId !== 'string') return;
  let safeOrgId: string;
  try {
    safeOrgId = assertSafeId(orgId, 'orgId');
  } catch {
    return;
  }

  const periodKey = getCurrentPeriodKey();
  const ts = nowIso();
  const db = getDbIfReady();

  if (!db) {
    const current = await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
    const nextBreakdown = { ...current.breakdownByFeature };
    const key = `ai_${taskKind}`;
    nextBreakdown[key] = (nextBreakdown[key] || 0) + 1;
    devUsagePeriods.set(usageKey(safeOrgId, periodKey), {
      ...current,
      aiRequestsUsed: current.aiRequestsUsed + 1,
      aiTokensUsed: current.aiTokensUsed + Math.max(0, tokensDelta),
      breakdownByFeature: nextBreakdown,
      lastUpdatedAt: ts,
    });
    return;
  }

  await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
  const ref = db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('usage')
    .doc(periodKey);
  await ref.set(
    {
      aiRequestsUsed: FieldValue.increment(1),
      aiTokensUsed: FieldValue.increment(Math.max(0, tokensDelta)),
      [`breakdownByFeature.ai_${taskKind}`]: FieldValue.increment(1),
      lastUpdatedAt: ts,
    },
    { merge: true }
  );
}

export async function recordOrgExportMeteredUsage(
  orgId: string,
  exportKind: string
): Promise<OrganizationUsagePeriod> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  await enforceOrgFeature(safeOrgId, 'csvJsonExport');
  await enforceOrgQuota(safeOrgId, 'maxMonthlyExports', 1);

  const periodKey = getCurrentPeriodKey();
  const ts = nowIso();
  const safeKind = sanitizeShortString(exportKind, 40).replace(/[^a-zA-Z0-9_-]/g, '_') || 'report';
  const db = getDbIfReady();

  if (!db) {
    const current = await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
    const nextBreakdown = { ...current.breakdownByFeature };
    const key = `export_${safeKind}`;
    nextBreakdown[key] = (nextBreakdown[key] || 0) + 1;
    const updated: OrganizationUsagePeriod = {
      ...current,
      exportsUsed: current.exportsUsed + 1,
      breakdownByFeature: nextBreakdown,
      lastUpdatedAt: ts,
    };
    devUsagePeriods.set(usageKey(safeOrgId, periodKey), updated);
    return updated;
  }

  await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
  const ref = db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('usage')
    .doc(periodKey);
  await ref.set(
    {
      exportsUsed: FieldValue.increment(1),
      [`breakdownByFeature.export_${safeKind}`]: FieldValue.increment(1),
      lastUpdatedAt: ts,
    },
    { merge: true }
  );
  const snap = await ref.get();
  return snap.data() as OrganizationUsagePeriod;
}

export async function enforceOrgFeature(
  orgId: string,
  feature: keyof PlanEntitlementFeatures
): Promise<void> {
  const [plans, subscription] = await Promise.all([
    getConfigurablePlanCatalog(),
    getOrCreateOrgSubscription(orgId),
  ]);
  const entitlements = resolveEffectiveEntitlements(subscription, plans);
  const check = evaluateFeatureEntitlement(entitlements, feature, plans);
  if (!check.allowed) {
    throw new WorkspaceHttpError(check.message, 403, check.code, {
      feature: check.feature,
      recommendedPlanId: check.recommendedPlanId,
      currentPlanId: entitlements.effectivePlanId,
    });
  }
}

export async function enforceOrgQuota(
  orgId: string,
  metric: UsageMetricKey,
  requestedDelta = 1,
  projectDocumentCount?: number
): Promise<void> {
  const [plans, subscription, usage] = await Promise.all([
    getConfigurablePlanCatalog(),
    getOrCreateOrgSubscription(orgId),
    getOrCreateOrgUsagePeriod(orgId),
  ]);
  const entitlements = resolveEffectiveEntitlements(subscription, plans);
  const check = evaluateQuotaCheck({
    entitlements,
    usage,
    metric,
    requestedDelta,
    projectDocumentCount,
  });
  if (!check.allowed) {
    throw new WorkspaceHttpError(check.message, 403, check.code, {
      metric: check.metric,
      current: check.current,
      limit: check.limit,
      remaining: check.remaining,
      requestedDelta: check.requestedDelta,
      recommendedPlanId: check.recommendedPlanId,
      currentPlanId: entitlements.effectivePlanId,
    });
  }
}

export async function changeOrganizationSubscription(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<{ overview: OrganizationBillingOverview; message: string }> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const action = sanitizeShortString(body.action, 40) || 'change_plan';
  const plans = await getConfigurablePlanCatalog();
  const current = await getOrCreateOrgSubscription(safeOrgId);
  const adapter = getPaymentProviderAdapter();
  const ts = nowIso();

  let updated = { ...current };
  let message = 'Subscription updated.';

  if (action === 'cancel') {
    const cancelRes = await adapter.cancelSubscription(safeOrgId, current.providerSubscriptionId);
    updated = {
      ...current,
      cancelAtPeriodEnd: cancelRes.cancelAtPeriodEnd,
      canceledAt: cancelRes.canceledAt,
      updatedAt: ts,
      updatedByUid: caller.uid,
    };
    message = cancelRes.message;

    await saveOrgSubscription(safeOrgId, updated);
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'subscription_canceled',
      previousPlanId: current.planId,
      newPlanId: updated.planId,
      previousStatus: current.status,
      newStatus: updated.status,
      provider: updated.provider,
      note: message,
    });
  } else if (action === 'resume') {
    const resumeRes = await adapter.resumeSubscription(safeOrgId, current.providerSubscriptionId);
    updated = {
      ...current,
      cancelAtPeriodEnd: resumeRes.cancelAtPeriodEnd,
      canceledAt: resumeRes.canceledAt,
      updatedAt: ts,
      updatedByUid: caller.uid,
    };
    message = resumeRes.message;

    await saveOrgSubscription(safeOrgId, updated);
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'subscription_resumed',
      previousPlanId: current.planId,
      newPlanId: updated.planId,
      previousStatus: current.status,
      newStatus: updated.status,
      provider: updated.provider,
      note: message,
    });
  } else {
    const targetPlanId = (
      typeof body.planId === 'string' ? body.planId.trim() : current.planId
    ) as SubscriptionPlanId;
    if (!PLAN_ORDER.includes(targetPlanId)) {
      throw new WorkspaceHttpError('Invalid subscription plan selected.', 400, 'INVALID_PLAN_ID');
    }
    const interval: BillingInterval =
      body.billingInterval === 'annual' ? 'annual' : 'monthly';
    const startTrial = action === 'start_trial' || body.startTrial === true;

    if (startTrial && current.trialStartedAt) {
      throw new WorkspaceHttpError(
        'This organization has already used its introductory trial period.',
        400,
        'TRIAL_ALREADY_USED'
      );
    }

    const planDef = getPlanDefinition(targetPlanId, plans);
    if (!planDef.isActive) {
      throw new WorkspaceHttpError(
        `Plan "${planDef.name}" is currently disabled.`,
        400,
        'PLAN_INACTIVE'
      );
    }

    const res = await adapter.applySubscriptionChange({
      orgId: safeOrgId,
      actorUid: caller.uid,
      actorEmail: caller.email,
      targetPlanId,
      billingInterval: interval,
      startTrial,
      trialDays: planDef.trialDays || 14,
    });

    updated = {
      ...current,
      planId: targetPlanId,
      billingInterval: interval,
      status: res.status,
      trialStartedAt: res.trialStartedAt ?? current.trialStartedAt,
      trialEndsAt: res.trialEndsAt ?? (startTrial ? res.trialEndsAt : null),
      currentPeriodStart: res.currentPeriodStart,
      currentPeriodEnd: res.currentPeriodEnd,
      cancelAtPeriodEnd: false,
      canceledAt: null,
      provider: res.provider,
      providerCustomerId: res.providerCustomerId,
      providerSubscriptionId: res.providerSubscriptionId,
      updatedAt: ts,
      updatedByUid: caller.uid,
    };
    message = res.message;

    await saveOrgSubscription(safeOrgId, updated);
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: startTrial ? 'trial_started' : 'plan_changed',
      previousPlanId: current.planId,
      newPlanId: updated.planId,
      previousStatus: current.status,
      newStatus: updated.status,
      provider: updated.provider,
      note: message,
    });
  }

  const overview = await getOrganizationBillingOverview(safeOrgId);
  return { overview, message };
}

export async function saveOrgSubscription(
  orgId: string,
  sub: OrganizationSubscription
): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devSubscriptions.set(orgId, sub);
    return;
  }
  await db
    .collection('organizations')
    .doc(orgId)
    .collection('billing')
    .doc('subscription')
    .set(sub, { merge: true });
}

// ---------------------------------------------------------------------------
// Platform Owner / Staff Subscription Administration
// ---------------------------------------------------------------------------

export async function getPlatformSubscriptionsOverview(
  _caller: VerifiedCaller
): Promise<PlatformSubscriptionAdminOverview> {
  const plans = await getConfigurablePlanCatalog();
  const db = getDbIfReady();
  const periodKey = getCurrentPeriodKey();

  const orgEntries: Array<{ orgId: string; name: string }> = [];

  if (!db) {
    const seen = new Set<string>([...devSubscriptions.keys()]);
    for (const id of seen) {
      orgEntries.push({ orgId: id, name: `Workspace (${id})` });
    }
  } else {
    const orgsSnap = await db.collection('organizations').limit(100).get();
    for (const doc of orgsSnap.docs) {
      const data = doc.data() as { name?: string };
      orgEntries.push({ orgId: doc.id, name: data.name || doc.id });
    }
  }

  const organizations: PlatformSubscriptionAdminOverview['organizations'] = [];
  let activePaidOrgs = 0;
  let trialingOrgs = 0;
  let simulatedMrrUsd = 0;
  let totalMonthlyAiRequests = 0;
  let totalMonthlyExports = 0;
  let totalStorageMb = 0;

  for (const org of orgEntries) {
    const [sub, usage] = await Promise.all([
      getOrCreateOrgSubscription(org.orgId),
      getOrCreateOrgUsagePeriod(org.orgId, periodKey),
    ]);
    const def = getPlanDefinition(sub.planId, plans);
    const monthlyRate =
      sub.status === 'active'
        ? sub.billingInterval === 'annual'
          ? Math.round(def.annualPriceUsd / 12)
          : def.monthlyPriceUsd
        : 0;

    if (sub.status === 'trialing') trialingOrgs += 1;
    if (sub.status === 'active' && sub.planId !== 'free') activePaidOrgs += 1;
    simulatedMrrUsd += monthlyRate;
    totalMonthlyAiRequests += usage.aiRequestsUsed;
    totalMonthlyExports += usage.exportsUsed;
    totalStorageMb += Number((usage.storageUsedBytes / (1024 * 1024)).toFixed(2));

    organizations.push({
      orgId: org.orgId,
      name: org.name,
      subscription: sub,
      usage,
      estimatedMonthlyRevenueUsd: monthlyRate,
    });
  }

  return {
    plans,
    organizations,
    summary: {
      totalOrgs: organizations.length,
      activePaidOrgs,
      trialingOrgs,
      simulatedMrrUsd,
      totalMonthlyAiRequests,
      totalMonthlyExports,
      totalStorageMb: Number(totalStorageMb.toFixed(2)),
    },
  };
}

export async function updateConfigurablePlanDefinition(
  caller: VerifiedCaller,
  planId: SubscriptionPlanId,
  body: Record<string, unknown>
): Promise<{ plan: SubscriptionPlanDefinition }> {
  if (caller.platformRole !== 'Platform Owner') {
    throw new WorkspaceHttpError(
      'Only the Platform Owner can modify commercial subscription plan definitions.',
      403,
      'PLATFORM_OWNER_REQUIRED'
    );
  }
  if (!PLAN_ORDER.includes(planId)) {
    throw new WorkspaceHttpError('Invalid plan ID.', 400, 'INVALID_PLAN_ID');
  }

  const plans = await getConfigurablePlanCatalog();
  const base = getPlanDefinition(planId, plans);

  const patchQuotas: Partial<PlanQuotas> = {};
  if (body.quotas && typeof body.quotas === 'object') {
    const q = body.quotas as Record<string, unknown>;
    const numericKeys: Array<keyof PlanQuotas> = [
      'maxSeats',
      'maxActiveProjects',
      'maxStorageMb',
      'maxMonthlyAiRequests',
      'maxMonthlyExports',
      'maxDocumentsPerProject',
    ];
    for (const k of numericKeys) {
      if (typeof q[k] === 'number' && Number.isFinite(q[k] as number) && (q[k] as number) >= 0) {
        patchQuotas[k] = Math.round(q[k] as number);
      }
    }
  }

  const patchFeatures: Partial<PlanEntitlementFeatures> = {};
  if (body.features && typeof body.features === 'object') {
    const f = body.features as Record<string, unknown>;
    const boolKeys: Array<keyof PlanEntitlementFeatures> = [
      'cloudProjects',
      'teamCollaboration',
      'privateDocumentVault',
      'aiAssistantAndMatch',
      'aiPrepAndStrategyReports',
      'csvJsonExport',
      'usageAnalyticsDashboard',
      'priorityVerificationQueue',
    ];
    for (const k of boolKeys) {
      if (typeof f[k] === 'boolean') {
        patchFeatures[k] = f[k] as boolean;
      }
    }
  }

  const updated: SubscriptionPlanDefinition = {
    ...base,
    name:
      typeof body.name === 'string' && body.name.trim()
        ? sanitizeShortString(body.name, 50)
        : base.name,
    targetAudience:
      typeof body.targetAudience === 'string' && body.targetAudience.trim()
        ? sanitizeShortString(body.targetAudience, 140)
        : base.targetAudience,
    monthlyPriceUsd:
      typeof body.monthlyPriceUsd === 'number' && body.monthlyPriceUsd >= 0
        ? Math.round(body.monthlyPriceUsd)
        : base.monthlyPriceUsd,
    annualPriceUsd:
      typeof body.annualPriceUsd === 'number' && body.annualPriceUsd >= 0
        ? Math.round(body.annualPriceUsd)
        : base.annualPriceUsd,
    trialDays:
      typeof body.trialDays === 'number' && body.trialDays >= 0
        ? Math.round(body.trialDays)
        : base.trialDays,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : base.isActive,
    quotas: { ...base.quotas, ...patchQuotas },
    features: { ...base.features, ...patchFeatures },
  };

  const db = getDbIfReady();
  if (!db) {
    devPlanOverrides.set(planId, updated);
    return { plan: updated };
  }

  await db
    .collection('platform')
    .doc('billingConfig')
    .collection('plans')
    .doc(planId)
    .set(updated, { merge: true });

  await db
    .collection('platform')
    .doc('auditLogs')
    .collection('entries')
    .doc(createId('audit'))
    .set({
      logId: createId('audit'),
      actorUid: caller.uid,
      actorEmail: caller.email,
      actorPlatformRole: caller.platformRole,
      action: `update_plan_definition:${planId}`,
      targetType: 'plan_catalog',
      targetId: planId,
      details: `Updated pricing/quotas for plan "${updated.name}".`,
      createdAt: nowIso(),
    });

  return { plan: updated };
}

export async function adminOverrideOrgSubscription(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<{ overview: OrganizationBillingOverview }> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const current = await getOrCreateOrgSubscription(safeOrgId);
  const ts = nowIso();

  const nextPlanId = (
    typeof body.planId === 'string' && PLAN_ORDER.includes(body.planId as SubscriptionPlanId)
      ? body.planId
      : current.planId
  ) as SubscriptionPlanId;

  const validStatuses: SubscriptionStatus[] = [
    'active',
    'trialing',
    'past_due',
    'canceled',
    'suspended',
  ];
  const nextStatus = (
    typeof body.status === 'string' && validStatuses.includes(body.status as SubscriptionStatus)
      ? body.status
      : current.status
  ) as SubscriptionStatus;

  const resetMonthlyUsage = body.resetMonthlyUsage === true;

  let customQuotaOverrides = current.customQuotaOverrides;
  if (body.customQuotaOverrides && typeof body.customQuotaOverrides === 'object') {
    const clean: Partial<PlanQuotas> = {};
    const q = body.customQuotaOverrides as Record<string, unknown>;
    const numericKeys: Array<keyof PlanQuotas> = [
      'maxSeats',
      'maxActiveProjects',
      'maxStorageMb',
      'maxMonthlyAiRequests',
      'maxMonthlyExports',
      'maxDocumentsPerProject',
    ];
    for (const k of numericKeys) {
      if (typeof q[k] === 'number' && Number.isFinite(q[k] as number) && (q[k] as number) >= 0) {
        clean[k] = Math.round(q[k] as number);
      }
    }
    customQuotaOverrides = clean;
  }

  const nextSub: OrganizationSubscription = {
    ...current,
    planId: nextPlanId,
    status: nextStatus,
    trialEndsAt:
      nextStatus === 'trialing'
        ? current.trialEndsAt || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
        : current.trialEndsAt,
    customQuotaOverrides,
    updatedAt: ts,
    updatedByUid: caller.uid,
  };

  await saveOrgSubscription(safeOrgId, nextSub);

  if (resetMonthlyUsage) {
    const periodKey = getCurrentPeriodKey();
    const db = getDbIfReady();
    if (!db) {
      const existingUsage = await getOrCreateOrgUsagePeriod(safeOrgId, periodKey);
      devUsagePeriods.set(usageKey(safeOrgId, periodKey), {
        ...existingUsage,
        aiRequestsUsed: 0,
        aiTokensUsed: 0,
        exportsUsed: 0,
        documentsUploadedCount: 0,
        breakdownByFeature: {},
        lastUpdatedAt: ts,
      });
    } else {
      await db
        .collection('organizations')
        .doc(safeOrgId)
        .collection('usage')
        .doc(periodKey)
        .set(
          {
            aiRequestsUsed: 0,
            aiTokensUsed: 0,
            exportsUsed: 0,
            documentsUploadedCount: 0,
            breakdownByFeature: {},
            lastUpdatedAt: ts,
          },
          { merge: true }
        );
    }
  }

  await appendBillingEvent(safeOrgId, {
    actorUid: caller.uid,
    actorEmail: caller.email,
    type: resetMonthlyUsage ? 'usage_reset' : 'admin_override',
    previousPlanId: current.planId,
    newPlanId: nextSub.planId,
    previousStatus: current.status,
    newStatus: nextSub.status,
    provider: nextSub.provider,
    note:
      sanitizeShortString(body.note, 300) ||
      `Platform staff override applied by ${caller.email}.`,
  });

  const db = getDbIfReady();
  if (db) {
    const logId = createId('audit');
    await db
      .collection('platform')
      .doc('auditLogs')
      .collection('entries')
      .doc(logId)
      .set({
        logId,
        actorUid: caller.uid,
        actorEmail: caller.email,
        actorPlatformRole: caller.platformRole || 'Platform Administrator',
        action: resetMonthlyUsage ? 'admin_usage_reset' : 'admin_subscription_override',
        targetType: 'subscription',
        targetId: safeOrgId,
        details: `Set plan=${nextSub.planId}, status=${nextSub.status}, resetUsage=${String(resetMonthlyUsage)}`,
        createdAt: ts,
      });
  }

  const overview = await getOrganizationBillingOverview(safeOrgId);
  return { overview };
}
