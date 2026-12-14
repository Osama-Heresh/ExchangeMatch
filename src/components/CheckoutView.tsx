import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { BillingQuoteResult } from '../engine/billingCalculator';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../engine/subscriptionPlans';
import { saasApiClient } from '../services/apiClient';
import type {
  BillingInterval,
  CheckoutSession,
  InvoiceRecord,
  OrganizationBillingProfile,
  PaymentTransaction,
  ProviderCapabilities,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
  SupportedProviderId,
} from '../types/billing';
import type { AppView } from '../types/exchange';
import { InvoiceDetailModal } from './InvoiceDetailModal';

interface CheckoutViewProps {
  initialPlanId?: string;
  initialInterval?: BillingInterval;
  initialSessionId?: string;
  onNavigate: (view: AppView) => void;
}

const ORDER_STATUS_META: Record<
  CheckoutSession['status'],
  { label: string; tone: string }
> = {
  order_created: { label: 'Order Created · Ready for Gateway', tone: 'text-navy-900' },
  payment_pending: { label: 'Payment Pending · Awaiting Settlement', tone: 'text-amber-700' },
  payment_confirmed: { label: 'Payment Confirmed · Activated', tone: 'text-emerald-700' },
  payment_failed: { label: 'Payment Failed · Retry Required', tone: 'text-rose-700' },
  payment_canceled: { label: 'Payment Canceled', tone: 'text-slate-600' },
  expired: { label: 'Checkout Session Expired', tone: 'text-rose-700' },
};

export function CheckoutView({
  initialPlanId,
  initialInterval,
  initialSessionId,
  onNavigate,
}: CheckoutViewProps) {
  const {
    authReady,
    firebaseUser,
    activeOrgId,
    activeOrganization,
    activeOrgCapabilities,
  } = useAuth();

  const resolvedPlan: SubscriptionPlanId =
    initialPlanId === 'starter' ||
    initialPlanId === 'professional' ||
    initialPlanId === 'business'
      ? initialPlanId
      : 'professional';

  const [plans, setPlans] = useState<SubscriptionPlanDefinition[]>(
    DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.planId !== 'free')
  );
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>(resolvedPlan);
  const [interval, setInterval] = useState<BillingInterval>(initialInterval ?? 'monthly');
  const [providerId, setProviderId] = useState<SupportedProviderId>('mock');
  const [providers, setProviders] = useState<ProviderCapabilities[]>([]);

  const [quote, setQuote] = useState<BillingQuoteResult | null>(null);
  const [billingName, setBillingName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [billingCountry, setBillingCountry] = useState('US');
  const [taxId, setTaxId] = useState('');

  const [activeSession, setActiveSession] = useState<CheckoutSession | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [activeTx, setActiveTx] = useState<PaymentTransaction | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const [loadingQuote, setLoadingQuote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    saasApiClient
      .getPublicPlans()
      .then((res) => {
        const paid = res.plans.filter((p) => p.planId !== 'free' && p.isActive);
        if (paid.length > 0) setPlans(paid);
      })
      .catch(() => {});
  }, []);

  const refreshQuote = useCallback(
    async (orgId: string, planId: SubscriptionPlanId, billingInterval: BillingInterval) => {
      setLoadingQuote(true);
      try {
        const res = await saasApiClient.previewCheckoutQuote(orgId, {
          planId,
          billingInterval,
        });
        setQuote(res.quote);
        setProviders(res.providers);
        setBillingName((prev) => prev || res.billingProfile.billingName);
        setBillingEmail((prev) => prev || res.billingProfile.billingEmail || firebaseUser?.email || '');
        setBillingAddress((prev) => prev || res.billingProfile.billingAddress);
        setBillingCountry((prev) => prev || res.billingProfile.billingCountry || 'US');
        setTaxId((prev) => prev || res.billingProfile.taxRegistrationNumber);
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to calculate checkout quote.',
        });
      } finally {
        setLoadingQuote(false);
      }
    },
    [firebaseUser?.email]
  );

  useEffect(() => {
    if (firebaseUser && activeOrgId) {
      void refreshQuote(activeOrgId, selectedPlanId, interval);
    }
  }, [firebaseUser, activeOrgId, selectedPlanId, interval, refreshQuote]);

  useEffect(() => {
    if (firebaseUser && activeOrgId && initialSessionId) {
      saasApiClient
        .getCheckoutSession(activeOrgId, initialSessionId)
        .then((res) => {
          setActiveSession(res.session);
          setActiveInvoice(res.invoice);
        })
        .catch(() => {});
    }
  }, [firebaseUser, activeOrgId, initialSessionId]);

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-600">
        Initializing checkout workspace...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-14 px-4">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <Lock className="w-9 h-9 text-navy-900 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-navy-900">
            Sign In Required for Subscription Checkout
          </h1>
          <p className="text-sm text-slate-600">
            Subscriptions and invoices belong to an authenticated organization workspace.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  const selectedPlanDef =
    plans.find((p) => p.planId === selectedPlanId) ?? plans[0] ?? DEFAULT_SUBSCRIPTION_PLANS[1];

  const handleCreateCheckout = async () => {
    if (!activeOrgId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const billingProfile: Partial<OrganizationBillingProfile> = {
        billingName: billingName.trim() || activeOrganization?.organization.name || 'Organization',
        billingEmail: billingEmail.trim() || firebaseUser.email || '',
        billingAddress: billingAddress.trim(),
        billingCountry: billingCountry.trim().toUpperCase() || 'US',
        taxRegistrationNumber: taxId.trim(),
      };
      const res = await saasApiClient.createCheckoutSession(activeOrgId, {
        planId: selectedPlanId,
        billingInterval: interval,
        providerId,
        billingProfile,
      });
      setActiveSession(res.session);
      setActiveInvoice(res.invoice);
      setActiveTx(null);
      setFeedback({
        type: 'success',
        text: `Order created (${res.session.sessionId}) with invoice ${res.invoice.invoiceNumber}. Complete the simulated gateway step below.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to create checkout order.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatedOutcome = async (
    outcome:
      | 'successful_payment'
      | 'declined_payment'
      | 'pending_payment'
      | 'expired_checkout'
      | 'canceled_order'
  ) => {
    if (!activeOrgId || !activeSession) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await saasApiClient.simulateCheckoutOutcome(
        activeOrgId,
        activeSession.sessionId,
        outcome
      );
      setActiveSession(res.session);
      setActiveInvoice(res.invoice);
      setActiveTx(res.transaction);
      setFeedback({
        type: outcome === 'successful_payment' ? 'success' : 'error',
        text: res.message,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Simulated gateway action failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProviderCaps = providers.find((p) => p.providerId === providerId);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-16">
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              TEST / SIMULATED CHECKOUT · Provider-Independent Billing
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              Subscription Order &amp; Checkout
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Review plan allowances, tax calculation, and billing profile for{' '}
              <strong>{activeOrganization?.organization.name || activeOrgId}</strong>. Zero card numbers or CVV values are collected here.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'pricing' })}
              className="px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Plans</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'billing' })}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg whitespace-nowrap cursor-pointer"
            >
              Billing &amp; Invoices
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Simulated Checkout Disclosure (TEST / SIMULATED):</strong> MockPaymentProvider executes development-only simulated transactions and test invoices. No real bank cards are charged and no card credentials are ever collected or stored by ExchangeMatch.
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-4 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-3 ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span>{feedback.text}</span>
            {activeInvoice && (
              <button
                type="button"
                onClick={() => setShowInvoiceModal(true)}
                className="px-3 py-1.5 font-semibold bg-navy-900 text-white rounded-lg cursor-pointer"
              >
                View Invoice ({activeInvoice.invoiceNumber})
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Plan, Billing Profile & Provider Selection */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1 & 2: Plan & Billing Cadence */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-navy-900">
                  1. Plan &amp; Billing Cadence
                </h2>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    disabled={Boolean(activeSession)}
                    onClick={() => setInterval('monthly')}
                    className={`px-3 py-1.5 rounded-md cursor-pointer ${
                      interval === 'monthly' ? 'bg-navy-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(activeSession)}
                    onClick={() => setInterval('annual')}
                    className={`px-3 py-1.5 rounded-md cursor-pointer ${
                      interval === 'annual' ? 'bg-navy-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Annual (Save 20%)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {plans.map((p) => {
                  const selected = selectedPlanId === p.planId;
                  const price = interval === 'annual' ? p.annualPriceUsd : p.monthlyPriceUsd;
                  return (
                    <button
                      key={p.planId}
                      type="button"
                      disabled={Boolean(activeSession)}
                      onClick={() => setSelectedPlanId(p.planId)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="font-display text-sm font-bold text-navy-900">{p.name}</p>
                      <p className="font-mono text-lg font-bold text-navy-900 mt-1 tabular-nums">
                        ${price}
                        <span className="text-[11px] font-normal text-slate-500">
                          /{interval === 'annual' ? 'yr' : 'mo'}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {p.quotas.maxSeats} seats · {p.quotas.maxActiveProjects} projects ·{' '}
                        {p.quotas.maxMonthlyAiRequests} AI/mo
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
                <span>Vault Storage: {selectedPlanDef.quotas.maxStorageMb} MB</span>
                <span>Monthly Exports: {selectedPlanDef.quotas.maxMonthlyExports}</span>
                <span>Docs / Project: {selectedPlanDef.quotas.maxDocumentsPerProject}</span>
                <span>Automatic Overages: $0.00 (Hard Quota Ceilings)</span>
              </div>
            </section>

            {/* Step 2: Organization Billing Details */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-navy-900">
                2. Organization Billing &amp; Tax Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Billing Organization Name
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(activeSession)}
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    placeholder="Acme Protocol Ltd."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Billing Email</label>
                  <input
                    type="email"
                    disabled={Boolean(activeSession)}
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="finance@acmeprotocol.org"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-navy-900 mb-1">
                    Billing Street / Jurisdiction Address
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(activeSession)}
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="100 Financial Plaza, Suite 400"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Country Code</label>
                  <input
                    type="text"
                    disabled={Boolean(activeSession)}
                    value={billingCountry}
                    onChange={(e) => setBillingCountry(e.target.value)}
                    placeholder="US / AE / GB"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Tax / VAT Registration Number (Optional)
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(activeSession)}
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="Optional VAT / TRN / EIN"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
            </section>

            {/* Step 3: Provider Gateway Selection */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>3. Payment Gateway Adapter</span>
              </h2>
              <div className="space-y-2.5 text-xs">
                {providers.map((prov) => {
                  const selected = providerId === prov.providerId;
                  return (
                    <label
                      key={prov.providerId}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentProvider"
                        disabled={Boolean(activeSession)}
                        checked={selected}
                        onChange={() => setProviderId(prov.providerId)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-navy-900">{prov.displayName}</strong>
                          <span className="font-mono text-[11px] text-slate-600">
                            {prov.isConfigured ? 'Active Sandbox' : 'Credentials Not Configured'}
                          </span>
                        </div>
                        <p className="text-slate-600">
                          {prov.regionFocus} · Partial Refunds:{' '}
                          {prov.supportsPartialRefund ? 'Yes' : 'No'} · Native Proration:{' '}
                          {prov.supportsSubscriptionProration ? 'Yes' : 'Billing Engine'}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
              {selectedProviderCaps && !selectedProviderCaps.isConfigured && (
                <p className="text-xs text-rose-700 font-medium">
                  Note: {selectedProviderCaps.displayName} requires server credentials before live checkout. Select MockPaymentProvider for development verification.
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Order Summary & Simulated Hosted Checkout */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Order Summary
                </h2>
                <span className="font-mono text-xs text-slate-500">
                  {quote?.currency || 'USD'}
                </span>
              </div>

              {loadingQuote && !quote ? (
                <p className="text-xs text-slate-500">Computing deterministic quote...</p>
              ) : quote ? (
                <div className="space-y-3 text-xs tabular-nums">
                  <div className="space-y-1.5 divide-y divide-slate-100">
                    {quote.lineItems.map((li) => (
                      <div key={li.lineId} className="py-2 flex items-start justify-between gap-3">
                        <span className="text-slate-700">{li.description}</span>
                        <span className="font-mono font-semibold text-navy-900 shrink-0">
                          {li.amountUsd < 0
                            ? `-$${Math.abs(li.amountUsd).toFixed(2)}`
                            : `$${li.amountUsd.toFixed(2)}`}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Change Classification</span>
                      <span className="font-semibold capitalize text-navy-900">
                        {quote.changeType.replace('_', ' ')} ({quote.applyTiming.replace('_', ' ')})
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Billing Period</span>
                      <span className="font-mono">
                        {new Date(quote.billingPeriodStart).toLocaleDateString()} –{' '}
                        {new Date(quote.billingPeriodEnd).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-navy-900 pt-2 border-t border-slate-200">
                      <span>Total Due Today</span>
                      <span className="font-mono">${quote.totalUsd.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : null}

              {!activeSession ? (
                <button
                  type="button"
                  disabled={submitting || !activeOrgCapabilities.canEditOrgSettings}
                  onClick={() => void handleCreateCheckout()}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg cursor-pointer"
                >
                  {submitting
                    ? 'Creating Order...'
                    : !activeOrgCapabilities.canEditOrgSettings
                      ? 'Owner or Admin Role Required'
                      : 'Confirm Order & Enter Checkout'}
                </button>
              ) : (
                <div className="pt-3 border-t border-slate-200 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-navy-900">
                      Simulated Hosted Gateway ({activeSession.environmentLabel})
                    </p>
                    <p className={`text-xs font-semibold ${ORDER_STATUS_META[activeSession.status].tone}`}>
                      Order State: {ORDER_STATUS_META[activeSession.status].label}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Session: {activeSession.sessionId}
                    </p>
                    {activeTx && (
                      <p className="font-mono text-[11px] text-slate-600">
                        Tx Ref: {activeTx.providerTransactionRef} ({activeTx.status})
                      </p>
                    )}
                  </div>

                  {(activeSession.status === 'order_created' ||
                    activeSession.status === 'payment_pending' ||
                    activeSession.status === 'payment_failed') && (
                    <div className="space-y-2 text-xs">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSimulatedOutcome('successful_payment')}
                        className="w-full py-2.5 px-4 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Simulate Successful Payment (TEST)</span>
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSimulatedOutcome('declined_payment')}
                          className="py-2 px-3 font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Simulate Decline</span>
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSimulatedOutcome('pending_payment')}
                          className="py-2 px-3 font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Keep Pending</span>
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSimulatedOutcome('expired_checkout')}
                          className="py-2 px-3 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Expire Session
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSimulatedOutcome('canceled_order')}
                          className="py-2 px-3 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {activeInvoice && (
                      <button
                        type="button"
                        onClick={() => setShowInvoiceModal(true)}
                        className="flex-1 py-2 px-3 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect Invoice</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSession(null);
                        setActiveInvoice(null);
                        setActiveTx(null);
                      }}
                      className="flex-1 py-2 px-3 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      Start New Order
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  ExchangeMatch never stores PAN or CVV fields. Production integrations delegate payment capture strictly to the selected provider&apos;s hosted or tokenized interface.
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>

      {showInvoiceModal && activeInvoice && (
        <InvoiceDetailModal invoice={activeInvoice} onClose={() => setShowInvoiceModal(false)} />
      )}
    </div>
  );
}
