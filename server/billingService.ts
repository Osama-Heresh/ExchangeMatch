import crypto from 'node:crypto';
import {
  DEFAULT_PLAN_VERSION,
  DEFAULT_TAX_CONFIG,
  calculateSubscriptionBillingQuote,
  computeBillingPeriodTimestamps,
  roundCurrency,
} from '../src/engine/billingCalculator.ts';
import { getPlanDefinition } from '../src/engine/subscriptionPlans.ts';
import type {
  BillingInterval,
  CheckoutSession,
  InvoiceRecord,
  OrganizationBillingOverview,
  OrganizationBillingProfile,
  OrganizationSubscription,
  PaymentTransaction,
  PlatformFinancialAdminOverview,
  RefundRecord,
  SubscriptionPlanId,
  SupportedProviderId,
  TaxConfiguration,
  WebhookEventRecord,
  WebhookEventType,
} from '../src/types/billing.ts';
import type { VerifiedCaller } from './authMiddleware.ts';
import { getFirebaseAdminServices } from './firebaseAdmin.ts';
import {
  getGatewayAdapter,
  getMockPaymentProvider,
  listAllGatewayCapabilities,
} from './paymentProvider.ts';
import {
  type MockCheckoutOutcome,
  signMockWebhookPayload,
} from './providers/mockPaymentProvider.ts';
import {
  appendBillingEvent,
  getConfigurablePlanCatalog,
  getOrCreateOrgSubscription,
  getOrganizationBillingOverview,
  saveOrgSubscription,
} from './subscriptionService.ts';
import { WorkspaceHttpError, assertSafeId, sanitizeShortString } from './workspaceService.ts';

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function getDbIfReady() {
  const { configured, db } = getFirebaseAdminServices();
  return configured && db ? db : null;
}

// ---------------------------------------------------------------------------
// Isolated Development / Sandbox Store (used only when Admin SDK absent)
// ---------------------------------------------------------------------------
let devTaxConfig: TaxConfiguration = { ...DEFAULT_TAX_CONFIG };
let devInvoiceSequence = 1000;
const devBillingProfiles = new Map<string, OrganizationBillingProfile>();
const devCheckoutSessions = new Map<string, CheckoutSession>();
const devInvoices = new Map<string, InvoiceRecord>();
const devTransactions = new Map<string, PaymentTransaction>();
const devRefunds = new Map<string, RefundRecord>();
const devWebhookLogs: WebhookEventRecord[] = [];
const devProcessedWebhookIds = new Set<string>();

export function resetDevFinancialStoreForTests(): void {
  devTaxConfig = { ...DEFAULT_TAX_CONFIG };
  devInvoiceSequence = 1000;
  devBillingProfiles.clear();
  devCheckoutSessions.clear();
  devInvoices.clear();
  devTransactions.clear();
  devRefunds.clear();
  devWebhookLogs.length = 0;
  devProcessedWebhookIds.clear();
}

// ---------------------------------------------------------------------------
// Security & Environment Guards
// ---------------------------------------------------------------------------
const FORBIDDEN_CARD_KEYS = new Set([
  'cardnumber',
  'card_number',
  'pan',
  'cvv',
  'cvc',
  'securitycode',
  'security_code',
  'cardcvv',
  'cardexpiry',
  'card_expiry',
]);

export function assertNoRawPaymentCredentials(value: unknown, depth = 0): void {
  if (depth > 6 || !value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) assertNoRawPaymentCredentials(item, depth + 1);
    return;
  }
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (FORBIDDEN_CARD_KEYS.has(normalized)) {
      throw new WorkspaceHttpError(
        'ExchangeMatch never accepts or stores raw credit card numbers, CVV, or payment credentials. Sensitive payment details are handled solely by the provider hosted checkout.',
        400,
        'RAW_CARD_DATA_PROHIBITED'
      );
    }
    if (nested && typeof nested === 'object') {
      assertNoRawPaymentCredentials(nested, depth + 1);
    }
  }
}

export function isProductionLiveBillingEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    String(process.env.LIVE_PRODUCTION_BILLING || '').toLowerCase() === 'true'
  );
}

function assertMockActivationAllowed(): void {
  if (isProductionLiveBillingEnabled()) {
    throw new WorkspaceHttpError(
      'Simulated MockPaymentProvider transactions cannot activate live production subscriptions.',
      403,
      'SIMULATED_PAYMENTS_DISABLED_IN_PROD'
    );
  }
}

async function allocateInvoiceNumber(isSimulated: boolean): Promise<string> {
  const year = new Date().getUTCFullYear();
  const prefix = isSimulated ? `TEST-INV-${year}` : `INV-${year}`;
  const db = getDbIfReady();
  if (!db) {
    devInvoiceSequence += 1;
    return `${prefix}-${String(devInvoiceSequence).padStart(5, '0')}`;
  }
  const counterRef = db.collection('platform').doc('billingConfig');
  let seq = 1001;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(counterRef);
    const data = snap.exists ? (snap.data() as { invoiceSeq?: number }) : {};
    seq = typeof data.invoiceSeq === 'number' ? data.invoiceSeq + 1 : 1001;
    tx.set(counterRef, { invoiceSeq: seq }, { merge: true });
  });
  return `${prefix}-${String(seq).padStart(5, '0')}`;
}

// ---------------------------------------------------------------------------
// Billing Profile & Tax Configuration
// ---------------------------------------------------------------------------
export async function getTaxConfiguration(): Promise<TaxConfiguration> {
  const db = getDbIfReady();
  if (!db) return { ...devTaxConfig };
  const snap = await db.collection('platform').doc('billingConfig').collection('settings').doc('tax').get();
  if (!snap.exists) return { ...DEFAULT_TAX_CONFIG };
  return { ...DEFAULT_TAX_CONFIG, ...(snap.data() as Partial<TaxConfiguration>) };
}

export async function updateTaxConfiguration(
  caller: VerifiedCaller,
  patch: Record<string, unknown>
): Promise<TaxConfiguration> {
  if (caller.platformRole !== 'Platform Owner') {
    throw new WorkspaceHttpError(
      'Only the Platform Owner can modify commercial tax and surcharge settings.',
      403,
      'PLATFORM_OWNER_REQUIRED'
    );
  }
  const current = await getTaxConfiguration();
  const next: TaxConfiguration = {
    taxEnabled: typeof patch.taxEnabled === 'boolean' ? patch.taxEnabled : current.taxEnabled,
    taxName: sanitizeShortString(patch.taxName, 40) || current.taxName,
    taxRatePercent:
      typeof patch.taxRatePercent === 'number' &&
      Number.isFinite(patch.taxRatePercent) &&
      patch.taxRatePercent >= 0 &&
      patch.taxRatePercent <= 40
        ? roundCurrency(patch.taxRatePercent)
        : current.taxRatePercent,
    taxBehavior:
      patch.taxBehavior === 'inclusive' || patch.taxBehavior === 'exclusive'
        ? patch.taxBehavior
        : current.taxBehavior,
    additionalServiceFeeUsd:
      typeof patch.additionalServiceFeeUsd === 'number' &&
      Number.isFinite(patch.additionalServiceFeeUsd) &&
      patch.additionalServiceFeeUsd >= 0 &&
      patch.additionalServiceFeeUsd <= 5000
        ? roundCurrency(patch.additionalServiceFeeUsd)
        : current.additionalServiceFeeUsd,
    defaultCurrency:
      sanitizeShortString(patch.defaultCurrency, 6).toUpperCase() || current.defaultCurrency,
    applicableCountries: Array.isArray(patch.applicableCountries)
      ? patch.applicableCountries
          .filter((c): c is string => typeof c === 'string')
          .map((c) => c.trim().toUpperCase())
          .slice(0, 50)
      : current.applicableCountries,
    updatedAt: nowIso(),
  };

  const db = getDbIfReady();
  if (!db) {
    devTaxConfig = next;
    return next;
  }

  await db
    .collection('platform')
    .doc('billingConfig')
    .collection('settings')
    .doc('tax')
    .set(next, { merge: true });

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
      actorPlatformRole: caller.platformRole,
      action: 'update_tax_configuration',
      targetType: 'tax_config',
      targetId: 'tax',
      details: `taxEnabled=${String(next.taxEnabled)}, rate=${next.taxRatePercent}%, behavior=${next.taxBehavior}`,
      createdAt: next.updatedAt,
    });

  return next;
}

export async function getOrgBillingProfile(orgId: string): Promise<OrganizationBillingProfile> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const defaultProfile: OrganizationBillingProfile = {
    orgId: safeOrgId,
    billingName: `Organization (${safeOrgId})`,
    billingEmail: '',
    billingAddress: '',
    billingCountry: 'US',
    taxRegistrationNumber: '',
    currency: 'USD',
    updatedAt: nowIso(),
  };
  const db = getDbIfReady();
  if (!db) {
    return devBillingProfiles.get(safeOrgId) ?? defaultProfile;
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('billing')
    .doc('profile')
    .get();
  if (snap.exists) {
    return { ...defaultProfile, ...(snap.data() as Partial<OrganizationBillingProfile>) };
  }
  const orgSnap = await db.collection('organizations').doc(safeOrgId).get();
  if (orgSnap.exists) {
    const orgData = orgSnap.data() as { name?: string };
    if (orgData.name) defaultProfile.billingName = orgData.name;
  }
  return defaultProfile;
}

export async function updateOrgBillingProfile(
  caller: VerifiedCaller,
  orgId: string,
  patch: Record<string, unknown>
): Promise<OrganizationBillingProfile> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  assertNoRawPaymentCredentials(patch);
  const current = await getOrgBillingProfile(safeOrgId);
  const next: OrganizationBillingProfile = {
    orgId: safeOrgId,
    billingName: sanitizeShortString(patch.billingName, 120) || current.billingName,
    billingEmail:
      sanitizeShortString(patch.billingEmail, 160) || current.billingEmail || caller.email,
    billingAddress:
      typeof patch.billingAddress === 'string'
        ? patch.billingAddress.trim().slice(0, 300)
        : current.billingAddress,
    billingCountry:
      sanitizeShortString(patch.billingCountry, 60).toUpperCase() || current.billingCountry,
    taxRegistrationNumber:
      typeof patch.taxRegistrationNumber === 'string'
        ? patch.taxRegistrationNumber.trim().slice(0, 60)
        : current.taxRegistrationNumber,
    currency: sanitizeShortString(patch.currency, 6).toUpperCase() || current.currency || 'USD',
    updatedAt: nowIso(),
  };

  const db = getDbIfReady();
  if (!db) {
    devBillingProfiles.set(safeOrgId, next);
    return next;
  }
  await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('billing')
    .doc('profile')
    .set(next, { merge: true });
  return next;
}

// ---------------------------------------------------------------------------
// Persistence Helpers (Invoices, Checkout Sessions, Transactions, Refunds)
// ---------------------------------------------------------------------------
async function saveCheckoutSession(session: CheckoutSession): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devCheckoutSessions.set(session.sessionId, session);
    return;
  }
  await db
    .collection('organizations')
    .doc(session.orgId)
    .collection('checkoutSessions')
    .doc(session.sessionId)
    .set(session, { merge: true });
}

export async function getCheckoutSessionById(
  orgId: string,
  sessionId: string
): Promise<CheckoutSession | null> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const safeSessionId = assertSafeId(sessionId, 'sessionId');
  const db = getDbIfReady();
  if (!db) {
    const found = devCheckoutSessions.get(safeSessionId);
    if (!found || found.orgId !== safeOrgId) return null;
    return found;
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('checkoutSessions')
    .doc(safeSessionId)
    .get();
  return snap.exists ? (snap.data() as CheckoutSession) : null;
}

async function saveInvoiceRecord(invoice: InvoiceRecord): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devInvoices.set(invoice.invoiceId, invoice);
    return;
  }
  await db
    .collection('organizations')
    .doc(invoice.orgId)
    .collection('invoices')
    .doc(invoice.invoiceId)
    .set(invoice, { merge: true });
}

export async function listOrgInvoices(orgId: string): Promise<InvoiceRecord[]> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();
  if (!db) {
    return Array.from(devInvoices.values())
      .filter((i) => i.orgId === safeOrgId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('invoices')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => d.data() as InvoiceRecord);
}

export async function getOrgInvoiceById(
  orgId: string,
  invoiceId: string
): Promise<InvoiceRecord | null> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const safeInvoiceId = assertSafeId(invoiceId, 'invoiceId');
  const db = getDbIfReady();
  if (!db) {
    const inv = devInvoices.get(safeInvoiceId);
    return inv && inv.orgId === safeOrgId ? inv : null;
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('invoices')
    .doc(safeInvoiceId)
    .get();
  return snap.exists ? (snap.data() as InvoiceRecord) : null;
}

async function saveTransactionRecord(tx: PaymentTransaction): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devTransactions.set(tx.transactionId, tx);
    return;
  }
  await db
    .collection('organizations')
    .doc(tx.orgId)
    .collection('transactions')
    .doc(tx.transactionId)
    .set(tx, { merge: true });
}

export async function listOrgTransactions(orgId: string): Promise<PaymentTransaction[]> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();
  if (!db) {
    return Array.from(devTransactions.values())
      .filter((t) => t.orgId === safeOrgId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('transactions')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => d.data() as PaymentTransaction);
}

async function getOrgTransactionById(
  orgId: string,
  transactionId: string
): Promise<PaymentTransaction | null> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const safeTxId = assertSafeId(transactionId, 'transactionId');
  const db = getDbIfReady();
  if (!db) {
    const found = devTransactions.get(safeTxId);
    return found && found.orgId === safeOrgId ? found : null;
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('transactions')
    .doc(safeTxId)
    .get();
  return snap.exists ? (snap.data() as PaymentTransaction) : null;
}

async function saveRefundRecord(refund: RefundRecord): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devRefunds.set(refund.refundId, refund);
    return;
  }
  await db
    .collection('organizations')
    .doc(refund.orgId)
    .collection('refunds')
    .doc(refund.refundId)
    .set(refund, { merge: true });
}

export async function listOrgRefunds(orgId: string): Promise<RefundRecord[]> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const db = getDbIfReady();
  if (!db) {
    return Array.from(devRefunds.values())
      .filter((r) => r.orgId === safeOrgId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const snap = await db
    .collection('organizations')
    .doc(safeOrgId)
    .collection('refunds')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => d.data() as RefundRecord);
}

async function appendWebhookLog(
  log: WebhookEventRecord,
  markEventIdProcessed = false
): Promise<void> {
  const db = getDbIfReady();
  if (!db) {
    devWebhookLogs.unshift(log);
    if (devWebhookLogs.length > 100) devWebhookLogs.length = 100;
    if (markEventIdProcessed && log.eventId) {
      devProcessedWebhookIds.add(`${log.providerId}:${log.eventId}`);
    }
    return;
  }
  await db.collection('platform').doc('billingConfig').collection('webhooks').doc(log.webhookId).set(log);
  if (markEventIdProcessed && log.eventId) {
    await db
      .collection('platform')
      .doc('billingConfig')
      .collection('processedWebhooks')
      .doc(`${log.providerId}_${log.eventId}`)
      .set({ eventId: log.eventId, providerId: log.providerId, processedAt: log.receivedAt });
  }
}

async function hasProcessedWebhook(providerId: string, eventId: string): Promise<boolean> {
  if (!eventId) return false;
  const db = getDbIfReady();
  if (!db) {
    return devProcessedWebhookIds.has(`${providerId}:${eventId}`);
  }
  const snap = await db
    .collection('platform')
    .doc('billingConfig')
    .collection('processedWebhooks')
    .doc(`${providerId}_${eventId}`)
    .get();
  return snap.exists;
}

// ---------------------------------------------------------------------------
// Enriched Billing Overview (Extends Phase 3.1 OrganizationBillingOverview)
// ---------------------------------------------------------------------------
export async function enrichOrganizationBillingOverview(
  baseOverview: OrganizationBillingOverview
): Promise<OrganizationBillingOverview> {
  const orgId = baseOverview.subscription.orgId;
  const [billingProfile, taxConfig, invoices, transactions, refunds] = await Promise.all([
    getOrgBillingProfile(orgId),
    getTaxConfiguration(),
    listOrgInvoices(orgId),
    listOrgTransactions(orgId),
    listOrgRefunds(orgId),
  ]);

  return {
    ...baseOverview,
    billingProfile,
    taxConfig,
    invoices,
    transactions,
    refunds,
    providers: listAllGatewayCapabilities(),
  };
}

export async function getFullOrganizationBillingOverview(
  orgId: string
): Promise<OrganizationBillingOverview> {
  const base = await getOrganizationBillingOverview(orgId);
  return enrichOrganizationBillingOverview(base);
}

// ---------------------------------------------------------------------------
// Checkout Flow (#checkout)
// ---------------------------------------------------------------------------
export async function previewSubscriptionCheckoutQuote(
  orgId: string,
  body: Record<string, unknown>
) {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const planId = (typeof body.planId === 'string' ? body.planId : 'starter') as SubscriptionPlanId;
  const interval: BillingInterval = body.billingInterval === 'annual' ? 'annual' : 'monthly';
  const discountUsd = typeof body.discountUsd === 'number' ? body.discountUsd : 0;

  const [subscription, plans, taxConfig, billingProfile] = await Promise.all([
    getOrCreateOrgSubscription(safeOrgId),
    getConfigurablePlanCatalog(),
    getTaxConfiguration(),
    getOrgBillingProfile(safeOrgId),
  ]);

  const quote = calculateSubscriptionBillingQuote({
    currentSubscription: subscription,
    targetPlanId: planId,
    targetInterval: interval,
    plans,
    taxConfig,
    discountUsd,
  });

  return {
    quote,
    billingProfile,
    taxConfig,
    providers: listAllGatewayCapabilities(),
  };
}

export async function createBillingCheckoutSession(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<{
  session: CheckoutSession;
  invoice: InvoiceRecord;
}> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  assertNoRawPaymentCredentials(body);

  const planId = (typeof body.planId === 'string' ? body.planId : 'starter') as SubscriptionPlanId;
  const interval: BillingInterval = body.billingInterval === 'annual' ? 'annual' : 'monthly';
  const providerId = (
    typeof body.providerId === 'string' ? body.providerId : 'mock'
  ) as SupportedProviderId;

  const [subscription, plans, taxConfig, existingProfile] = await Promise.all([
    getOrCreateOrgSubscription(safeOrgId),
    getConfigurablePlanCatalog(),
    getTaxConfiguration(),
    getOrgBillingProfile(safeOrgId),
  ]);

  const planDef = getPlanDefinition(planId, plans);
  if (!planDef.isActive) {
    throw new WorkspaceHttpError(`Plan "${planDef.name}" is inactive.`, 400, 'PLAN_INACTIVE');
  }

  let billingProfile = existingProfile;
  if (body.billingProfile && typeof body.billingProfile === 'object') {
    billingProfile = await updateOrgBillingProfile(
      caller,
      safeOrgId,
      body.billingProfile as Record<string, unknown>
    );
  }
  if (!billingProfile.billingEmail) {
    billingProfile = {
      ...billingProfile,
      billingEmail: caller.email,
    };
  }

  const adapter = getGatewayAdapter(providerId);
  const quote = calculateSubscriptionBillingQuote({
    currentSubscription: subscription,
    targetPlanId: planId,
    targetInterval: interval,
    plans,
    taxConfig,
    discountUsd: typeof body.discountUsd === 'number' ? body.discountUsd : 0,
  });

  const sessionId = createId('chk');
  const idempotencyKey = `idem_${sessionId}`;
  const gatewaySession = await adapter.createCheckoutSession({
    sessionId,
    orgId: safeOrgId,
    planId,
    billingInterval: interval,
    amountUsd: quote.totalUsd,
    currency: quote.currency,
    customerEmail: billingProfile.billingEmail || caller.email,
    idempotencyKey,
  });

  const ts = nowIso();
  const invoiceId = createId('inv');
  const invoiceNumber = await allocateInvoiceNumber(gatewaySession.isSimulated);
  const environmentLabel = gatewaySession.isSimulated ? 'TEST / SIMULATED' : 'LIVE';

  const invoice: InvoiceRecord = {
    invoiceId,
    invoiceNumber,
    orgId: safeOrgId,
    customerBillingName: billingProfile.billingName,
    billingAddress: billingProfile.billingAddress || 'Not supplied',
    billingEmail: billingProfile.billingEmail || caller.email,
    taxRegistrationNumber: billingProfile.taxRegistrationNumber || '',
    subscriptionId: subscription.providerSubscriptionId || `sub_${safeOrgId}`,
    planId: quote.planId,
    planName: quote.planName,
    planVersion: quote.planVersion,
    billingInterval: quote.billingInterval,
    billingPeriodStart: quote.billingPeriodStart,
    billingPeriodEnd: quote.billingPeriodEnd,
    issueDate: ts,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    paidDate: null,
    currency: quote.currency,
    lineItems: quote.lineItems,
    subtotalUsd: quote.subtotalUsd,
    prorationCreditUsd: quote.prorationCreditUsd,
    discountUsd: quote.discountUsd,
    taxRatePercent: quote.taxRatePercent,
    taxAmountUsd: quote.taxAmountUsd,
    totalUsd: quote.totalUsd,
    status: 'issued',
    relatedTransactionId: null,
    refundedAmountUsd: 0,
    refunds: [],
    isSimulated: gatewaySession.isSimulated,
    environmentLabel,
    immutableSnapshot: true,
    createdAt: ts,
    updatedAt: ts,
  };

  const session: CheckoutSession = {
    sessionId,
    orgId: safeOrgId,
    actorUid: caller.uid,
    actorEmail: caller.email,
    providerId: gatewaySession.providerId,
    isSimulated: gatewaySession.isSimulated,
    environmentLabel,
    planId: quote.planId,
    planName: quote.planName,
    planVersion: quote.planVersion,
    billingInterval: quote.billingInterval,
    changeType: quote.changeType,
    applyTiming: quote.applyTiming,
    currency: quote.currency,
    subtotalUsd: quote.subtotalUsd,
    prorationCreditUsd: quote.prorationCreditUsd,
    discountUsd: quote.discountUsd,
    additionalChargeUsd: quote.additionalChargeUsd,
    taxRatePercent: quote.taxRatePercent,
    taxAmountUsd: quote.taxAmountUsd,
    totalUsd: quote.totalUsd,
    lineItems: quote.lineItems,
    billingProfile,
    billingPeriodStart: quote.billingPeriodStart,
    billingPeriodEnd: quote.billingPeriodEnd,
    status: 'order_created',
    hostedCheckoutUrl: gatewaySession.hostedCheckoutUrl,
    expiresAt: gatewaySession.expiresAt,
    invoiceId,
    transactionId: null,
    failureMessage: null,
    createdAt: ts,
    updatedAt: ts,
    confirmedAt: null,
  };

  await Promise.all([
    saveInvoiceRecord(invoice),
    saveCheckoutSession(session),
    appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'checkout_created',
      previousPlanId: subscription.planId,
      newPlanId: quote.planId,
      previousStatus: subscription.status,
      newStatus: subscription.status,
      provider: gatewaySession.isSimulated ? 'mock_gateway' : 'stripe_ready',
      note: `[${environmentLabel}] Created checkout order ${sessionId} & invoice ${invoiceNumber} for ${quote.planName} ($${quote.totalUsd.toFixed(2)} ${quote.currency}).`,
    }),
  ]);

  return { session, invoice };
}

export async function executeSimulatedCheckoutOutcome(
  caller: VerifiedCaller,
  orgId: string,
  sessionId: string,
  outcome: MockCheckoutOutcome
): Promise<{
  session: CheckoutSession;
  invoice: InvoiceRecord | null;
  transaction: PaymentTransaction | null;
  overview: OrganizationBillingOverview;
  message: string;
}> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const session = await getCheckoutSessionById(safeOrgId, sessionId);
  if (!session) {
    throw new WorkspaceHttpError('Checkout session not found.', 404, 'CHECKOUT_SESSION_NOT_FOUND');
  }
  if (!session.isSimulated || session.providerId !== 'mock') {
    throw new WorkspaceHttpError(
      'Simulated outcomes can only be executed on MockPaymentProvider sessions.',
      400,
      'NOT_A_SIMULATED_SESSION'
    );
  }
  if (session.status === 'payment_confirmed') {
    throw new WorkspaceHttpError(
      'This checkout session has already been confirmed.',
      400,
      'CHECKOUT_ALREADY_CONFIRMED'
    );
  }
  if (session.status === 'expired' || session.status === 'payment_canceled') {
    throw new WorkspaceHttpError(
      `Checkout session is already ${session.status} and cannot be processed.`,
      400,
      'CHECKOUT_CLOSED'
    );
  }

  if (outcome === 'successful_payment') {
    assertMockActivationAllowed();
  }

  const mockProvider = getMockPaymentProvider();
  const simResult = mockProvider.simulateCheckoutOutcome(session.sessionId, outcome, {
    orgId: safeOrgId,
    amountUsd: session.totalUsd,
    currency: session.currency,
    idempotencyKey: `idem_${session.sessionId}`,
  });

  const ts = nowIso();
  const invoice = session.invoiceId ? await getOrgInvoiceById(safeOrgId, session.invoiceId) : null;
  let transaction: PaymentTransaction | null = null;

  if (simResult.transactionStatus && simResult.providerTransactionRef) {
    const txId = createId('tx');
    transaction = {
      transactionId: txId,
      orgId: safeOrgId,
      checkoutSessionId: session.sessionId,
      invoiceId: session.invoiceId,
      subscriptionId: `sim_sub_${safeOrgId}`,
      providerId: 'mock',
      providerTransactionRef: simResult.providerTransactionRef,
      isSimulated: true,
      environmentLabel: 'TEST / SIMULATED',
      amountUsd: session.totalUsd,
      refundedAmountUsd: 0,
      currency: session.currency,
      status: simResult.transactionStatus,
      failureCode: simResult.failureCode,
      failureReason: simResult.failureReason,
      idempotencyKey: `idem_${session.sessionId}_${simResult.transactionStatus}`,
      createdAt: ts,
      updatedAt: ts,
    };
    await saveTransactionRecord(transaction);
  }

  const updatedSession: CheckoutSession = {
    ...session,
    status: simResult.orderStatus,
    transactionId: transaction?.transactionId ?? session.transactionId,
    failureMessage: simResult.failureReason,
    expiresAt: simResult.expiresAt ?? session.expiresAt,
    updatedAt: ts,
    confirmedAt: outcome === 'successful_payment' ? ts : session.confirmedAt,
  };
  await saveCheckoutSession(updatedSession);

  let updatedInvoice: InvoiceRecord | null = invoice;
  const currentSub = await getOrCreateOrgSubscription(safeOrgId);
  let message = '';

  if (outcome === 'successful_payment') {
    if (invoice) {
      updatedInvoice = {
        ...invoice,
        status: 'paid',
        paidDate: ts,
        relatedTransactionId: transaction?.transactionId ?? null,
        updatedAt: ts,
      };
      await saveInvoiceRecord(updatedInvoice);
    }

    if (session.applyTiming === 'at_period_end') {
      const nextSub: OrganizationSubscription = {
        ...currentSub,
        pendingDowngradePlanId: session.planId,
        pendingDowngradeInterval: session.billingInterval,
        lastInvoiceId: updatedInvoice?.invoiceId ?? currentSub.lastInvoiceId,
        updatedAt: ts,
        updatedByUid: caller.uid,
      };
      await saveOrgSubscription(safeOrgId, nextSub);
      await appendBillingEvent(safeOrgId, {
        actorUid: caller.uid,
        actorEmail: caller.email,
        type: 'downgrade_scheduled',
        previousPlanId: currentSub.planId,
        newPlanId: session.planId,
        previousStatus: currentSub.status,
        newStatus: currentSub.status,
        provider: 'mock_gateway',
        note: `[TEST / SIMULATED] Payment confirmed; downgrade to ${session.planName} scheduled at period end (${new Date(currentSub.currentPeriodEnd).toLocaleDateString()}).`,
      });
      message = `[TEST / SIMULATED] Payment confirmed. Downgrade to ${session.planName} scheduled cleanly at current period end.`;
    } else {
      const period = computeBillingPeriodTimestamps(Date.now(), session.billingInterval);
      const nextSub: OrganizationSubscription = {
        ...currentSub,
        planId: session.planId,
        planVersion: session.planVersion || DEFAULT_PLAN_VERSION,
        billingInterval: session.billingInterval,
        status: 'active',
        recurringStatus: session.planId === 'free' ? 'none' : 'active',
        currentPeriodStart: period.startIso,
        currentPeriodEnd: period.endIso,
        cancelAtPeriodEnd: false,
        canceledAt: null,
        gracePeriodEndsAt: null,
        paymentRetryCount: 0,
        lastPaymentError: null,
        lastInvoiceId: updatedInvoice?.invoiceId ?? currentSub.lastInvoiceId,
        pendingDowngradePlanId: null,
        pendingDowngradeInterval: null,
        provider: 'mock_gateway',
        providerCustomerId: currentSub.providerCustomerId || `sim_cus_${safeOrgId}`,
        providerSubscriptionId:
          currentSub.providerSubscriptionId || `sim_sub_${crypto.randomBytes(6).toString('hex')}`,
        updatedAt: ts,
        updatedByUid: caller.uid,
      };
      await saveOrgSubscription(safeOrgId, nextSub);
      await appendBillingEvent(safeOrgId, {
        actorUid: caller.uid,
        actorEmail: caller.email,
        type: 'payment_succeeded',
        previousPlanId: currentSub.planId,
        newPlanId: session.planId,
        previousStatus: currentSub.status,
        newStatus: 'active',
        provider: 'mock_gateway',
        note: `[TEST / SIMULATED] Payment confirmed ($${session.totalUsd.toFixed(2)} ${session.currency}, invoice ${updatedInvoice?.invoiceNumber || ''}). Activated ${session.planName}.`,
      });
      message = `[TEST / SIMULATED] Payment confirmed and ${session.planName} subscription activated.`;
    }
  } else if (outcome === 'declined_payment') {
    if (invoice) {
      updatedInvoice = {
        ...invoice,
        status: 'overdue',
        relatedTransactionId: transaction?.transactionId ?? null,
        updatedAt: ts,
      };
      await saveInvoiceRecord(updatedInvoice);
    }
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'payment_failed',
      previousPlanId: currentSub.planId,
      newPlanId: currentSub.planId,
      previousStatus: currentSub.status,
      newStatus: currentSub.status,
      provider: 'mock_gateway',
      note: `[TEST / SIMULATED] Checkout payment declined (${simResult.failureCode}). Entitlements unchanged.`,
    });
    message = '[TEST / SIMULATED] Payment declined. Subscription tier was not upgraded.';
  } else if (outcome === 'pending_payment') {
    if (invoice) {
      updatedInvoice = {
        ...invoice,
        status: 'pending',
        relatedTransactionId: transaction?.transactionId ?? null,
        updatedAt: ts,
      };
      await saveInvoiceRecord(updatedInvoice);
    }
    message = '[TEST / SIMULATED] Payment is pending external settlement. Entitlements remain pending confirmation.';
  } else {
    if (invoice) {
      updatedInvoice = {
        ...invoice,
        status: 'canceled',
        updatedAt: ts,
      };
      await saveInvoiceRecord(updatedInvoice);
    }
    message =
      outcome === 'expired_checkout'
        ? '[TEST / SIMULATED] Checkout session expired prior to payment.'
        : '[TEST / SIMULATED] Checkout order canceled by customer.';
  }

  const overview = await getFullOrganizationBillingOverview(safeOrgId);
  return {
    session: updatedSession,
    invoice: updatedInvoice,
    transaction,
    overview,
    message,
  };
}

// ---------------------------------------------------------------------------
// Refunds (Preserving Historical Invoices & Enforcing Provider Capabilities)
// ---------------------------------------------------------------------------
export async function requestOrProcessRefund(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<{
  refund: RefundRecord;
  invoice: InvoiceRecord;
  transaction: PaymentTransaction;
  overview: OrganizationBillingOverview;
}> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  const invoiceId = assertSafeId(
    typeof body.invoiceId === 'string' ? body.invoiceId : '',
    'invoiceId'
  );
  const reason = sanitizeShortString(body.reason, 240) || 'Customer requested billing refund';
  const simulatePendingOnly = body.simulatePendingOnly === true;

  const invoice = await getOrgInvoiceById(safeOrgId, invoiceId);
  if (!invoice) {
    throw new WorkspaceHttpError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }
  if (!invoice.relatedTransactionId) {
    throw new WorkspaceHttpError(
      'Only paid invoices with a recorded transaction can be refunded.',
      400,
      'NO_SETTLED_TRANSACTION'
    );
  }

  const tx = await getOrgTransactionById(safeOrgId, invoice.relatedTransactionId);
  if (!tx) {
    throw new WorkspaceHttpError('Related transaction record not found.', 404, 'TRANSACTION_NOT_FOUND');
  }
  if (tx.status !== 'succeeded' && tx.status !== 'partially_refunded') {
    throw new WorkspaceHttpError(
      `Cannot refund transaction in status "${tx.status}".`,
      400,
      'TRANSACTION_NOT_REFUNDABLE'
    );
  }

  const remainingRefundable = roundCurrency(tx.amountUsd - tx.refundedAmountUsd);
  if (remainingRefundable <= 0) {
    throw new WorkspaceHttpError('This invoice has already been fully refunded.', 400, 'ALREADY_REFUNDED');
  }

  const requestedAmount =
    typeof body.amountUsd === 'number' && Number.isFinite(body.amountUsd)
      ? roundCurrency(body.amountUsd)
      : remainingRefundable;

  if (requestedAmount <= 0 || requestedAmount > remainingRefundable) {
    throw new WorkspaceHttpError(
      `Refund amount ($${requestedAmount.toFixed(2)}) must be between $0.01 and remaining refundable $${remainingRefundable.toFixed(2)}.`,
      400,
      'INVALID_REFUND_AMOUNT'
    );
  }

  const refundType: 'full' | 'partial' =
    requestedAmount < remainingRefundable || tx.refundedAmountUsd > 0 ? 'partial' : 'full';

  const adapter = getGatewayAdapter(tx.providerId);
  const caps = adapter.getCapabilities();
  if (refundType === 'full' && !caps.supportsFullRefund) {
    throw new WorkspaceHttpError('Selected provider does not support full refunds.', 400, 'REFUND_UNSUPPORTED');
  }
  if (refundType === 'partial' && !caps.supportsPartialRefund) {
    throw new WorkspaceHttpError('Selected provider does not support partial refunds.', 400, 'PARTIAL_REFUND_UNSUPPORTED');
  }

  const gatewayRes = await adapter.initiateRefund({
    orgId: safeOrgId,
    transactionId: tx.transactionId,
    providerTransactionRef: tx.providerTransactionRef,
    amountUsd: requestedAmount,
    refundType,
    reason,
    simulatePendingOnly,
  });

  const ts = nowIso();
  const refund: RefundRecord = {
    refundId: gatewayRes.refundId,
    orgId: safeOrgId,
    transactionId: tx.transactionId,
    invoiceId: invoice.invoiceId,
    providerId: tx.providerId,
    providerRefundRef: gatewayRes.providerRefundRef,
    isSimulated: gatewayRes.isSimulated,
    environmentLabel: gatewayRes.isSimulated ? 'TEST / SIMULATED' : 'LIVE',
    amountUsd: requestedAmount,
    refundType,
    status: gatewayRes.status,
    reason,
    requestedByUid: caller.uid,
    requestedByEmail: caller.email,
    createdAt: ts,
    completedAt: gatewayRes.completedAt,
  };
  await saveRefundRecord(refund);

  let updatedTx = tx;
  let updatedInvoice: InvoiceRecord = {
    ...invoice,
    refunds: [
      {
        refundId: refund.refundId,
        amountUsd: refund.amountUsd,
        refundType: refund.refundType,
        status: refund.status,
        reason: refund.reason,
        createdAt: refund.createdAt,
        completedAt: refund.completedAt,
      },
      ...invoice.refunds,
    ],
    updatedAt: ts,
  };

  if (refund.status === 'completed') {
    const nextRefundedTotal = roundCurrency(tx.refundedAmountUsd + requestedAmount);
    const fullyRefunded = nextRefundedTotal >= invoice.totalUsd - 0.009;
    updatedTx = {
      ...tx,
      refundedAmountUsd: nextRefundedTotal,
      status: fullyRefunded ? 'refunded' : 'partially_refunded',
      updatedAt: ts,
    };
    updatedInvoice = {
      ...updatedInvoice,
      refundedAmountUsd: nextRefundedTotal,
      status: fullyRefunded ? 'refunded' : 'partially_refunded',
    };
    await saveTransactionRecord(updatedTx);
  }
  await saveInvoiceRecord(updatedInvoice);

  const sub = await getOrCreateOrgSubscription(safeOrgId);
  await appendBillingEvent(safeOrgId, {
    actorUid: caller.uid,
    actorEmail: caller.email,
    type: refund.status === 'completed' ? 'refund_completed' : 'refund_requested',
    previousPlanId: sub.planId,
    newPlanId: sub.planId,
    previousStatus: sub.status,
    newStatus: sub.status,
    provider: sub.provider,
    note: `[${refund.environmentLabel}] ${refund.refundType} refund ${refund.status} ($${refund.amountUsd.toFixed(2)}) for invoice ${invoice.invoiceNumber}: ${reason}`,
  });

  const db = getDbIfReady();
  if (db && caller.platformRole) {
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
        actorPlatformRole: caller.platformRole,
        action: `refund_${refund.status}`,
        targetType: 'refund',
        targetId: refund.refundId,
        details: `Org ${safeOrgId} · Invoice ${invoice.invoiceNumber} · $${refund.amountUsd.toFixed(2)} (${refund.refundType})`,
        createdAt: ts,
      });
  }

  const overview = await getFullOrganizationBillingOverview(safeOrgId);
  return { refund, invoice: updatedInvoice, transaction: updatedTx, overview };
}

// ---------------------------------------------------------------------------
// Recurring Renewal, Payment Failure Grace Period, Retry & Webhook Simulator
// ---------------------------------------------------------------------------
export async function simulateRecurringLifecycleScenario(
  caller: VerifiedCaller,
  orgId: string,
  scenario:
    | 'successful_renewal'
    | 'failed_recurring_payment'
    | 'retry_payment_succeed'
    | 'retry_payment_fail'
    | 'duplicate_webhook_test'
    | 'invalid_signature_webhook_test'
): Promise<{
  overview: OrganizationBillingOverview;
  webhookLog?: WebhookEventRecord;
  message: string;
}> {
  const safeOrgId = assertSafeId(orgId, 'orgId');
  assertMockActivationAllowed();

  const [sub, plans, taxConfig, billingProfile] = await Promise.all([
    getOrCreateOrgSubscription(safeOrgId),
    getConfigurablePlanCatalog(),
    getTaxConfiguration(),
    getOrgBillingProfile(safeOrgId),
  ]);

  if (scenario === 'duplicate_webhook_test' || scenario === 'invalid_signature_webhook_test') {
    const payload = JSON.stringify({
      eventId: `sim_dedup_${safeOrgId}_${scenario === 'duplicate_webhook_test' ? 'fixed' : Date.now()}`,
      eventType: 'subscription.renewed',
      orgId: safeOrgId,
      planId: sub.planId,
    });
    if (scenario === 'invalid_signature_webhook_test') {
      try {
        await processPaymentWebhook('mock', payload, 't=simulated,v1=000000deadbeef');
      } catch {
        // Expected rejection logged in webhookLogs
      }
      const overview = await getFullOrganizationBillingOverview(safeOrgId);
      return {
        overview,
        message: 'Simulated invalid-signature webhook rejected and logged for audit review.',
      };
    }

    const sig = signMockWebhookPayload(payload);
    await processPaymentWebhook('mock', payload, sig);
    const second = await processPaymentWebhook('mock', payload, sig);
    const overview = await getFullOrganizationBillingOverview(safeOrgId);
    return {
      overview,
      webhookLog: second.webhookLog,
      message: second.duplicate
        ? 'Delivered webhook twice; duplicate event was safely ignored via idempotency guard.'
        : 'Webhook processed.',
    };
  }

  const targetPlanId = sub.pendingDowngradePlanId || (sub.planId === 'free' ? 'starter' : sub.planId);
  const targetInterval = sub.pendingDowngradeInterval || sub.billingInterval;
  const quote = calculateSubscriptionBillingQuote({
    currentSubscription: { ...sub, planId: targetPlanId, billingInterval: targetInterval },
    targetPlanId,
    targetInterval,
    plans,
    taxConfig,
    applyProration: false,
  });

  const ts = nowIso();
  const mockProvider = getMockPaymentProvider();
  const simulateFailure =
    scenario === 'failed_recurring_payment' || scenario === 'retry_payment_fail';

  const renewalResult = await mockProvider.handleSubscriptionRenewal({
    orgId: safeOrgId,
    providerSubscriptionId: sub.providerSubscriptionId,
    amountUsd: quote.totalUsd,
    currency: quote.currency,
    simulateFailure,
  });

  const invoiceId = createId('inv');
  const invoiceNumber = await allocateInvoiceNumber(true);
  const txId = createId('tx');

  const tx: PaymentTransaction = {
    transactionId: txId,
    orgId: safeOrgId,
    checkoutSessionId: null,
    invoiceId,
    subscriptionId: sub.providerSubscriptionId || `sim_sub_${safeOrgId}`,
    providerId: 'mock',
    providerTransactionRef: renewalResult.providerTransactionRef,
    isSimulated: true,
    environmentLabel: 'TEST / SIMULATED',
    amountUsd: quote.totalUsd,
    refundedAmountUsd: 0,
    currency: quote.currency,
    status: renewalResult.succeeded ? 'succeeded' : 'failed',
    failureCode: renewalResult.failureCode,
    failureReason: renewalResult.failureReason,
    idempotencyKey: `idem_ren_${invoiceId}`,
    createdAt: ts,
    updatedAt: ts,
  };
  await saveTransactionRecord(tx);

  const invoice: InvoiceRecord = {
    invoiceId,
    invoiceNumber,
    orgId: safeOrgId,
    customerBillingName: billingProfile.billingName,
    billingAddress: billingProfile.billingAddress || 'Not supplied',
    billingEmail: billingProfile.billingEmail || caller.email,
    taxRegistrationNumber: billingProfile.taxRegistrationNumber || '',
    subscriptionId: sub.providerSubscriptionId || `sim_sub_${safeOrgId}`,
    planId: quote.planId,
    planName: quote.planName,
    planVersion: quote.planVersion,
    billingInterval: quote.billingInterval,
    billingPeriodStart: quote.billingPeriodStart,
    billingPeriodEnd: quote.billingPeriodEnd,
    issueDate: ts,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    paidDate: renewalResult.succeeded ? ts : null,
    currency: quote.currency,
    lineItems: quote.lineItems,
    subtotalUsd: quote.subtotalUsd,
    prorationCreditUsd: 0,
    discountUsd: quote.discountUsd,
    taxRatePercent: quote.taxRatePercent,
    taxAmountUsd: quote.taxAmountUsd,
    totalUsd: quote.totalUsd,
    status: renewalResult.succeeded ? 'paid' : 'overdue',
    relatedTransactionId: txId,
    refundedAmountUsd: 0,
    refunds: [],
    isSimulated: true,
    environmentLabel: 'TEST / SIMULATED',
    immutableSnapshot: true,
    createdAt: ts,
    updatedAt: ts,
  };
  await saveInvoiceRecord(invoice);

  let message = '';
  if (renewalResult.succeeded) {
    const period = computeBillingPeriodTimestamps(Date.now(), targetInterval);
    const nextSub: OrganizationSubscription = {
      ...sub,
      planId: targetPlanId,
      billingInterval: targetInterval,
      status: 'active',
      recurringStatus: 'active',
      currentPeriodStart: period.startIso,
      currentPeriodEnd: period.endIso,
      gracePeriodEndsAt: null,
      paymentRetryCount: 0,
      lastPaymentError: null,
      lastInvoiceId: invoiceId,
      pendingDowngradePlanId: null,
      pendingDowngradeInterval: null,
      provider: 'mock_gateway',
      updatedAt: ts,
      updatedByUid: caller.uid,
    };
    await saveOrgSubscription(safeOrgId, nextSub);
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'subscription_renewed',
      previousPlanId: sub.planId,
      newPlanId: targetPlanId,
      previousStatus: sub.status,
      newStatus: 'active',
      provider: 'mock_gateway',
      note: `[TEST / SIMULATED] Subscription renewal paid ($${quote.totalUsd.toFixed(2)}, invoice ${invoiceNumber}).`,
    });
    message = `[TEST / SIMULATED] Renewal payment succeeded; invoice ${invoiceNumber} marked Paid.`;
  } else {
    const nextAttempts = (sub.paymentRetryCount || 0) + 1;
    const failureGuidance = await mockProvider.handlePaymentFailure({
      orgId: safeOrgId,
      providerSubscriptionId: sub.providerSubscriptionId,
      attemptCount: sub.paymentRetryCount || 0,
      failureCode: renewalResult.failureCode || undefined,
    });
    const graceEnds =
      sub.gracePeriodEndsAt ||
      new Date(Date.now() + failureGuidance.graceDays * 24 * 60 * 60 * 1000).toISOString();
    const nextSub: OrganizationSubscription = {
      ...sub,
      status: 'past_due',
      recurringStatus: failureGuidance.retryRecommended ? 'grace_period' : 'past_due',
      gracePeriodEndsAt: graceEnds,
      paymentRetryCount: nextAttempts,
      lastPaymentError: failureGuidance.message,
      lastInvoiceId: invoiceId,
      provider: 'mock_gateway',
      updatedAt: ts,
      updatedByUid: caller.uid,
    };
    await saveOrgSubscription(safeOrgId, nextSub);
    await appendBillingEvent(safeOrgId, {
      actorUid: caller.uid,
      actorEmail: caller.email,
      type: 'grace_period_entered',
      previousPlanId: sub.planId,
      newPlanId: sub.planId,
      previousStatus: sub.status,
      newStatus: 'past_due',
      provider: 'mock_gateway',
      note: `[TEST / SIMULATED] Renewal failed (${renewalResult.failureCode}); retry count ${nextAttempts}, grace period until ${new Date(graceEnds).toLocaleDateString()}.`,
    });
    message = `[TEST / SIMULATED] Recurring payment failed; subscription moved to past_due with 7-day grace period (${invoiceNumber} Overdue).`;
  }

  const overview = await getFullOrganizationBillingOverview(safeOrgId);
  return { overview, message };
}

// ---------------------------------------------------------------------------
// Provider Webhook Verification & Idempotent Ingestion
// ---------------------------------------------------------------------------
export async function processPaymentWebhook(
  providerId: SupportedProviderId,
  rawBody: string,
  signatureHeader: string | undefined
): Promise<{
  ok: boolean;
  duplicate: boolean;
  webhookLog: WebhookEventRecord;
}> {
  const adapter = getGatewayAdapter(providerId);
  const parsed = await adapter.verifyAndParseWebhook(rawBody, signatureHeader);
  const ts = nowIso();
  const webhookId = createId('whk');
  const orgId = typeof parsed.payload.orgId === 'string' ? parsed.payload.orgId : null;
  const checkoutSessionId =
    typeof parsed.payload.checkoutSessionId === 'string' ? parsed.payload.checkoutSessionId : null;
  const invoiceId = typeof parsed.payload.invoiceId === 'string' ? parsed.payload.invoiceId : null;
  const transactionId =
    typeof parsed.payload.transactionId === 'string' ? parsed.payload.transactionId : null;

  if (!parsed.signatureValid) {
    const log: WebhookEventRecord = {
      webhookId,
      eventId: parsed.eventId || 'unknown',
      providerId,
      eventType: parsed.eventType,
      signatureValid: false,
      processingStatus: 'rejected_invalid_signature',
      isSimulated: parsed.isSimulated,
      orgId,
      checkoutSessionId,
      invoiceId,
      transactionId,
      summary: parsed.errorMessage || 'Invalid webhook signature rejected.',
      receivedAt: ts,
    };
    await appendWebhookLog(log, false);
    throw new WorkspaceHttpError(
      parsed.errorMessage || 'Webhook signature verification failed.',
      400,
      'INVALID_WEBHOOK_SIGNATURE'
    );
  }

  if (await hasProcessedWebhook(providerId, parsed.eventId)) {
    const dupLog: WebhookEventRecord = {
      webhookId,
      eventId: parsed.eventId,
      providerId,
      eventType: parsed.eventType,
      signatureValid: true,
      processingStatus: 'duplicate_ignored',
      isSimulated: parsed.isSimulated,
      orgId,
      checkoutSessionId,
      invoiceId,
      transactionId,
      summary: `Duplicate webhook "${parsed.eventId}" (${parsed.eventType}) safely ignored.`,
      receivedAt: ts,
    };
    await appendWebhookLog(dupLog, false);
    return { ok: true, duplicate: true, webhookLog: dupLog };
  }

  if (parsed.isSimulated && isProductionLiveBillingEnabled()) {
    throw new WorkspaceHttpError(
      'Simulated webhooks are disabled in live production billing mode.',
      403,
      'SIMULATED_PAYMENTS_DISABLED_IN_PROD'
    );
  }

  const processedLog: WebhookEventRecord = {
    webhookId,
    eventId: parsed.eventId,
    providerId,
    eventType: parsed.eventType as WebhookEventType,
    signatureValid: true,
    processingStatus: 'processed',
    isSimulated: parsed.isSimulated,
    orgId,
    checkoutSessionId,
    invoiceId,
    transactionId,
    summary: `Verified & processed ${parsed.eventType} (${parsed.isSimulated ? 'TEST / SIMULATED' : 'LIVE'}).`,
    receivedAt: ts,
  };
  await appendWebhookLog(processedLog, true);

  return { ok: true, duplicate: false, webhookLog: processedLog };
}

// ---------------------------------------------------------------------------
// Platform Financial Administration Overview
// ---------------------------------------------------------------------------
export async function getPlatformFinancialAdminOverview(
  _caller: VerifiedCaller
): Promise<PlatformFinancialAdminOverview> {
  const [taxConfig, db] = await Promise.all([
    getTaxConfiguration(),
    Promise.resolve(getDbIfReady()),
  ]);

  let invoices: InvoiceRecord[] = [];
  let transactions: PaymentTransaction[] = [];
  let refunds: RefundRecord[] = [];
  let webhookLogs: WebhookEventRecord[] = [];

  if (!db) {
    invoices = Array.from(devInvoices.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    transactions = Array.from(devTransactions.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    refunds = Array.from(devRefunds.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    webhookLogs = [...devWebhookLogs];
  } else {
    const [invSnap, txSnap, refSnap, whkSnap] = await Promise.all([
      db.collectionGroup('invoices').orderBy('createdAt', 'desc').limit(100).get(),
      db.collectionGroup('transactions').orderBy('createdAt', 'desc').limit(100).get(),
      db.collectionGroup('refunds').orderBy('createdAt', 'desc').limit(100).get(),
      db
        .collection('platform')
        .doc('billingConfig')
        .collection('webhooks')
        .orderBy('receivedAt', 'desc')
        .limit(60)
        .get(),
    ]);
    invoices = invSnap.docs.map((d) => d.data() as InvoiceRecord);
    transactions = txSnap.docs.map((d) => d.data() as PaymentTransaction);
    refunds = refSnap.docs.map((d) => d.data() as RefundRecord);
    webhookLogs = whkSnap.docs.map((d) => d.data() as WebhookEventRecord);
  }

  let simulatedGrossRevenueUsd = 0;
  let simulatedRefundedUsd = 0;
  let paidInvoicesCount = 0;
  let openOrOverdueInvoicesCount = 0;

  for (const inv of invoices) {
    if (inv.status === 'paid' || inv.status === 'partially_refunded' || inv.status === 'refunded') {
      simulatedGrossRevenueUsd += inv.totalUsd;
      paidInvoicesCount += 1;
    } else if (inv.status === 'issued' || inv.status === 'pending' || inv.status === 'overdue') {
      openOrOverdueInvoicesCount += 1;
    }
    simulatedRefundedUsd += inv.refundedAmountUsd || 0;
  }

  const failedTransactionsCount = transactions.filter((t) => t.status === 'failed').length;

  return {
    taxConfig,
    providers: listAllGatewayCapabilities(),
    invoices,
    transactions,
    refunds,
    webhookLogs,
    financialSummary: {
      simulatedGrossRevenueUsd: roundCurrency(simulatedGrossRevenueUsd),
      simulatedRefundedUsd: roundCurrency(simulatedRefundedUsd),
      paidInvoicesCount,
      openOrOverdueInvoicesCount,
      failedTransactionsCount,
      webhookDeliveriesCount: webhookLogs.length,
    },
  };
}
