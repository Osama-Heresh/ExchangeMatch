import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Lock,
  Receipt,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../engine/i18n/i18nContext';
import { saasApiClient } from '../services/apiClient';
import type {
  BillingInterval,
  InvoiceRecord,
  OrganizationBillingOverview,
  SubscriptionPlanId,
} from '../types/billing';
import type { AppView } from '../types/exchange';
import { InvoiceDetailModal } from './InvoiceDetailModal';

interface OrganizationBillingViewProps {
  onNavigate: (view: AppView) => void;
}

type BillingTab = 'overview' | 'invoices' | 'transactions' | 'profile';

function MeterBar({
  label,
  used,
  limit,
  unit = '',
}: {
  label: string;
  used: number;
  limit: number;
  unit?: string;
}) {
  const safeLimit = Math.max(limit, 1);
  const pct = Math.min(100, Math.round((used / safeLimit) * 100));
  const tone =
    pct >= 95 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-600' : 'bg-emerald-600';

  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-navy-900">{label}</span>
        <span className="font-mono text-slate-700 tabular-nums">
          {used} / {limit} {unit} ({pct}%)
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${tone} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function OrganizationBillingView({ onNavigate }: OrganizationBillingViewProps) {
  const { t, isRTL, formatDate, formatCurrency, formatNumber } = useI18n();
  const {
    authReady,
    firebaseUser,
    organizations,
    activeOrgId,
    activeOrganization,
    activeOrgRole,
    activeOrgCapabilities,
    setActiveOrgId,
  } = useAuth();

  const [tab, setTab] = useState<BillingTab>('overview');
  const [overview, setOverview] = useState<OrganizationBillingOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Invoice detail & refund state
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [refundTarget, setRefundTarget] = useState<InvoiceRecord | null>(null);
  const [refundAmountDraft, setRefundAmountDraft] = useState('');
  const [refundReasonDraft, setRefundReasonDraft] = useState('');
  const [refundPendingOnly, setRefundPendingOnly] = useState(false);

  // Org billing profile drafts
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileCountry, setProfileCountry] = useState('US');
  const [profileTaxId, setProfileTaxId] = useState('');

  const loadBilling = useCallback(async (orgId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await saasApiClient.getOrganizationSubscription(orgId);
      setOverview(data);
      if (data.billingProfile) {
        setProfileName(data.billingProfile.billingName || '');
        setProfileEmail(data.billingProfile.billingEmail || '');
        setProfileAddress(data.billingProfile.billingAddress || '');
        setProfileCountry(data.billingProfile.billingCountry || 'US');
        setProfileTaxId(data.billingProfile.taxRegistrationNumber || '');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load subscription and billing data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (firebaseUser && activeOrgId) {
      void loadBilling(activeOrgId);
    }
  }, [firebaseUser, activeOrgId, loadBilling]);

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-600">
        {t('billing.loadingStatus')}
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-14 px-4">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <Lock className="w-9 h-9 text-navy-900 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-navy-900">
            {t('billing.signInRequiredBilling')}
          </h1>
          <p className="text-sm text-slate-600">
            {t('billing.signInBillingDesc')}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg cursor-pointer"
            >
              {t('nav.signIn')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'pricing' })}
              className="px-5 py-2.5 text-sm font-semibold text-navy-900 bg-slate-100 rounded-lg cursor-pointer"
            >
              {t('billing.comparePublicPlans')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubscriptionAction = async (payload: {
    action: 'change_plan' | 'start_trial' | 'cancel' | 'resume';
    planId?: SubscriptionPlanId;
    billingInterval?: BillingInterval;
    startTrial?: boolean;
  }) => {
    if (!activeOrgId) return;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await saasApiClient.changeOrganizationSubscription(activeOrgId, payload);
      setOverview(res.overview);
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Subscription change failed.',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleSaveBillingProfile = async () => {
    if (!activeOrgId) return;
    setMutating(true);
    setFeedback(null);
    try {
      await saasApiClient.updateOrgBillingProfile(activeOrgId, {
        billingName: profileName.trim(),
        billingEmail: profileEmail.trim(),
        billingAddress: profileAddress.trim(),
        billingCountry: profileCountry.trim().toUpperCase(),
        taxRegistrationNumber: profileTaxId.trim(),
      });
      await loadBilling(activeOrgId);
      setFeedback({ type: 'success', text: 'Updated organization billing and tax profile.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update billing profile.',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleRequestRefund = async () => {
    if (!activeOrgId || !refundTarget) return;
    setMutating(true);
    setFeedback(null);
    try {
      const parsedAmount = Number(refundAmountDraft);
      const res = await saasApiClient.requestOrgRefund(activeOrgId, {
        invoiceId: refundTarget.invoiceId,
        amountUsd: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined,
        reason: refundReasonDraft.trim() || 'Organization billing refund request',
        simulatePendingOnly: refundPendingOnly,
      });
      setOverview(res.overview);
      setRefundTarget(null);
      setRefundAmountDraft('');
      setRefundReasonDraft('');
      setRefundPendingOnly(false);
      setFeedback({
        type: 'success',
        text: `${res.refund.environmentLabel}: ${res.refund.refundType} refund ${res.refund.status} ($${res.refund.amountUsd.toFixed(2)}) on ${res.invoice.invoiceNumber}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Refund processing failed.',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleSimulateScenario = async (
    scenario:
      | 'successful_renewal'
      | 'failed_recurring_payment'
      | 'retry_payment_succeed'
      | 'retry_payment_fail'
      | 'duplicate_webhook_test'
      | 'invalid_signature_webhook_test'
  ) => {
    if (!activeOrgId) return;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await saasApiClient.simulateBillingLifecycle(activeOrgId, scenario);
      setOverview(res.overview);
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Lifecycle simulation failed.',
      });
    } finally {
      setMutating(false);
    }
  };

  const storageMb = overview
    ? Number((overview.usage.storageUsedBytes / (1024 * 1024)).toFixed(2))
    : 0;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-16">
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              {t('billing.roleLabel', { role: activeOrgRole || 'Member' })}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              {t('billing.consoleTitle', {
                org: activeOrganization?.organization.name || 'Organization',
              })}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {organizations.length > 0 && (
              <select
                aria-label="Select organization"
                value={activeOrgId || ''}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-navy-900 border border-navy-700 rounded-lg text-white"
              >
                {organizations.map((o) => (
                  <option key={o.organization.orgId} value={o.organization.orgId}>
                    {o.organization.name} ({o.myRole})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'checkout',
                  planId:
                    overview?.subscription.planId === 'free'
                      ? 'professional'
                      : overview?.subscription.planId,
                  interval: overview?.subscription.billingInterval ?? 'monthly',
                })
              }
              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {t('billing.checkoutBtn')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'pricing' })}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {t('billing.comparePlansBtn')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'workspace' })}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {t('billing.backToWorkspaceBtn')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Segmented Tab Bar */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit text-xs font-semibold">
          {(
            [
              ['overview', t('billing.tabOverview')],
              ['invoices', t('billing.tabInvoices', { count: overview?.invoices?.length ?? 0 })],
              [
                'transactions',
                t('billing.tabTransactions', { count: overview?.transactions?.length ?? 0 }),
              ],
              ['profile', t('billing.tabProfile')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs font-medium ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            {activeOrgId && (
              <button
                type="button"
                onClick={() => void loadBilling(activeOrgId)}
                className="px-3 py-1.5 font-semibold bg-white border border-rose-300 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>{t('billing.retryBtn')}</span>
              </button>
            )}
          </div>
        )}

        {loading && !overview ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            {t('billing.loadingBillingDetails')}
          </div>
        ) : overview ? (
          <>
            {/* Simulated Provider Disclosure */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
              <CreditCard className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-navy-900">{t('billing.paymentGatewayModeLabel')}</strong>{' '}
                {overview.paymentProviderMode.message}
              </div>
            </div>

            {tab === 'overview' && (
              <>
                {/* Active Plan Summary + Lifecycle Controls */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{t('billing.currentPlan')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono uppercase">
                          {overview.subscription.billingInterval}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            overview.effectiveEntitlements.effectiveStatus === 'active'
                              ? 'text-emerald-700'
                              : overview.effectiveEntitlements.effectiveStatus === 'trialing'
                                ? 'text-navy-900'
                                : 'text-rose-700'
                          }`}
                        >
                          {t('billing.statusLabel', {
                            status: overview.effectiveEntitlements.effectiveStatus,
                          })}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-navy-900">
                        {t('billing.tierSuffix', {
                          name: overview.effectiveEntitlements.basePlan.name,
                        })}
                      </h2>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {t('billing.billingPeriodLabel')}{' '}
                        <bdi>{formatDate(overview.subscription.currentPeriodStart)}</bdi> –{' '}
                        <bdi>{formatDate(overview.subscription.currentPeriodEnd)}</bdi>
                        {overview.subscription.trialEndsAt && overview.effectiveEntitlements.trialActive
                          ? ` · ${t('billing.trialEndsOn', {
                              date: formatDate(overview.subscription.trialEndsAt),
                            })}`
                          : ''}
                        {overview.subscription.cancelAtPeriodEnd
                          ? ` · ${t('billing.scheduledCancel')}`
                          : ''}
                        {overview.subscription.pendingDowngradePlanId
                          ? ` · ${t('billing.scheduledDowngrade', {
                              plan: overview.subscription.pendingDowngradePlanId,
                            })}`
                          : ''}
                      </p>
                    </div>

                    {activeOrgCapabilities.canEditOrgSettings && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {overview.subscription.planId === 'free' &&
                          !overview.subscription.trialStartedAt && (
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() =>
                                void handleSubscriptionAction({
                                  action: 'start_trial',
                                  planId: 'professional',
                                  billingInterval: 'monthly',
                                  startTrial: true,
                                })
                              }
                              className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              {t('billing.startTrialBtn')}
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              page: 'checkout',
                              planId:
                                overview.subscription.planId === 'free'
                                  ? 'starter'
                                  : overview.subscription.planId,
                              interval: overview.subscription.billingInterval,
                            })
                          }
                          className="px-4 py-2 font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          {t('billing.upgradeCheckoutPlan')}
                        </button>

                        {overview.subscription.planId !== 'free' &&
                          activeOrgRole === 'Owner' &&
                          (!overview.subscription.cancelAtPeriodEnd ? (
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() => void handleSubscriptionAction({ action: 'cancel' })}
                              className="px-3.5 py-2 font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              {t('billing.cancelAtPeriodEndBtn')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() => void handleSubscriptionAction({ action: 'resume' })}
                              className="px-3.5 py-2 font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              {t('billing.resumeRenewalBtn')}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  {overview.subscription.status === 'past_due' && (
                    <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-950 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="font-semibold">
                            {t('billing.pastDueTitle', {
                              count: overview.subscription.paymentRetryCount ?? 1,
                            })}
                          </p>
                          <p className="text-rose-800">
                            {overview.subscription.lastPaymentError || 'Last renewal attempt failed.'}
                            {overview.subscription.gracePeriodEndsAt
                              ? ` ${formatDate(overview.subscription.gracePeriodEndsAt)}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      {activeOrgCapabilities.canEditOrgSettings && (
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => void handleSimulateScenario('retry_payment_succeed')}
                          className="px-3 py-1.5 font-semibold bg-navy-900 text-white rounded-lg cursor-pointer"
                        >
                          {t('billing.retryPaymentNowBtn')}
                        </button>
                      )}
                    </div>
                  )}

                  {overview.effectiveEntitlements.hasCustomOverrides && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>{t('billing.customOverridesNotice')}</span>
                    </div>
                  )}

                  {overview.effectiveEntitlements.trialExpiredFallback && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>{t('billing.trialExpiredNotice')}</span>
                    </div>
                  )}
                </section>

                {/* Usage Quotas & Consumption Meters */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                        <span>
                          {t('billing.meteringPeriodHeading', {
                            period: overview.usage.periodKey,
                          })}
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t('billing.meteringPeriodDesc')}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      <bdi>
                        {t('billing.aiTokensUsed', {
                          count: formatNumber(overview.usage.aiTokensUsed),
                        })}
                      </bdi>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <MeterBar
                      label={t('billing.meterSeats')}
                      used={overview.usage.seatsUsedCount}
                      limit={overview.effectiveEntitlements.quotas.maxSeats}
                    />
                    <MeterBar
                      label={t('billing.meterProjects')}
                      used={overview.usage.activeProjectsCount}
                      limit={overview.effectiveEntitlements.quotas.maxActiveProjects}
                    />
                    <MeterBar
                      label={t('billing.meterStorage')}
                      used={storageMb}
                      limit={overview.effectiveEntitlements.quotas.maxStorageMb}
                      unit="MB"
                    />
                    <MeterBar
                      label={t('billing.meterAi')}
                      used={overview.usage.aiRequestsUsed}
                      limit={overview.effectiveEntitlements.quotas.maxMonthlyAiRequests}
                    />
                    <MeterBar
                      label={t('billing.meterExports')}
                      used={overview.usage.exportsUsed}
                      limit={overview.effectiveEntitlements.quotas.maxMonthlyExports}
                    />
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-900">
                        {t('billing.maxDocsPerProject')}
                      </span>
                      <span className="font-mono font-bold text-navy-900 tabular-nums">
                        {t('billing.filesCount', {
                          count: overview.effectiveEntitlements.quotas.maxDocumentsPerProject,
                        })}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Feature Entitlements & Lifecycle Log */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900">
                      {t('billing.resolvedEntitlementsTitle')}
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs">
                      {(
                        [
                          ['cloudProjects', t('billing.entitlementCloudProjects')],
                          ['teamCollaboration', t('billing.entitlementTeamCollab')],
                          ['privateDocumentVault', t('billing.entitlementDocVault')],
                          ['aiAssistantAndMatch', t('billing.entitlementAiAssistant')],
                          ['aiPrepAndStrategyReports', t('billing.entitlementAiReports')],
                          ['csvJsonExport', t('billing.entitlementCsvExport')],
                          ['usageAnalyticsDashboard', t('billing.entitlementAnalytics')],
                          ['priorityVerificationQueue', t('billing.entitlementPriorityVerification')],
                        ] as const
                      ).map(([key, label]) => {
                        const enabled = overview.effectiveEntitlements.features[key];
                        return (
                          <div key={key} className="py-2.5 flex items-center justify-between gap-2">
                            <span className="text-slate-700 font-medium">{label}</span>
                            {enabled ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('billing.enabledLabel')}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
                                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('billing.lockedLabel')}</span>
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-navy-900" aria-hidden="true" />
                      <span>
                        {t('billing.eventLogTitle', { count: overview.events.length })}
                      </span>
                    </h2>
                    {overview.events.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t('billing.noEventsYet')}
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                        {overview.events.map((evt) => (
                          <div
                            key={evt.eventId}
                            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <bdi className="font-bold text-navy-900">{evt.type}</bdi>
                              <bdi className="font-mono text-[11px] text-slate-500 tabular-nums">
                                {formatDate(evt.createdAt)}
                              </bdi>
                            </div>
                            <p className="text-slate-600 mt-0.5">{evt.note}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </>
            )}

            {tab === 'invoices' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                      <span>{t('billing.invoicesTitle')}</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t('billing.invoicesSubtitle')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'checkout', planId: 'professional' })}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                  >
                    {t('billing.newCheckoutOrderBtn')}
                  </button>
                </div>

                {(!overview.invoices || overview.invoices.length === 0) ? (
                  <div className="p-8 text-center border border-slate-200 rounded-lg bg-slate-50 text-xs text-slate-600 space-y-3">
                    <p>{t('billing.noInvoicesYet')}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'checkout', planId: 'starter' })}
                      className="px-4 py-2 font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
                    >
                      {t('billing.startSimulatedCheckoutBtn')}
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs border-collapse tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pe-4">{t('billing.invoiceNumber')}</th>
                          <th className="py-2.5 pe-4">{t('billing.colPlanPeriod')}</th>
                          <th className="py-2.5 pe-4">{t('billing.colStatus')}</th>
                          <th className="py-2.5 pe-4 text-end">{t('billing.colTotal')}</th>
                          <th className="py-2.5 pe-4 text-end">{t('billing.colRefunded')}</th>
                          <th className="py-2.5 text-end">{t('billing.colActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.invoices.map((inv) => {
                          const canRefund =
                            activeOrgRole === 'Owner' &&
                            (inv.status === 'paid' || inv.status === 'partially_refunded') &&
                            inv.totalUsd - inv.refundedAmountUsd > 0;
                          return (
                            <tr key={inv.invoiceId} className="hover:bg-slate-50">
                              <td className="py-3 pe-4">
                                <p className="font-mono font-bold text-navy-900">
                                  <bdi>{inv.invoiceNumber}</bdi>
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  <bdi>{inv.environmentLabel}</bdi> ·{' '}
                                  <bdi>{formatDate(inv.issueDate)}</bdi>
                                </p>
                              </td>
                              <td className="py-3 pe-4">
                                <p className="font-semibold text-navy-900">
                                  <bdi>{inv.planName} ({inv.billingInterval})</bdi>
                                </p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  <bdi>{formatDate(inv.billingPeriodStart)}</bdi> –{' '}
                                  <bdi>{formatDate(inv.billingPeriodEnd)}</bdi>
                                </p>
                              </td>
                              <td className="py-3 pe-4">
                                <span
                                  className={`font-semibold uppercase ${
                                    inv.status === 'paid'
                                      ? 'text-emerald-700'
                                      : inv.status === 'overdue'
                                        ? 'text-rose-700'
                                        : 'text-slate-700'
                                  }`}
                                >
                                  {inv.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="py-3 pe-4 text-end font-mono font-bold text-navy-900">
                                <bdi>{formatCurrency(inv.totalUsd)} {inv.currency}</bdi>
                              </td>
                              <td className="py-3 pe-4 text-end font-mono text-rose-700">
                                <bdi>
                                  {inv.refundedAmountUsd > 0
                                    ? `-${formatCurrency(inv.refundedAmountUsd)}`
                                    : '—'}
                                </bdi>
                              </td>
                              <td className="py-3 text-end space-x-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvoice(inv)}
                                  className="px-2.5 py-1 font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <FileText className="w-3 h-3" aria-hidden="true" />
                                  <span>{t('billing.viewBtn')}</span>
                                </button>
                                {canRefund && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRefundTarget(inv);
                                      setRefundAmountDraft(
                                        (inv.totalUsd - inv.refundedAmountUsd).toFixed(2)
                                      );
                                      setRefundReasonDraft('Customer requested refund');
                                    }}
                                    className="px-2.5 py-1 font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded cursor-pointer"
                                  >
                                    {t('billing.refundBtn')}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {refundTarget && (
                  <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/60 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-navy-900">
                        Issue Simulated Refund for {refundTarget.invoiceNumber}
                      </strong>
                      <button
                        type="button"
                        onClick={() => setRefundTarget(null)}
                        className="text-slate-600 underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={refundTarget.totalUsd - refundTarget.refundedAmountUsd}
                        value={refundAmountDraft}
                        onChange={(e) => setRefundAmountDraft(e.target.value)}
                        placeholder="Refund USD (partial or full)"
                        className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                      />
                      <input
                        type="text"
                        value={refundReasonDraft}
                        onChange={(e) => setRefundReasonDraft(e.target.value)}
                        placeholder="Refund reason..."
                        className="px-3 py-2 border border-slate-300 rounded-lg bg-white sm:col-span-2"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={refundPendingOnly}
                          onChange={(e) => setRefundPendingOnly(e.target.checked)}
                        />
                        <span>Simulate &ldquo;Refund Requested&rdquo; pending settlement state</span>
                      </label>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleRequestRefund()}
                        className="px-4 py-2 font-semibold text-white bg-rose-700 hover:bg-rose-600 rounded-lg cursor-pointer"
                      >
                        Confirm Simulated Refund
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {tab === 'transactions' && (
              <div className="space-y-6">
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {t('billing.paymentTransactionsTitle', {
                      count: overview.transactions?.length ?? 0,
                    })}
                  </h2>
                  {(!overview.transactions || overview.transactions.length === 0) ? (
                    <p className="text-xs text-slate-500">{t('billing.noTransactionsYet')}</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs border-collapse tabular-nums">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pe-4">{t('billing.colProviderRef')}</th>
                            <th className="py-2 pe-4">{t('billing.colProvider')}</th>
                            <th className="py-2 pe-4">{t('billing.colStatus')}</th>
                            <th className="py-2 pe-4 text-end">{t('billing.colAmount')}</th>
                            <th className="py-2 text-end">{t('billing.colTimestamp')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {overview.transactions.map((tx) => (
                            <tr key={tx.transactionId}>
                              <td className="py-2.5 pe-4">
                                <p className="font-mono font-semibold text-navy-900">
                                  <bdi>{tx.providerTransactionRef}</bdi>
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  <bdi>{tx.environmentLabel}</bdi>
                                  {tx.failureReason ? ` · ${tx.failureReason}` : ''}
                                </p>
                              </td>
                              <td className="py-2.5 pe-4 font-mono">
                                <bdi>{tx.providerId}</bdi>
                              </td>
                              <td className="py-2.5 pe-4 uppercase font-semibold">{tx.status}</td>
                              <td className="py-2.5 pe-4 text-end font-mono font-bold text-navy-900">
                                <bdi>{formatCurrency(tx.amountUsd)} {tx.currency}</bdi>
                              </td>
                              <td className="py-2.5 text-end font-mono text-slate-500">
                                <bdi>{formatDate(tx.createdAt)}</bdi>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {t('billing.refundLedgerTitle', { count: overview.refunds?.length ?? 0 })}
                  </h2>
                  {(!overview.refunds || overview.refunds.length === 0) ? (
                    <p className="text-xs text-slate-500">{t('billing.noRefundsYet')}</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs border-collapse tabular-nums">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pe-4">{t('billing.colRefundRef')}</th>
                            <th className="py-2 pe-4">{t('billing.colTypeStatus')}</th>
                            <th className="py-2 pe-4">{t('billing.colReason')}</th>
                            <th className="py-2 text-end">{t('billing.colAmount')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {overview.refunds.map((rf) => (
                            <tr key={rf.refundId}>
                              <td className="py-2.5 pe-4 font-mono font-semibold text-navy-900">
                                <bdi>{rf.providerRefundRef}</bdi>
                              </td>
                              <td className="py-2.5 pe-4 capitalize">
                                {rf.refundType} · <strong>{rf.status}</strong> (<bdi>{rf.environmentLabel}</bdi>)
                              </td>
                              <td className="py-2.5 pe-4 text-slate-600">{rf.reason}</td>
                              <td className="py-2.5 text-end font-mono font-bold text-rose-700">
                                <bdi>-{formatCurrency(rf.amountUsd)}</bdi>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    {t('billing.billingProfile')}
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-navy-900 mb-1">
                        {t('billing.billingName')}
                      </label>
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-navy-900 mb-1">
                        {t('billing.billingEmail')}
                      </label>
                      <input
                        type="email"
                        dir="ltr"
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-navy-900 mb-1">
                        {t('billing.billingAddress')}
                      </label>
                      <input
                        type="text"
                        value={profileAddress}
                        onChange={(e) => setProfileAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-navy-900 mb-1">
                          {t('billing.countryCode')}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={profileCountry}
                          onChange={(e) => setProfileCountry(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-navy-900 mb-1">
                          {t('billing.taxId')}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={profileTaxId}
                          onChange={(e) => setProfileTaxId(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                        />
                      </div>
                    </div>
                  </div>
                  {activeOrgCapabilities.canEditOrgSettings && (
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => void handleSaveBillingProfile()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                    >
                      {t('billing.saveBillingProfileBtn')}
                    </button>
                  )}
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    {t('billing.sandboxTitle')}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {t('billing.sandboxDesc')}
                  </p>
                  {activeOrgCapabilities.canEditOrgSettings ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleSimulateScenario('successful_renewal')}
                        className="px-3 py-2 font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-start cursor-pointer"
                      >
                        {t('billing.simSuccessRenewal')}
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleSimulateScenario('failed_recurring_payment')}
                        className="px-3 py-2 font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg text-start cursor-pointer"
                      >
                        {t('billing.simFailedRenewal')}
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleSimulateScenario('retry_payment_succeed')}
                        className="px-3 py-2 font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg text-start cursor-pointer"
                      >
                        {t('billing.simRetrySuccess')}
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleSimulateScenario('duplicate_webhook_test')}
                        className="px-3 py-2 font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg text-start cursor-pointer"
                      >
                        {t('billing.simDupWebhook')}
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleSimulateScenario('invalid_signature_webhook_test')}
                        className="px-3 py-2 font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-start sm:col-span-2 cursor-pointer"
                      >
                        {t('billing.simInvalidWebhook')}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {t('billing.sandboxDesc')}
                    </p>
                  )}
                </section>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'pricing' })}
                className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{t('billing.compareAllTiersBtn')}</span>
                {isRTL ? (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        ) : null}
      </div>

      {selectedInvoice && (
        <InvoiceDetailModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  );
}
