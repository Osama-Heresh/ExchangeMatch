import crypto from 'node:crypto';
import type {
  BillingInterval,
  CheckoutOrderStatus,
  PaymentTransactionStatus,
  ProviderCapabilities,
  RefundRecord,
  SubscriptionPlanId,
  SupportedProviderId,
  WebhookEventType,
} from '../../src/types/billing.ts';
import type {
  CreateGatewayCheckoutInput,
  GatewayCheckoutResult,
  GatewayPaymentFailureInput,
  GatewayPaymentVerificationResult,
  GatewayRecurringStatusResult,
  GatewayRefundInput,
  GatewayRefundResult,
  GatewayRenewalInput,
  GatewayRenewalResult,
  GatewayTransactionLookupResult,
  GatewayWebhookParseResult,
  PaymentGatewayAdapter,
} from '../paymentProvider.ts';

// Ephemeral dev HMAC secret fallback when MOCK_WEBHOOK_SECRET is not set.
const EPHEMERAL_MOCK_WEBHOOK_SECRET = crypto.randomBytes(32).toString('hex');

function getMockWebhookSecret(): string {
  const envSecret = (process.env.MOCK_WEBHOOK_SECRET || '').trim();
  return envSecret || EPHEMERAL_MOCK_WEBHOOK_SECRET;
}

export function signMockWebhookPayload(rawPayload: string): string {
  const sig = crypto
    .createHmac('sha256', getMockWebhookSecret())
    .update(rawPayload, 'utf8')
    .digest('hex');
  return `t=simulated,v1=${sig}`;
}

export type MockCheckoutOutcome =
  | 'successful_payment'
  | 'declined_payment'
  | 'pending_payment'
  | 'expired_checkout'
  | 'canceled_order';

interface MockSessionState {
  sessionId: string;
  orgId: string;
  planId: SubscriptionPlanId;
  billingInterval: BillingInterval;
  amountUsd: number;
  currency: string;
  status: CheckoutOrderStatus;
  hostedCheckoutUrl: string;
  expiresAt: string;
  transactionId: string | null;
}

interface MockTransactionState {
  transactionId: string;
  providerTransactionRef: string;
  orgId: string;
  amountUsd: number;
  refundedAmountUsd: number;
  currency: string;
  status: PaymentTransactionStatus;
  failureCode: string | null;
  failureReason: string | null;
}

interface MockRefundState {
  refundId: string;
  providerRefundRef: string;
  transactionId: string;
  amountUsd: number;
  refundType: 'full' | 'partial';
  status: RefundRecord['status'];
  completedAt: string | null;
}

const mockSessions = new Map<string, MockSessionState>();
const mockTransactions = new Map<string, MockTransactionState>();
const mockRefunds = new Map<string, MockRefundState>();

export function resetMockProviderStoreForTests(): void {
  mockSessions.clear();
  mockTransactions.clear();
  mockRefunds.clear();
}

export class MockPaymentProvider implements PaymentGatewayAdapter {
  readonly providerId: SupportedProviderId = 'mock';
  readonly isSimulated = true;

  getCapabilities(): ProviderCapabilities {
    return {
      providerId: 'mock',
      displayName: 'MockPaymentProvider (TEST / SIMULATED)',
      regionFocus: 'Development & Sandbox Verification',
      isConfigured: true,
      isSimulated: true,
      supportsCheckoutSessions: true,
      supportsRecurringBilling: true,
      supportsWebhooks: true,
      supportsFullRefund: true,
      supportsPartialRefund: true,
      supportsSubscriptionProration: true,
      supportsIdempotencyKeys: true,
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'AED', 'SAR'],
      limitations: [
        'Simulated transactions only (labeled TEST / SIMULATED); never moves real funds.',
        'Blocked from activating live production subscriptions when LIVE_PRODUCTION_BILLING=true.',
        'Does not accept, process, or store real credit card PAN, CVV, or bank credentials.',
      ],
    };
  }

  async createCheckoutSession(input: CreateGatewayCheckoutInput): Promise<GatewayCheckoutResult> {
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const state: MockSessionState = {
      sessionId: input.sessionId,
      orgId: input.orgId,
      planId: input.planId,
      billingInterval: input.billingInterval,
      amountUsd: input.amountUsd,
      currency: input.currency,
      status: 'order_created',
      hostedCheckoutUrl: `#checkout?session=${encodeURIComponent(input.sessionId)}`,
      expiresAt,
      transactionId: null,
    };
    mockSessions.set(input.sessionId, state);

    return {
      providerId: this.providerId,
      sessionId: state.sessionId,
      hostedCheckoutUrl: state.hostedCheckoutUrl,
      status: state.status,
      expiresAt: state.expiresAt,
      isSimulated: true,
    };
  }

  async retrieveCheckoutSession(sessionId: string): Promise<GatewayCheckoutResult | null> {
    const found = mockSessions.get(sessionId);
    if (!found) return null;
    if (
      (found.status === 'order_created' || found.status === 'payment_pending') &&
      Date.parse(found.expiresAt) < Date.now()
    ) {
      found.status = 'expired';
    }
    return {
      providerId: this.providerId,
      sessionId: found.sessionId,
      hostedCheckoutUrl: found.hostedCheckoutUrl,
      status: found.status,
      expiresAt: found.expiresAt,
      isSimulated: true,
    };
  }

  simulateCheckoutOutcome(
    sessionId: string,
    outcome: MockCheckoutOutcome,
    fallbackMeta?: { orgId: string; amountUsd: number; currency: string; idempotencyKey: string }
  ): {
    orderStatus: CheckoutOrderStatus;
    transactionStatus: PaymentTransactionStatus | null;
    providerTransactionRef: string | null;
    failureCode: string | null;
    failureReason: string | null;
    expiresAt?: string;
  } {
    const existing = mockSessions.get(sessionId);
    const ref = `TEST_TXN_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const txId = `tx_${crypto.randomBytes(8).toString('hex')}`;

    const recordMockTx = (
      status: PaymentTransactionStatus,
      failureCode: string | null,
      failureReason: string | null
    ) => {
      const amount = existing?.amountUsd ?? fallbackMeta?.amountUsd ?? 0;
      const currency = existing?.currency ?? fallbackMeta?.currency ?? 'USD';
      const orgId = existing?.orgId ?? fallbackMeta?.orgId ?? 'unknown';
      mockTransactions.set(txId, {
        transactionId: txId,
        providerTransactionRef: ref,
        orgId,
        amountUsd: amount,
        refundedAmountUsd: 0,
        currency,
        status,
        failureCode,
        failureReason,
      });
    };

    if (outcome === 'successful_payment') {
      if (existing) {
        existing.status = 'payment_confirmed';
        existing.transactionId = txId;
      }
      recordMockTx('succeeded', null, null);
      return {
        orderStatus: 'payment_confirmed',
        transactionStatus: 'succeeded',
        providerTransactionRef: ref,
        failureCode: null,
        failureReason: null,
      };
    }

    if (outcome === 'declined_payment') {
      if (existing) {
        existing.status = 'payment_failed';
        existing.transactionId = txId;
      }
      recordMockTx(
        'failed',
        'TEST_CARD_DECLINED',
        'Simulated issuer decline (TEST / SIMULATED — no real card charged).'
      );
      return {
        orderStatus: 'payment_failed',
        transactionStatus: 'failed',
        providerTransactionRef: ref,
        failureCode: 'TEST_CARD_DECLINED',
        failureReason: 'Simulated issuer decline (TEST / SIMULATED — no real card charged).',
      };
    }

    if (outcome === 'pending_payment') {
      if (existing) {
        existing.status = 'payment_pending';
        existing.transactionId = txId;
      }
      recordMockTx('pending', null, 'Awaiting simulated bank/3DS confirmation (TEST).');
      return {
        orderStatus: 'payment_pending',
        transactionStatus: 'pending',
        providerTransactionRef: ref,
        failureCode: null,
        failureReason: 'Awaiting simulated bank/3DS confirmation (TEST).',
      };
    }

    if (outcome === 'expired_checkout') {
      const expiredIso = new Date(Date.now() - 60_000).toISOString();
      if (existing) {
        existing.status = 'expired';
        existing.expiresAt = expiredIso;
      }
      return {
        orderStatus: 'expired',
        transactionStatus: null,
        providerTransactionRef: null,
        failureCode: 'CHECKOUT_EXPIRED',
        failureReason: 'Simulated checkout session expired prior to completion.',
        expiresAt: expiredIso,
      };
    }

    if (existing) {
      existing.status = 'payment_canceled';
    }
    return {
      orderStatus: 'payment_canceled',
      transactionStatus: null,
      providerTransactionRef: null,
      failureCode: 'CUSTOMER_CANCELED',
      failureReason: 'Simulated checkout canceled before authorization.',
    };
  }

  async retrieveTransaction(transactionId: string): Promise<GatewayTransactionLookupResult | null> {
    const found = mockTransactions.get(transactionId);
    if (!found) return null;
    return {
      providerId: this.providerId,
      transactionId: found.transactionId,
      providerTransactionRef: found.providerTransactionRef,
      status: found.status,
      amountUsd: found.amountUsd,
      refundedAmountUsd: found.refundedAmountUsd,
      currency: found.currency,
      isSimulated: true,
    };
  }

  async verifyPaymentStatus(input: {
    sessionId?: string;
    transactionId?: string;
  }): Promise<GatewayPaymentVerificationResult> {
    if (input.sessionId) {
      const session = mockSessions.get(input.sessionId);
      if (session) {
        return {
          providerId: this.providerId,
          verified: session.status === 'payment_confirmed',
          orderStatus: session.status,
          transactionStatus: session.status === 'payment_confirmed' ? 'succeeded' : 'pending',
          isSimulated: true,
          message: `Simulated session status: ${session.status} (TEST / SIMULATED).`,
        };
      }
    }
    if (input.transactionId) {
      const tx = mockTransactions.get(input.transactionId);
      if (tx) {
        return {
          providerId: this.providerId,
          verified: tx.status === 'succeeded',
          orderStatus: tx.status === 'succeeded' ? 'payment_confirmed' : 'payment_pending',
          transactionStatus: tx.status,
          isSimulated: true,
          message: `Simulated transaction status: ${tx.status} (TEST / SIMULATED).`,
        };
      }
    }
    return {
      providerId: this.providerId,
      verified: false,
      orderStatus: 'order_created',
      transactionStatus: 'pending',
      isSimulated: true,
      message: 'Simulated payment record inspected cleanly.',
    };
  }

  async verifyAndParseWebhook(
    rawBody: string,
    signatureHeader: string | undefined
  ): Promise<GatewayWebhookParseResult> {
    if (!signatureHeader || typeof signatureHeader !== 'string') {
      return {
        signatureValid: false,
        eventId: '',
        eventType: 'payment.failed',
        payload: {},
        isSimulated: true,
        errorMessage: 'Missing simulated webhook signature header.',
      };
    }

    const parts = signatureHeader.split(',');
    const v1Part = parts.find((p) => p.trim().startsWith('v1='));
    const providedHex = v1Part ? v1Part.trim().slice(3) : signatureHeader.trim();
    const expectedHex = crypto
      .createHmac('sha256', getMockWebhookSecret())
      .update(rawBody, 'utf8')
      .digest('hex');

    let signatureValid = false;
    try {
      const a = Buffer.from(providedHex, 'hex');
      const b = Buffer.from(expectedHex, 'hex');
      signatureValid = a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
    } catch {
      signatureValid = false;
    }

    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return {
        signatureValid: false,
        eventId: '',
        eventType: 'payment.failed',
        payload: {},
        isSimulated: true,
        errorMessage: 'Invalid webhook JSON payload.',
      };
    }

    const eventId =
      typeof parsed.eventId === 'string' && parsed.eventId.trim()
        ? parsed.eventId.trim()
        : `sim_evt_${crypto.randomBytes(6).toString('hex')}`;
    const eventType = (parsed.eventType || 'payment.succeeded') as WebhookEventType;

    return {
      signatureValid,
      eventId,
      eventType,
      payload: parsed,
      isSimulated: true,
      errorMessage: signatureValid ? undefined : 'HMAC webhook signature mismatch (rejected).',
    };
  }

  async initiateRefund(input: GatewayRefundInput): Promise<GatewayRefundResult> {
    const refundId = `ref_${crypto.randomBytes(8).toString('hex')}`;
    const providerRefundRef = `TEST_REF_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const settleImmediately = input.simulatePendingOnly !== true;
    const status: RefundRecord['status'] = settleImmediately ? 'completed' : 'requested';
    const completedAt = settleImmediately ? new Date().toISOString() : null;

    mockRefunds.set(refundId, {
      refundId,
      providerRefundRef,
      transactionId: input.transactionId,
      amountUsd: input.amountUsd,
      refundType: input.refundType,
      status,
      completedAt,
    });

    return {
      providerId: this.providerId,
      refundId,
      providerRefundRef,
      status,
      completedAt,
      isSimulated: true,
      message: settleImmediately
        ? `Simulated ${input.refundType} refund completed ($${input.amountUsd.toFixed(2)} TEST).`
        : `Simulated ${input.refundType} refund requested ($${input.amountUsd.toFixed(2)} pending settlement).`,
    };
  }

  async retrieveRefundStatus(refundId: string): Promise<GatewayRefundResult | null> {
    const found = mockRefunds.get(refundId);
    if (!found) return null;
    return {
      providerId: this.providerId,
      refundId: found.refundId,
      providerRefundRef: found.providerRefundRef,
      status: found.status,
      completedAt: found.completedAt,
      isSimulated: true,
      message: `Simulated refund status: ${found.status}.`,
    };
  }

  async cancelRecurringPayment(input: {
    orgId: string;
    providerSubscriptionId: string | null;
  }): Promise<{ canceled: boolean; effectiveAt: string; isSimulated: boolean; message: string }> {
    return {
      canceled: true,
      effectiveAt: new Date().toISOString(),
      isSimulated: true,
      message: `Simulated recurring billing mandate canceled for ${input.orgId}.`,
    };
  }

  async retrieveRecurringBillingStatus(
    providerSubscriptionId: string | null
  ): Promise<GatewayRecurringStatusResult> {
    return {
      providerId: this.providerId,
      providerSubscriptionId,
      recurringState: providerSubscriptionId ? 'active' : 'none',
      isSimulated: true,
      message: providerSubscriptionId
        ? 'Simulated recurring schedule active.'
        : 'No simulated recurring mandate attached.',
    };
  }

  async handlePaymentFailure(input: GatewayPaymentFailureInput): Promise<{
    retryRecommended: boolean;
    graceDays: number;
    failureCode: string;
    message: string;
  }> {
    return {
      retryRecommended: input.attemptCount < 3,
      graceDays: 7,
      failureCode: input.failureCode || 'SIMULATED_RENEWAL_DECLINED',
      message:
        input.attemptCount < 3
          ? 'Simulated payment failure recorded; retry # ' + (input.attemptCount + 1) + ' permitted during 7-day grace period.'
          : 'Maximum simulated payment retries reached; manual intervention or plan downgrade required.',
    };
  }

  async handleSubscriptionRenewal(input: GatewayRenewalInput): Promise<GatewayRenewalResult> {
    const txRef = `TEST_REN_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    if (input.simulateFailure) {
      return {
        succeeded: false,
        providerTransactionRef: txRef,
        failureCode: 'SIMULATED_INSUFFICIENT_FUNDS',
        failureReason: 'Simulated recurring renewal failure (TEST / SIMULATED).',
        isSimulated: true,
      };
    }
    return {
      succeeded: true,
      providerTransactionRef: txRef,
      failureCode: null,
      failureReason: null,
      isSimulated: true,
    };
  }
}
