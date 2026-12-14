export type SubscriptionPlanId = 'free' | 'starter' | 'professional' | 'business';

export type BillingInterval = 'monthly' | 'annual';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'suspended';

export type PaymentProviderKind =
  | 'none'
  | 'simulated_adapter'
  | 'mock_gateway'
  | 'stripe_ready'
  | 'paytabs_ready'
  | 'hyperpay_ready'
  | 'tap_ready';

export type SupportedProviderId =
  | 'mock'
  | 'stripe_stub'
  | 'paytabs_stub'
  | 'hyperpay_stub'
  | 'tap_stub';

export type RecurringBillingState =
  | 'none'
  | 'active'
  | 'past_due'
  | 'retrying'
  | 'grace_period'
  | 'canceled';

export interface ProviderCapabilities {
  providerId: SupportedProviderId;
  displayName: string;
  regionFocus: string;
  isConfigured: boolean;
  isSimulated: boolean;
  supportsCheckoutSessions: boolean;
  supportsRecurringBilling: boolean;
  supportsWebhooks: boolean;
  supportsFullRefund: boolean;
  supportsPartialRefund: boolean;
  supportsSubscriptionProration: boolean;
  supportsIdempotencyKeys: boolean;
  supportedCurrencies: string[];
  limitations: string[];
}

export interface PlanQuotas {
  maxSeats: number;
  maxActiveProjects: number;
  maxStorageMb: number;
  maxMonthlyAiRequests: number;
  maxMonthlyExports: number;
  maxDocumentsPerProject: number;
}

export interface PlanEntitlementFeatures {
  cloudProjects: boolean;
  teamCollaboration: boolean;
  privateDocumentVault: boolean;
  aiAssistantAndMatch: boolean;
  aiPrepAndStrategyReports: boolean;
  csvJsonExport: boolean;
  usageAnalyticsDashboard: boolean;
  priorityVerificationQueue: boolean;
}

export interface SubscriptionPlanDefinition {
  planId: SubscriptionPlanId;
  name: string;
  planVersion?: string;
  targetAudience: string;
  summary: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  trialDays: number;
  highlighted?: boolean;
  isActive: boolean;
  quotas: PlanQuotas;
  features: PlanEntitlementFeatures;
}

export interface OrganizationSubscription {
  orgId: string;
  planId: SubscriptionPlanId;
  planVersion?: string;
  billingInterval: BillingInterval;
  status: SubscriptionStatus;
  recurringStatus?: RecurringBillingState;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  gracePeriodEndsAt?: string | null;
  paymentRetryCount?: number;
  lastPaymentError?: string | null;
  lastInvoiceId?: string | null;
  pendingDowngradePlanId?: SubscriptionPlanId | null;
  pendingDowngradeInterval?: BillingInterval | null;
  provider: PaymentProviderKind;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  customQuotaOverrides?: Partial<PlanQuotas>;
  customFeatureOverrides?: Partial<PlanEntitlementFeatures>;
  updatedAt: string;
  updatedByUid: string | null;
}

export interface EffectiveEntitlements {
  orgId: string;
  basePlan: SubscriptionPlanDefinition;
  effectivePlanId: SubscriptionPlanId;
  effectiveStatus: SubscriptionStatus;
  trialActive: boolean;
  trialExpiredFallback: boolean;
  quotas: PlanQuotas;
  features: PlanEntitlementFeatures;
  hasCustomOverrides: boolean;
}

export interface OrganizationUsagePeriod {
  orgId: string;
  periodKey: string; // YYYY-MM
  aiRequestsUsed: number;
  aiTokensUsed: number;
  exportsUsed: number;
  documentsUploadedCount: number;
  storageUsedBytes: number;
  activeProjectsCount: number;
  seatsUsedCount: number;
  breakdownByFeature: Record<string, number>;
  lastUpdatedAt: string;
}

export type UsageMetricKey =
  | 'maxSeats'
  | 'maxActiveProjects'
  | 'maxStorageMb'
  | 'maxMonthlyAiRequests'
  | 'maxMonthlyExports'
  | 'maxDocumentsPerProject';

export interface QuotaCheckResult {
  allowed: boolean;
  metric: UsageMetricKey;
  current: number;
  limit: number;
  remaining: number;
  requestedDelta: number;
  code: 'OK' | 'ENTITLEMENT_QUOTA_EXCEEDED' | 'SUBSCRIPTION_SUSPENDED';
  message: string;
  recommendedPlanId: SubscriptionPlanId | null;
}

export interface FeatureCheckResult {
  allowed: boolean;
  feature: keyof PlanEntitlementFeatures;
  code: 'OK' | 'ENTITLEMENT_FEATURE_LOCKED' | 'SUBSCRIPTION_SUSPENDED';
  message: string;
  recommendedPlanId: SubscriptionPlanId | null;
}

export interface BillingLifecycleEvent {
  eventId: string;
  orgId: string;
  actorUid: string;
  actorEmail: string;
  type:
    | 'subscription_initialized'
    | 'trial_started'
    | 'plan_changed'
    | 'interval_changed'
    | 'subscription_canceled'
    | 'subscription_resumed'
    | 'admin_override'
    | 'usage_reset'
    | 'checkout_created'
    | 'payment_succeeded'
    | 'payment_failed'
    | 'payment_retry_scheduled'
    | 'grace_period_entered'
    | 'subscription_renewed'
    | 'refund_requested'
    | 'refund_completed'
    | 'downgrade_scheduled';
  previousPlanId: SubscriptionPlanId | null;
  newPlanId: SubscriptionPlanId;
  previousStatus: SubscriptionStatus | null;
  newStatus: SubscriptionStatus;
  provider: PaymentProviderKind;
  note: string;
  createdAt: string;
}

export interface OrganizationBillingProfile {
  orgId: string;
  billingName: string;
  billingEmail: string;
  billingAddress: string;
  billingCountry: string;
  taxRegistrationNumber: string;
  currency: string;
  updatedAt: string;
}

export interface TaxConfiguration {
  taxEnabled: boolean;
  taxName: string;
  taxRatePercent: number;
  taxBehavior: 'exclusive' | 'inclusive';
  additionalServiceFeeUsd: number;
  defaultCurrency: string;
  applicableCountries: string[];
  updatedAt: string;
}

export interface InvoiceLineItem {
  lineId: string;
  description: string;
  quantity: number;
  unitAmountUsd: number;
  amountUsd: number;
  type: 'subscription' | 'proration_credit' | 'tax' | 'discount' | 'additional_charge';
}

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'pending'
  | 'paid'
  | 'overdue'
  | 'canceled'
  | 'partially_refunded'
  | 'refunded';

export interface RefundSummaryItem {
  refundId: string;
  amountUsd: number;
  refundType: 'full' | 'partial';
  status: 'requested' | 'completed' | 'failed';
  reason: string;
  createdAt: string;
  completedAt: string | null;
}

export interface InvoiceRecord {
  invoiceId: string;
  invoiceNumber: string;
  orgId: string;
  customerBillingName: string;
  billingAddress: string;
  billingEmail: string;
  taxRegistrationNumber: string;
  subscriptionId: string | null;
  planId: SubscriptionPlanId;
  planName: string;
  planVersion: string;
  billingInterval: BillingInterval;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  issueDate: string;
  dueDate: string | null;
  paidDate: string | null;
  currency: string;
  lineItems: InvoiceLineItem[];
  subtotalUsd: number;
  prorationCreditUsd: number;
  discountUsd: number;
  taxRatePercent: number;
  taxAmountUsd: number;
  totalUsd: number;
  status: InvoiceStatus;
  relatedTransactionId: string | null;
  refundedAmountUsd: number;
  refunds: RefundSummaryItem[];
  isSimulated: boolean;
  environmentLabel: 'TEST / SIMULATED' | 'LIVE';
  immutableSnapshot: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CheckoutOrderStatus =
  | 'order_created'
  | 'payment_pending'
  | 'payment_confirmed'
  | 'payment_failed'
  | 'payment_canceled'
  | 'expired';

export type PlanChangeKind = 'initial' | 'upgrade' | 'downgrade' | 'renewal' | 'interval_switch';

export interface CheckoutSession {
  sessionId: string;
  orgId: string;
  actorUid: string;
  actorEmail: string;
  providerId: SupportedProviderId;
  isSimulated: boolean;
  environmentLabel: 'TEST / SIMULATED' | 'LIVE';
  planId: SubscriptionPlanId;
  planName: string;
  planVersion: string;
  billingInterval: BillingInterval;
  changeType: PlanChangeKind;
  applyTiming: 'immediate' | 'at_period_end';
  currency: string;
  subtotalUsd: number;
  prorationCreditUsd: number;
  discountUsd: number;
  additionalChargeUsd: number;
  taxRatePercent: number;
  taxAmountUsd: number;
  totalUsd: number;
  lineItems: InvoiceLineItem[];
  billingProfile: OrganizationBillingProfile;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  status: CheckoutOrderStatus;
  hostedCheckoutUrl: string;
  expiresAt: string;
  invoiceId: string | null;
  transactionId: string | null;
  failureMessage: string | null;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
}

export type PaymentTransactionStatus =
  | 'pending'
  | 'succeeded'
  | 'failed'
  | 'canceled'
  | 'partially_refunded'
  | 'refunded'
  | 'disputed';

export interface PaymentTransaction {
  transactionId: string;
  orgId: string;
  checkoutSessionId: string | null;
  invoiceId: string | null;
  subscriptionId: string | null;
  providerId: SupportedProviderId;
  providerTransactionRef: string;
  isSimulated: boolean;
  environmentLabel: 'TEST / SIMULATED' | 'LIVE';
  amountUsd: number;
  refundedAmountUsd: number;
  currency: string;
  status: PaymentTransactionStatus;
  failureCode: string | null;
  failureReason: string | null;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface RefundRecord {
  refundId: string;
  orgId: string;
  transactionId: string;
  invoiceId: string;
  providerId: SupportedProviderId;
  providerRefundRef: string;
  isSimulated: boolean;
  environmentLabel: 'TEST / SIMULATED' | 'LIVE';
  amountUsd: number;
  refundType: 'full' | 'partial';
  status: 'requested' | 'completed' | 'failed';
  reason: string;
  requestedByUid: string;
  requestedByEmail: string;
  createdAt: string;
  completedAt: string | null;
}

export type WebhookEventType =
  | 'payment.succeeded'
  | 'payment.failed'
  | 'payment.pending'
  | 'checkout.expired'
  | 'subscription.renewed'
  | 'subscription.renewal_failed'
  | 'refund.completed';

export interface WebhookEventRecord {
  webhookId: string;
  eventId: string;
  providerId: SupportedProviderId;
  eventType: WebhookEventType;
  signatureValid: boolean;
  processingStatus:
    | 'processed'
    | 'duplicate_ignored'
    | 'rejected_invalid_signature'
    | 'failed';
  isSimulated: boolean;
  orgId: string | null;
  checkoutSessionId: string | null;
  invoiceId: string | null;
  transactionId: string | null;
  summary: string;
  receivedAt: string;
}

export interface OrganizationBillingOverview {
  subscription: OrganizationSubscription;
  effectiveEntitlements: EffectiveEntitlements;
  usage: OrganizationUsagePeriod;
  events: BillingLifecycleEvent[];
  plans: SubscriptionPlanDefinition[];
  billingProfile: OrganizationBillingProfile;
  taxConfig: TaxConfiguration;
  invoices: InvoiceRecord[];
  transactions: PaymentTransaction[];
  refunds: RefundRecord[];
  providers: ProviderCapabilities[];
  paymentProviderMode: {
    activeProvider: PaymentProviderKind;
    isSimulated: boolean;
    message: string;
  };
}

export interface PlatformSubscriptionAdminOverview {
  plans: SubscriptionPlanDefinition[];
  organizations: Array<{
    orgId: string;
    name: string;
    subscription: OrganizationSubscription;
    usage: OrganizationUsagePeriod;
    estimatedMonthlyRevenueUsd: number;
  }>;
  summary: {
    totalOrgs: number;
    activePaidOrgs: number;
    trialingOrgs: number;
    simulatedMrrUsd: number;
    totalMonthlyAiRequests: number;
    totalMonthlyExports: number;
    totalStorageMb: number;
  };
}

export interface PlatformFinancialAdminOverview {
  taxConfig: TaxConfiguration;
  providers: ProviderCapabilities[];
  invoices: InvoiceRecord[];
  transactions: PaymentTransaction[];
  refunds: RefundRecord[];
  webhookLogs: WebhookEventRecord[];
  financialSummary: {
    simulatedGrossRevenueUsd: number;
    simulatedRefundedUsd: number;
    paidInvoicesCount: number;
    openOrOverdueInvoicesCount: number;
    failedTransactionsCount: number;
    webhookDeliveriesCount: number;
  };
}

