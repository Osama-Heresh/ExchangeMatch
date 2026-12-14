import { useEffect, useState } from 'react';
import { ArrowRight, Check, Info, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../engine/i18n/i18nContext';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../engine/subscriptionPlans';
import { saasApiClient } from '../services/apiClient';
import type {
  BillingInterval,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
} from '../types/billing';
import type { AppView } from '../types/exchange';

interface PricingPlansViewProps {
  onNavigate: (view: AppView) => void;
}

export function PricingPlansView({ onNavigate }: PricingPlansViewProps) {
  const { firebaseUser, activeOrgId, activeOrganization, activeOrgCapabilities } = useAuth();
  const { t, formatCurrency, isRTL } = useI18n();
  const [plans, setPlans] = useState<SubscriptionPlanDefinition[]>([...DEFAULT_SUBSCRIPTION_PLANS]);
  const [interval, setInterval] = useState<BillingInterval>('monthly');
  const [currentPlanId, setCurrentPlanId] = useState<SubscriptionPlanId | null>(null);
  const [providerNotice, setProviderNotice] = useState<string | null>(null);
  const [submittingPlan, setSubmittingPlan] = useState<SubscriptionPlanId | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    saasApiClient
      .getPublicPlans()
      .then((res) => {
        if (Array.isArray(res.plans) && res.plans.length > 0) {
          setPlans(res.plans);
        }
        if (res.paymentProviderMode?.message) {
          setProviderNotice(res.paymentProviderMode.message);
        }
      })
      .catch(() => {
        // Keep bundled catalog defaults cleanly if backend is offline
      });
  }, []);

  useEffect(() => {
    if (firebaseUser && activeOrgId) {
      saasApiClient
        .getOrganizationSubscription(activeOrgId)
        .then((res) => setCurrentPlanId(res.subscription.planId))
        .catch(() => setCurrentPlanId(null));
    } else {
      setCurrentPlanId(null);
    }
  }, [firebaseUser, activeOrgId]);

  const handleSelectPlan = async (plan: SubscriptionPlanDefinition, startTrial = false) => {
    if (!firebaseUser) {
      onNavigate({ page: 'auth', mode: 'register' });
      return;
    }
    if (!activeOrgId) {
      onNavigate({ page: 'workspace' });
      return;
    }
    if (!activeOrgCapabilities.canEditOrgSettings) {
      setFeedback({
        type: 'error',
        text: 'Only Organization Owners or Admins can modify the workspace subscription plan.',
      });
      return;
    }

    setSubmittingPlan(plan.planId);
    setFeedback(null);
    try {
      const res = await saasApiClient.changeOrganizationSubscription(activeOrgId, {
        action: startTrial ? 'start_trial' : 'change_plan',
        planId: plan.planId,
        billingInterval: interval,
        startTrial,
      });
      setCurrentPlanId(res.overview.subscription.planId);
      setFeedback({
        type: 'success',
        text: res.message,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update subscription.',
      });
    } finally {
      setSubmittingPlan(null);
    }
  };

  const activePlans = plans.filter((p) => p.isActive);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-16">
      {/* Institutional Hero */}
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold text-emerald-400">
              Organization SaaS Subscriptions · Multi-Tenant Entitlements
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
              Transparent Workspace Capacity &amp; Intelligence Plans
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Scale team collaboration, private diligence vaults, and AI-assisted research throughput per organization—while public exchange discovery and deterministic matching remain unbiased across every tier.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {/* Billing Cadence Segmented Control */}
            <div className="inline-flex items-center p-1 bg-navy-900 border border-navy-800 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInterval('monthly')}
                className={`px-4 py-2 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  interval === 'monthly'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t('billing.monthly')}
              </button>
              <button
                type="button"
                onClick={() => setInterval('annual')}
                className={`px-4 py-2 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  interval === 'annual'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t('billing.annual')} · {t('billing.save20')}
              </button>
            </div>

            {firebaseUser && activeOrganization && (
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span>
                  {t('nav.organization')}: <strong className="text-white"><bdi>{activeOrganization.organization.name}</bdi></strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'billing' })}
                  className="px-3.5 py-2 font-semibold text-white bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t('billing.title')}</span>
                  <ArrowRight className={`w-3.5 h-3.5 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {providerNotice && (
          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-navy-900">Billing Adapter Status:</strong> {providerNotice}
            </div>
          </div>
        )}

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
            {firebaseUser && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'billing' })}
                className="font-semibold underline cursor-pointer"
              >
                View Organization Subscription Dashboard
              </button>
            )}
          </div>
        )}

        {/* Plan Tier Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {activePlans.map((plan) => {
            const isCurrent = currentPlanId === plan.planId;
            const displayMonthlyPrice =
              interval === 'annual' ? Math.round(plan.annualPriceUsd / 12) : plan.monthlyPriceUsd;

            return (
              <section
                key={plan.planId}
                className={`bg-white rounded-xl border p-6 flex flex-col justify-between gap-6 ${
                  plan.highlighted
                    ? 'border-emerald-600 ring-1 ring-emerald-600/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-emerald-700">{plan.targetAudience}</p>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <h2 className="font-display text-xl font-bold text-navy-900">{plan.name}</h2>
                      {isCurrent && (
                        <span className="text-xs font-semibold text-emerald-700">{t('billing.currentPlan')}</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 border-t border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold text-navy-900 tabular-nums">
                        {formatCurrency(displayMonthlyPrice)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {t('billing.perMonth')} {interval === 'annual' && plan.annualPriceUsd > 0 ? `(${t('billing.annual')}: ${formatCurrency(plan.annualPriceUsd)})` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{plan.summary}</p>
                  </div>

                  {/* Concrete Quantitative Quotas */}
                  <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100 tabular-nums">
                    <li className="flex items-center justify-between gap-2">
                      <span>Team Seats</span>
                      <strong className="font-mono text-navy-900">{plan.quotas.maxSeats}</strong>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Active Cloud Projects</span>
                      <strong className="font-mono text-navy-900">
                        {plan.quotas.maxActiveProjects}
                      </strong>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Vault Storage</span>
                      <strong className="font-mono text-navy-900">
                        {plan.quotas.maxStorageMb >= 1000
                          ? `${plan.quotas.maxStorageMb / 1000} GB`
                          : `${plan.quotas.maxStorageMb} MB`}
                      </strong>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>AI Research Requests / mo</span>
                      <strong className="font-mono text-navy-900">
                        {plan.quotas.maxMonthlyAiRequests}
                      </strong>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Report Exports / mo</span>
                      <strong className="font-mono text-navy-900">
                        {plan.quotas.maxMonthlyExports}
                      </strong>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    disabled={isCurrent || submittingPlan === plan.planId}
                    onClick={() => void handleSelectPlan(plan, false)}
                    className={`w-full py-2.5 px-4 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : plan.highlighted
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-navy-900 hover:bg-navy-800 text-white'
                    }`}
                  >
                    {submittingPlan === plan.planId
                      ? 'Updating...'
                      : isCurrent
                        ? 'Active Plan'
                        : !firebaseUser
                          ? `Get Started with ${plan.name}`
                          : `Switch to ${plan.name}`}
                  </button>

                  {plan.planId !== 'free' && (
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'checkout', planId: plan.planId, interval })}
                      className="w-full py-2 px-3 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      Checkout {plan.name} Plan
                    </button>
                  )}

                  {plan.trialDays > 0 && !isCurrent && firebaseUser && (
                    <button
                      type="button"
                      disabled={submittingPlan === plan.planId}
                      onClick={() => void handleSelectPlan(plan, true)}
                      className="w-full py-2 px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      Start {plan.trialDays}-Day Free Trial
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        {/* Full Feature & Quota Comparison Matrix */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              Plan Capabilities &amp; Quota Matrix
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Server-enforced per-organization entitlements and usage ceilings.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Capability / Limit</th>
                  {activePlans.map((p) => (
                    <th key={p.planId} className="py-3 px-3 font-semibold text-navy-900">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    Public Exchange Explorer, Comparison (2–5) &amp; Match Engine
                  </td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3 text-emerald-700 font-semibold">
                      Included
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">Max Team Seats</td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3 font-mono">
                      {p.quotas.maxSeats}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">Active Cloud Projects</td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3 font-mono">
                      {p.quotas.maxActiveProjects}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    Private Document Vault &amp; Invitations
                  </td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3">
                      {p.features.privateDocumentVault ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{p.quotas.maxStorageMb} MB</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Not included</span>
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    AI Preparation Plans &amp; Strategy Reports
                  </td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3">
                      {p.features.aiPrepAndStrategyReports ? 'Included' : 'Starter+'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    Usage Analytics Dashboard
                  </td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3">
                      {p.features.usageAnalyticsDashboard ? 'Included' : 'Starter+'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    Priority Verification Review Requests
                  </td>
                  {activePlans.map((p) => (
                    <td key={p.planId} className="py-3 px-3">
                      {p.features.priorityVerificationQueue ? 'Included' : 'Business only'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Epistemic Integrity Guarantee */}
        <section className="bg-navy-950 text-white border border-navy-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-3xl">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold">
                Analytical Neutrality &amp; Verification Integrity Guarantee
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Paid subscriptions unlock workspace seats, project storage, and AI capacity only. Subscription tier never alters exchange suitability scores, deterministic cost/timeline outputs, venue rankings, or field verification provenance.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'methodology' })}
            className="px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Read Methodology
          </button>
        </section>
      </div>
    </div>
  );
}
