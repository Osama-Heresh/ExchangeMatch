import type {
  ProviderCapabilities,
  SupportedProviderId,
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

function providerNotConfiguredError(name: string, envHint: string): never {
  const err = new Error(
    `${name} gateway adapter is isolated and ready for integration, but credentials (${envHint}) are not configured in this Phase 3.2 environment. Use MockPaymentProvider for development testing.`
  ) as Error & { status?: number; code?: string };
  err.status = 503;
  err.code = 'PROVIDER_CREDENTIALS_NOT_CONFIGURED';
  throw err;
}

abstract class BaseExternalProviderStub implements PaymentGatewayAdapter {
  abstract readonly providerId: SupportedProviderId;
  readonly isSimulated = false;
  protected abstract readonly displayName: string;
  protected abstract readonly envHint: string;

  abstract getCapabilities(): ProviderCapabilities;

  async createCheckoutSession(_input: CreateGatewayCheckoutInput): Promise<GatewayCheckoutResult> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async retrieveCheckoutSession(_sessionId: string): Promise<GatewayCheckoutResult | null> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async retrieveTransaction(_transactionId: string): Promise<GatewayTransactionLookupResult | null> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async verifyPaymentStatus(_input: {
    sessionId?: string;
    transactionId?: string;
  }): Promise<GatewayPaymentVerificationResult> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async verifyAndParseWebhook(
    _rawBody: string,
    _signatureHeader: string | undefined
  ): Promise<GatewayWebhookParseResult> {
    return {
      signatureValid: false,
      eventId: '',
      eventType: 'payment.failed',
      payload: {},
      isSimulated: false,
      errorMessage: `${this.displayName} webhook signing secret (${this.envHint}) is not configured.`,
    };
  }

  async initiateRefund(_input: GatewayRefundInput): Promise<GatewayRefundResult> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async retrieveRefundStatus(_refundId: string): Promise<GatewayRefundResult | null> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async cancelRecurringPayment(_input: {
    orgId: string;
    providerSubscriptionId: string | null;
  }): Promise<{ canceled: boolean; effectiveAt: string; isSimulated: boolean; message: string }> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async retrieveRecurringBillingStatus(
    _providerSubscriptionId: string | null
  ): Promise<GatewayRecurringStatusResult> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async handlePaymentFailure(_input: GatewayPaymentFailureInput): Promise<{
    retryRecommended: boolean;
    graceDays: number;
    failureCode: string;
    message: string;
  }> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }

  async handleSubscriptionRenewal(_input: GatewayRenewalInput): Promise<GatewayRenewalResult> {
    providerNotConfiguredError(this.displayName, this.envHint);
  }
}

export class StripeAdapterStub extends BaseExternalProviderStub {
  readonly providerId: SupportedProviderId = 'stripe_stub';
  protected readonly displayName = 'Stripe';
  protected readonly envHint = 'STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET';

  getCapabilities(): ProviderCapabilities {
    return {
      providerId: 'stripe_stub',
      displayName: 'Stripe (Global SaaS Adapter Stub)',
      regionFocus: 'Global (USD, EUR, GBP, 135+ currencies)',
      isConfigured: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
      isSimulated: false,
      supportsCheckoutSessions: true,
      supportsRecurringBilling: true,
      supportsWebhooks: true,
      supportsFullRefund: true,
      supportsPartialRefund: true,
      supportsSubscriptionProration: true,
      supportsIdempotencyKeys: true,
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'AED', 'SGD'],
      limitations: [
        'Requires server-side STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET when enabled.',
        'Credit card & Apple Pay collection must occur on Stripe Hosted Checkout or Stripe Elements.',
      ],
    };
  }
}

export class PayTabsAdapterStub extends BaseExternalProviderStub {
  readonly providerId: SupportedProviderId = 'paytabs_stub';
  protected readonly displayName = 'PayTabs';
  protected readonly envHint = 'PAYTABS_PROFILE_ID + PAYTABS_SERVER_KEY';

  getCapabilities(): ProviderCapabilities {
    return {
      providerId: 'paytabs_stub',
      displayName: 'PayTabs (MENA Gateway Adapter Stub)',
      regionFocus: 'MENA (UAE, Saudi Arabia, Egypt, Bahrain, Oman)',
      isConfigured: Boolean((process.env.PAYTABS_SERVER_KEY || '').trim()),
      isSimulated: false,
      supportsCheckoutSessions: true,
      supportsRecurringBilling: true,
      supportsWebhooks: true,
      supportsFullRefund: true,
      supportsPartialRefund: true,
      supportsSubscriptionProration: false,
      supportsIdempotencyKeys: false,
      supportedCurrencies: ['USD', 'AED', 'SAR', 'EGP', 'BHD'],
      limitations: [
        'Does not compute mid-cycle subscription proration natively; ExchangeMatch Billing Engine precomputes net checkout amounts.',
        'Recurring billing uses tokenization agreements rather than native plan-version schedules.',
      ],
    };
  }
}

export class HyperPayAdapterStub extends BaseExternalProviderStub {
  readonly providerId: SupportedProviderId = 'hyperpay_stub';
  protected readonly displayName = 'HyperPay';
  protected readonly envHint = 'HYPERPAY_ACCESS_TOKEN + HYPERPAY_ENTITY_ID';

  getCapabilities(): ProviderCapabilities {
    return {
      providerId: 'hyperpay_stub',
      displayName: 'HyperPay (GCC / MADA Adapter Stub)',
      regionFocus: 'Saudi Arabia & GCC (MADA, STC Pay, Visa, Mastercard)',
      isConfigured: Boolean((process.env.HYPERPAY_ACCESS_TOKEN || '').trim()),
      isSimulated: false,
      supportsCheckoutSessions: true,
      supportsRecurringBilling: true,
      supportsWebhooks: true,
      supportsFullRefund: true,
      supportsPartialRefund: false,
      supportsSubscriptionProration: false,
      supportsIdempotencyKeys: false,
      supportedCurrencies: ['SAR', 'AED', 'USD', 'BHD', 'KWD'],
      limitations: [
        'MADA and selected local debit rails support full refunds cleanly while partial refund availability varies by acquirer.',
        'Recurring tokens require explicit entity ID separation between initial 3DS checkout and server-initiated renewals.',
      ],
    };
  }
}

export class TapPaymentsAdapterStub extends BaseExternalProviderStub {
  readonly providerId: SupportedProviderId = 'tap_stub';
  protected readonly displayName = 'Tap Payments';
  protected readonly envHint = 'TAP_SECRET_KEY';

  getCapabilities(): ProviderCapabilities {
    return {
      providerId: 'tap_stub',
      displayName: 'Tap Payments (GCC Unified Checkout Stub)',
      regionFocus: 'GCC (KNET, Benefit, MADA, Apple Pay, Cards)',
      isConfigured: Boolean((process.env.TAP_SECRET_KEY || '').trim()),
      isSimulated: false,
      supportsCheckoutSessions: true,
      supportsRecurringBilling: true,
      supportsWebhooks: true,
      supportsFullRefund: true,
      supportsPartialRefund: true,
      supportsSubscriptionProration: false,
      supportsIdempotencyKeys: true,
      supportedCurrencies: ['USD', 'KWD', 'AED', 'SAR', 'BHD', 'QAR'],
      limitations: [
        'KNET and Benefit debit networks do not support automated unscheduled recurring charges; invoice reminders/pending flows apply.',
        'No built-in subscription proration engine; ExchangeMatch Billing Engine computes upgrade credits beforehand.',
      ],
    };
  }
}
