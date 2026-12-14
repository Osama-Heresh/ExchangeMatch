import type {
  BillingInterval,
  InvoiceLineItem,
  OrganizationSubscription,
  PlanChangeKind,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
  TaxConfiguration,
} from '../types/billing.ts';
import { PLAN_ORDER, getPlanDefinition } from './subscriptionPlans.ts';

export const DEFAULT_PLAN_VERSION = '2026.1';

export const DEFAULT_TAX_CONFIG: TaxConfiguration = {
  taxEnabled: false,
  taxName: 'VAT / Sales Tax',
  taxRatePercent: 0,
  taxBehavior: 'exclusive',
  additionalServiceFeeUsd: 0,
  defaultCurrency: 'USD',
  applicableCountries: [],
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getPlanPeriodPriceUsd(
  plan: SubscriptionPlanDefinition,
  interval: BillingInterval
): number {
  return interval === 'annual' ? roundCurrency(plan.annualPriceUsd) : roundCurrency(plan.monthlyPriceUsd);
}

export function computeBillingPeriodTimestamps(
  startMs: number,
  interval: BillingInterval
): { startIso: string; endIso: string; periodMs: number } {
  const days = interval === 'annual' ? 365 : 30;
  const periodMs = days * 24 * 60 * 60 * 1000;
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(startMs + periodMs).toISOString(),
    periodMs,
  };
}

export function classifyPlanChange(
  currentPlanId: SubscriptionPlanId,
  currentInterval: BillingInterval,
  targetPlanId: SubscriptionPlanId,
  targetInterval: BillingInterval
): PlanChangeKind {
  if (currentPlanId === 'free' && targetPlanId !== 'free') return 'initial';
  if (currentPlanId === targetPlanId && currentInterval === targetInterval) return 'renewal';
  if (currentPlanId === targetPlanId && currentInterval !== targetInterval) {
    return 'interval_switch';
  }
  const currentIdx = PLAN_ORDER.indexOf(currentPlanId);
  const targetIdx = PLAN_ORDER.indexOf(targetPlanId);
  if (targetIdx > currentIdx) return 'upgrade';
  if (targetIdx < currentIdx) return 'downgrade';
  return 'initial';
}

export interface BillingQuoteInput {
  currentSubscription: OrganizationSubscription | null;
  targetPlanId: SubscriptionPlanId;
  targetInterval: BillingInterval;
  plans: SubscriptionPlanDefinition[];
  taxConfig: TaxConfiguration;
  discountUsd?: number;
  nowMs?: number;
  applyProration?: boolean;
}

export interface BillingQuoteResult {
  changeType: PlanChangeKind;
  applyTiming: 'immediate' | 'at_period_end';
  planId: SubscriptionPlanId;
  planName: string;
  planVersion: string;
  billingInterval: BillingInterval;
  currency: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  baseAmountUsd: number;
  prorationCreditUsd: number;
  discountUsd: number;
  additionalChargeUsd: number;
  overageChargeUsd: 0; // Explicitly locked to zero: ExchangeMatch never auto-bills quota overages
  subtotalUsd: number;
  taxRatePercent: number;
  taxAmountUsd: number;
  totalUsd: number;
  lineItems: InvoiceLineItem[];
}

export function calculateSubscriptionBillingQuote(input: BillingQuoteInput): BillingQuoteResult {
  const nowMs = input.nowMs ?? Date.now();
  const targetPlan = getPlanDefinition(input.targetPlanId, input.plans);
  const planVersion = targetPlan.planVersion || DEFAULT_PLAN_VERSION;
  const currency = input.taxConfig.defaultCurrency || 'USD';

  const currentPlanId: SubscriptionPlanId = input.currentSubscription?.planId ?? 'free';
  const currentInterval: BillingInterval = input.currentSubscription?.billingInterval ?? 'monthly';
  const changeType = classifyPlanChange(
    currentPlanId,
    currentInterval,
    input.targetPlanId,
    input.targetInterval
  );

  // Downgrades from paid tiers schedule at period end by default so customers keep paid entitlements through end of cycle.
  const isPaidDowngrade =
    changeType === 'downgrade' &&
    currentPlanId !== 'free' &&
    input.currentSubscription?.status === 'active';
  const applyTiming: 'immediate' | 'at_period_end' = isPaidDowngrade
    ? 'at_period_end'
    : 'immediate';

  const period = computeBillingPeriodTimestamps(nowMs, input.targetInterval);
  const baseAmountUsd = getPlanPeriodPriceUsd(targetPlan, input.targetInterval);

  let prorationCreditUsd = 0;
  const shouldProrate =
    input.applyProration !== false &&
    (changeType === 'upgrade' || changeType === 'interval_switch') &&
    currentPlanId !== 'free' &&
    input.currentSubscription?.status === 'active';

  if (shouldProrate && input.currentSubscription) {
    const oldPlan = getPlanDefinition(currentPlanId, input.plans);
    const oldPrice = getPlanPeriodPriceUsd(oldPlan, currentInterval);
    const startMs = Date.parse(input.currentSubscription.currentPeriodStart);
    const endMs = Date.parse(input.currentSubscription.currentPeriodEnd);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs && endMs > nowMs) {
      const remainingRatio = Math.min(1, Math.max(0, (endMs - nowMs) / (endMs - startMs)));
      prorationCreditUsd = roundCurrency(oldPrice * remainingRatio);
      // Cap proration credit at new plan base amount so upgrades do not create negative invoices
      prorationCreditUsd = Math.min(prorationCreditUsd, baseAmountUsd);
    }
  }

  const discountUsd = roundCurrency(Math.max(0, input.discountUsd ?? 0));
  const additionalChargeUsd =
    baseAmountUsd > 0 ? roundCurrency(Math.max(0, input.taxConfig.additionalServiceFeeUsd || 0)) : 0;

  const netBeforeTax = roundCurrency(
    Math.max(0, baseAmountUsd - prorationCreditUsd - discountUsd + additionalChargeUsd)
  );

  const taxRatePercent =
    input.taxConfig.taxEnabled && input.taxConfig.taxRatePercent > 0
      ? roundCurrency(Math.min(40, input.taxConfig.taxRatePercent))
      : 0;

  let taxAmountUsd = 0;
  let subtotalUsd = netBeforeTax;
  let totalUsd = netBeforeTax;

  if (taxRatePercent > 0 && netBeforeTax > 0) {
    if (input.taxConfig.taxBehavior === 'inclusive') {
      subtotalUsd = roundCurrency(netBeforeTax / (1 + taxRatePercent / 100));
      taxAmountUsd = roundCurrency(netBeforeTax - subtotalUsd);
      totalUsd = netBeforeTax;
    } else {
      subtotalUsd = netBeforeTax;
      taxAmountUsd = roundCurrency((netBeforeTax * taxRatePercent) / 100);
      totalUsd = roundCurrency(netBeforeTax + taxAmountUsd);
    }
  }

  const lineItems: InvoiceLineItem[] = [
    {
      lineId: 'li_subscription',
      description: `${targetPlan.name} Plan (${input.targetInterval === 'annual' ? 'Annual' : 'Monthly'} subscription · v${planVersion})`,
      quantity: 1,
      unitAmountUsd: baseAmountUsd,
      amountUsd: baseAmountUsd,
      type: 'subscription',
    },
  ];

  if (prorationCreditUsd > 0) {
    lineItems.push({
      lineId: 'li_proration_credit',
      description: `Unused period proration credit (${currentPlanId} tier)`,
      quantity: 1,
      unitAmountUsd: -prorationCreditUsd,
      amountUsd: -prorationCreditUsd,
      type: 'proration_credit',
    });
  }

  if (discountUsd > 0) {
    lineItems.push({
      lineId: 'li_discount',
      description: 'Promotional / negotiated discount',
      quantity: 1,
      unitAmountUsd: -discountUsd,
      amountUsd: -discountUsd,
      type: 'discount',
    });
  }

  if (additionalChargeUsd > 0) {
    lineItems.push({
      lineId: 'li_additional',
      description: 'Configured platform / compliance setup fee',
      quantity: 1,
      unitAmountUsd: additionalChargeUsd,
      amountUsd: additionalChargeUsd,
      type: 'additional_charge',
    });
  }

  if (taxAmountUsd > 0) {
    lineItems.push({
      lineId: 'li_tax',
      description: `${input.taxConfig.taxName || 'Tax'} (${taxRatePercent}% ${input.taxConfig.taxBehavior})`,
      quantity: 1,
      unitAmountUsd: taxAmountUsd,
      amountUsd: taxAmountUsd,
      type: 'tax',
    });
  }

  return {
    changeType,
    applyTiming,
    planId: targetPlan.planId,
    planName: targetPlan.name,
    planVersion,
    billingInterval: input.targetInterval,
    currency,
    billingPeriodStart: period.startIso,
    billingPeriodEnd: period.endIso,
    baseAmountUsd,
    prorationCreditUsd,
    discountUsd,
    additionalChargeUsd,
    overageChargeUsd: 0,
    subtotalUsd,
    taxRatePercent,
    taxAmountUsd,
    totalUsd,
    lineItems,
  };
}
