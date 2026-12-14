import crypto from 'node:crypto';
import type {
  BillingInterval,
  CheckoutOrderStatus,
  PaymentProviderKind,
  PaymentTransactionStatus,
  ProviderCapabilities,
  RefundRecord,
  SubscriptionPlanId,
  SubscriptionStatus,
  SupportedProviderId,
  WebhookEventType,
} from '../src/types/billing.ts';
import {
  HyperPayAdapterStub,
  PayTabsAdapterStub,
  StripeAdapterStub,
  TapPaymentsAdapterStub,
} from './providers/externalProviderStubs.ts';
import { MockPaymentProvider } from './providers/mockPaymentProvider.ts';

// ---------------------------------------------------------------------------
// Phase 3.1 Backward-Compatible Lifecycle Interface
// ---------------------------------------------------------------------------
export interface ProviderPlanChangeRequest {
  orgId: string;
  actorUid: string;
  actorEmail: string;
  targetPlanId: SubscriptionPlanId;
  billingInterval: BillingInterval;
  startTrial?: boolean;
  trialDays?: number;
}

export interface ProviderPlanChangeResult {
  provider: PaymentProviderKind;
  providerCustomerId: string;
  providerSubscriptionId: string | null;
  status: SubscriptionStatus;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  isSimulated: boolean;
  message: string;
}

export interface ProviderCancelResult {
  provider: PaymentProviderKind;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  isSimulated: boolean;
  message: string;
}

export interface PaymentProviderAdapter {
  readonly kind: PaymentProviderKind;
  readonly isSimulated: boolean;
  getStatusSummary(): {
    activeProvider: PaymentProviderKind;
    isSimulated: boolean;
    message: string;
  };
  applySubscriptionChange(req: ProviderPlanChangeRequest): Promise<ProviderPlanChangeResult>;
  cancelSubscription(orgId: string, providerSubscriptionId: string | null): Promise<ProviderCancelResult>;
  resumeSubscription(orgId: string, providerSubscriptionId: string | null): Promise<ProviderCancelResult>;
}

// ---------------------------------------------------------------------------
// Phase 3.2 Provider-Neutral Payment Gateway Interface
// ---------------------------------------------------------------------------
export interface CreateGatewayCheckoutInput {
  sessionId: string;
  orgId: string;
  planId: SubscriptionPlanId;
  billingInterval: BillingInterval;
  amountUsd: number;
  currency: string;
  customerEmail: string;
  idempotencyKey: string;
}

export interface GatewayCheckoutResult {
  providerId: SupportedProviderId;
  sessionId: string;
  hostedCheckoutUrl: string;
  status: CheckoutOrderStatus;
  expiresAt: string;
  isSimulated: boolean;
}

export interface GatewayTransactionLookupResult {
  providerId: SupportedProviderId;
  transactionId: string;
  providerTransactionRef: string;
  status: PaymentTransactionStatus;
  amountUsd: number;
  refundedAmountUsd: number;
  currency: string;
  isSimulated: boolean;
}

export interface GatewayPaymentVerificationResult {
  providerId: SupportedProviderId;
  verified: boolean;
  orderStatus: CheckoutOrderStatus;
  transactionStatus: PaymentTransactionStatus;
  isSimulated: boolean;
  message: string;
}

export interface GatewayWebhookParseResult {
  signatureValid: boolean;
  eventId: string;
  eventType: WebhookEventType;
  payload: Record<string, unknown>;
  isSimulated: boolean;
  errorMessage?: string;
}

export interface GatewayRefundInput {
  orgId: string;
  transactionId: string;
  providerTransactionRef: string;
  amountUsd: number;
  refundType: 'full' | 'partial';
  reason: string;
  simulatePendingOnly?: boolean;
}

export interface GatewayRefundResult {
  providerId: SupportedProviderId;
  refundId: string;
  providerRefundRef: string;
  status: RefundRecord['status'];
  completedAt: string | null;
  isSimulated: boolean;
  message: string;
}

export interface GatewayRecurringStatusResult {
  providerId: SupportedProviderId;
  providerSubscriptionId: string | null;
  recurringState: 'none' | 'active' | 'past_due' | 'canceled';
  isSimulated: boolean;
  message: string;
}

export interface GatewayPaymentFailureInput {
  orgId: string;
  providerSubscriptionId: string | null;
  attemptCount: number;
  failureCode?: string;
}

export interface GatewayRenewalInput {
  orgId: string;
  providerSubscriptionId: string | null;
  amountUsd: number;
  currency: string;
  simulateFailure?: boolean;
}

export interface GatewayRenewalResult {
  succeeded: boolean;
  providerTransactionRef: string;
  failureCode: string | null;
  failureReason: string | null;
  isSimulated: boolean;
}

export interface PaymentGatewayAdapter {
  readonly providerId: SupportedProviderId;
  readonly isSimulated: boolean;
  getCapabilities(): ProviderCapabilities;
  createCheckoutSession(input: CreateGatewayCheckoutInput): Promise<GatewayCheckoutResult>;
  retrieveCheckoutSession(sessionId: string): Promise<GatewayCheckoutResult | null>;
  retrieveTransaction(transactionId: string): Promise<GatewayTransactionLookupResult | null>;
  verifyPaymentStatus(input: {
    sessionId?: string;
    transactionId?: string;
  }): Promise<GatewayPaymentVerificationResult>;
  verifyAndParseWebhook(
    rawBody: string,
    signatureHeader: string | undefined
  ): Promise<GatewayWebhookParseResult>;
  initiateRefund(input: GatewayRefundInput): Promise<GatewayRefundResult>;
  retrieveRefundStatus(refundId: string): Promise<GatewayRefundResult | null>;
  cancelRecurringPayment(input: {
    orgId: string;
    providerSubscriptionId: string | null;
  }): Promise<{ canceled: boolean; effectiveAt: string; isSimulated: boolean; message: string }>;
  retrieveRecurringBillingStatus(
    providerSubscriptionId: string | null
  ): Promise<GatewayRecurringStatusResult>;
  handlePaymentFailure(input: GatewayPaymentFailureInput): Promise<{
    retryRecommended: boolean;
    graceDays: number;
    failureCode: string;
    message: string;
  }>;
  handleSubscriptionRenewal(input: GatewayRenewalInput): Promise<GatewayRenewalResult>;
}

// ---------------------------------------------------------------------------
// Simulated Phase 3.1 Adapter + Multi-Provider Gateway Registry
// ---------------------------------------------------------------------------
class SimulatedBillingAdapter implements PaymentProviderAdapter {
  readonly kind: PaymentProviderKind = 'simulated_adapter';
  readonly isSimulated = true;

  getStatusSummary() {
    return {
      activeProvider: this.kind,
      isSimulated: true,
      message:
        'Phase 3.2 Simulated Billing & MockPaymentProvider active: checkout orders, TEST invoices, refunds, and webhook signature verification run deterministically with zero real-money charges.',
    };
  }

  async applySubscriptionChange(req: ProviderPlanChangeRequest): Promise<ProviderPlanChangeResult> {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const periodDays = req.billingInterval === 'annual' ? 365 : 30;
    const periodEndIso = new Date(now + periodDays * 24 * 60 * 60 * 1000).toISOString();

    if (req.targetPlanId === 'free') {
      return {
        provider: 'none',
        providerCustomerId: `sim_cus_${crypto.createHash('sha256').update(req.orgId).digest('hex').slice(0, 12)}`,
        providerSubscriptionId: null,
        status: 'active',
        trialStartedAt: null,
        trialEndsAt: null,
        currentPeriodStart: nowIso,
        currentPeriodEnd: periodEndIso,
        isSimulated: true,
        message: 'Switched to Free plan (simulated billing adapter).',
      };
    }

    const trialActive = Boolean(req.startTrial && (req.trialDays ?? 14) > 0);
    const trialEndsIso = trialActive
      ? new Date(now + (req.trialDays ?? 14) * 24 * 60 * 60 * 1000).toISOString()
      : null;

    return {
      provider: this.kind,
      providerCustomerId: `sim_cus_${crypto.createHash('sha256').update(req.orgId).digest('hex').slice(0, 12)}`,
      providerSubscriptionId: `sim_sub_${crypto.randomBytes(6).toString('hex')}`,
      status: trialActive ? 'trialing' : 'active',
      trialStartedAt: trialActive ? nowIso : null,
      trialEndsAt: trialEndsIso,
      currentPeriodStart: nowIso,
      currentPeriodEnd: trialEndsIso || periodEndIso,
      isSimulated: true,
      message: trialActive
        ? `Started ${req.trialDays ?? 14}-day simulated trial on ${req.targetPlanId}.`
        : `Activated ${req.targetPlanId} (${req.billingInterval}) via simulated billing adapter.`,
    };
  }

  async cancelSubscription(
    _orgId: string,
    _providerSubscriptionId: string | null
  ): Promise<ProviderCancelResult> {
    return {
      provider: this.kind,
      cancelAtPeriodEnd: true,
      canceledAt: new Date().toISOString(),
      isSimulated: true,
      message: 'Scheduled cancellation at current period end (simulated billing adapter).',
    };
  }

  async resumeSubscription(
    _orgId: string,
    _providerSubscriptionId: string | null
  ): Promise<ProviderCancelResult> {
    return {
      provider: this.kind,
      cancelAtPeriodEnd: false,
      canceledAt: null,
      isSimulated: true,
      message: 'Subscription renewal resumed (simulated billing adapter).',
    };
  }
}

const defaultAdapter = new SimulatedBillingAdapter();
const mockGateway = new MockPaymentProvider();
const stripeStub = new StripeAdapterStub();
const payTabsStub = new PayTabsAdapterStub();
const hyperPayStub = new HyperPayAdapterStub();
const tapStub = new TapPaymentsAdapterStub();

const gatewayRegistry = new Map<SupportedProviderId, PaymentGatewayAdapter>([
  ['mock', mockGateway],
  ['stripe_stub', stripeStub],
  ['paytabs_stub', payTabsStub],
  ['hyperpay_stub', hyperPayStub],
  ['tap_stub', tapStub],
]);

export function getPaymentProviderAdapter(): PaymentProviderAdapter {
  return defaultAdapter;
}

export function getMockPaymentProvider(): MockPaymentProvider {
  return mockGateway;
}

export function getGatewayAdapter(providerId: SupportedProviderId = 'mock'): PaymentGatewayAdapter {
  return gatewayRegistry.get(providerId) ?? mockGateway;
}

export function listAllGatewayCapabilities(): ProviderCapabilities[] {
  return [
    mockGateway.getCapabilities(),
    stripeStub.getCapabilities(),
    payTabsStub.getCapabilities(),
    hyperPayStub.getCapabilities(),
    tapStub.getCapabilities(),
  ];
}
