import type {
  EffectiveEntitlements,
  FeatureCheckResult,
  OrganizationSubscription,
  OrganizationUsagePeriod,
  PlanEntitlementFeatures,
  PlanQuotas,
  QuotaCheckResult,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
  UsageMetricKey,
} from '../types/billing.ts';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  PLAN_ORDER,
  getNextUpgradePlanId,
  getPlanDefinition,
} from './subscriptionPlans.ts';

export function getCurrentPeriodKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function createDefaultOrganizationSubscription(
  orgId: string,
  nowIso = new Date().toISOString()
): OrganizationSubscription {
  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  return {
    orgId,
    planId: 'free',
    billingInterval: 'monthly',
    status: 'active',
    trialStartedAt: null,
    trialEndsAt: null,
    currentPeriodStart: nowIso,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: false,
    canceledAt: null,
    provider: 'none',
    providerCustomerId: null,
    providerSubscriptionId: null,
    updatedAt: nowIso,
    updatedByUid: null,
  };
}

export function createEmptyUsagePeriod(
  orgId: string,
  periodKey = getCurrentPeriodKey(),
  nowIso = new Date().toISOString()
): OrganizationUsagePeriod {
  return {
    orgId,
    periodKey,
    aiRequestsUsed: 0,
    aiTokensUsed: 0,
    exportsUsed: 0,
    documentsUploadedCount: 0,
    storageUsedBytes: 0,
    activeProjectsCount: 0,
    seatsUsedCount: 1,
    breakdownByFeature: {},
    lastUpdatedAt: nowIso,
  };
}

export function resolveEffectiveEntitlements(
  subscription: OrganizationSubscription,
  catalog: readonly SubscriptionPlanDefinition[] = DEFAULT_SUBSCRIPTION_PLANS,
  nowMs = Date.now()
): EffectiveEntitlements {
  const trialEndsMs = subscription.trialEndsAt
    ? Date.parse(subscription.trialEndsAt)
    : Number.NaN;
  const trialActive =
    subscription.status === 'trialing' &&
    !Number.isNaN(trialEndsMs) &&
    trialEndsMs > nowMs;

  const trialExpiredFallback =
    subscription.status === 'trialing' &&
    !Number.isNaN(trialEndsMs) &&
    trialEndsMs <= nowMs;

  let effectivePlanId: SubscriptionPlanId = subscription.planId;
  let effectiveStatus = subscription.status;

  if (trialExpiredFallback || subscription.status === 'canceled') {
    effectivePlanId = 'free';
    if (trialExpiredFallback) {
      effectiveStatus = 'past_due';
    }
  }

  const basePlan = getPlanDefinition(effectivePlanId, catalog);
  const quotas: PlanQuotas = {
    ...basePlan.quotas,
    ...(effectivePlanId === subscription.planId && subscription.customQuotaOverrides
      ? subscription.customQuotaOverrides
      : {}),
  };
  const features: PlanEntitlementFeatures = {
    ...basePlan.features,
    ...(effectivePlanId === subscription.planId && subscription.customFeatureOverrides
      ? subscription.customFeatureOverrides
      : {}),
  };

  const hasCustomOverrides = Boolean(
    (subscription.customQuotaOverrides &&
      Object.keys(subscription.customQuotaOverrides).length > 0) ||
      (subscription.customFeatureOverrides &&
        Object.keys(subscription.customFeatureOverrides).length > 0)
  );

  return {
    orgId: subscription.orgId,
    basePlan,
    effectivePlanId,
    effectiveStatus,
    trialActive,
    trialExpiredFallback,
    quotas,
    features,
    hasCustomOverrides,
  };
}

function getCurrentUsageForMetric(
  usage: OrganizationUsagePeriod,
  metric: UsageMetricKey,
  projectDocumentCount?: number
): number {
  switch (metric) {
    case 'maxSeats':
      return usage.seatsUsedCount;
    case 'maxActiveProjects':
      return usage.activeProjectsCount;
    case 'maxStorageMb':
      return Number((usage.storageUsedBytes / (1024 * 1024)).toFixed(3));
    case 'maxMonthlyAiRequests':
      return usage.aiRequestsUsed;
    case 'maxMonthlyExports':
      return usage.exportsUsed;
    case 'maxDocumentsPerProject':
      return projectDocumentCount ?? 0;
  }
}

const METRIC_LABELS: Record<UsageMetricKey, string> = {
  maxSeats: 'team member seats',
  maxActiveProjects: 'active cloud projects',
  maxStorageMb: 'private document storage (MB)',
  maxMonthlyAiRequests: 'monthly AI research requests',
  maxMonthlyExports: 'monthly organization exports',
  maxDocumentsPerProject: 'documents per project',
};

export function evaluateQuotaCheck(params: {
  entitlements: EffectiveEntitlements;
  usage: OrganizationUsagePeriod;
  metric: UsageMetricKey;
  requestedDelta?: number;
  projectDocumentCount?: number;
}): QuotaCheckResult {
  const { entitlements, usage, metric, requestedDelta = 1, projectDocumentCount } = params;

  if (entitlements.effectiveStatus === 'suspended') {
    return {
      allowed: false,
      metric,
      current: getCurrentUsageForMetric(usage, metric, projectDocumentCount),
      limit: entitlements.quotas[metric],
      remaining: 0,
      requestedDelta,
      code: 'SUBSCRIPTION_SUSPENDED',
      message:
        'This organization subscription is currently suspended. Contact Platform Support or reactivate billing.',
      recommendedPlanId: null,
    };
  }

  const limit = entitlements.quotas[metric];
  const current = getCurrentUsageForMetric(usage, metric, projectDocumentCount);
  const remaining = Math.max(0, Number((limit - current).toFixed(3)));
  const allowed = current + requestedDelta <= limit;

  if (allowed) {
    return {
      allowed: true,
      metric,
      current,
      limit,
      remaining,
      requestedDelta,
      code: 'OK',
      message: 'Within plan quota.',
      recommendedPlanId: null,
    };
  }

  const recommendedPlanId = getNextUpgradePlanId(entitlements.effectivePlanId);
  return {
    allowed: false,
    metric,
    current,
    limit,
    remaining,
    requestedDelta,
    code: 'ENTITLEMENT_QUOTA_EXCEEDED',
    message: `Organization plan (${entitlements.basePlan.name}) quota reached for ${METRIC_LABELS[metric]} (${current} / ${limit}).${
      recommendedPlanId
        ? ` Upgrade to ${getPlanDefinition(recommendedPlanId).name} to increase capacity.`
        : ''
    }`,
    recommendedPlanId,
  };
}

const FEATURE_LABELS: Record<keyof PlanEntitlementFeatures, string> = {
  cloudProjects: 'Cloud Project Workspaces',
  teamCollaboration: 'Team Collaboration & Invitations',
  privateDocumentVault: 'Private Organization Document Vault',
  aiAssistantAndMatch: 'AI Assistant & Match Explanations',
  aiPrepAndStrategyReports: 'AI Listing Preparation Plans & Strategy Reports',
  csvJsonExport: 'CSV & JSON Report Exports',
  usageAnalyticsDashboard: 'Organization Usage Analytics Dashboard',
  priorityVerificationQueue: 'Priority Verification Review Requests',
};

export function findMinimumPlanForFeature(
  feature: keyof PlanEntitlementFeatures,
  catalog: readonly SubscriptionPlanDefinition[] = DEFAULT_SUBSCRIPTION_PLANS
): SubscriptionPlanId | null {
  for (const planId of PLAN_ORDER) {
    const def = getPlanDefinition(planId, catalog);
    if (def.features[feature]) return planId;
  }
  return null;
}

export function evaluateFeatureEntitlement(
  entitlements: EffectiveEntitlements,
  feature: keyof PlanEntitlementFeatures,
  catalog: readonly SubscriptionPlanDefinition[] = DEFAULT_SUBSCRIPTION_PLANS
): FeatureCheckResult {
  if (entitlements.effectiveStatus === 'suspended') {
    return {
      allowed: false,
      feature,
      code: 'SUBSCRIPTION_SUSPENDED',
      message: 'This organization subscription is suspended.',
      recommendedPlanId: null,
    };
  }

  if (entitlements.features[feature]) {
    return {
      allowed: true,
      feature,
      code: 'OK',
      message: 'Feature enabled.',
      recommendedPlanId: null,
    };
  }

  const requiredPlan = findMinimumPlanForFeature(feature, catalog);
  return {
    allowed: false,
    feature,
    code: 'ENTITLEMENT_FEATURE_LOCKED',
    message: `${FEATURE_LABELS[feature]} is not included on the ${entitlements.basePlan.name} plan.${
      requiredPlan
        ? ` Available starting on ${getPlanDefinition(requiredPlan, catalog).name}.`
        : ''
    }`,
    recommendedPlanId: requiredPlan,
  };
}
