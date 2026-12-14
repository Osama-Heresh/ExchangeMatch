import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Receipt, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { saasApiClient } from '../services/apiClient';
import type {
  PlatformFinancialAdminOverview,
  PlatformSubscriptionAdminOverview,
  SubscriptionPlanId,
  SubscriptionStatus,
} from '../types/billing';

export function PlatformBillingAdminTab({
  onNotify,
}: {
  onNotify: (banner: { type: 'success' | 'error'; text: string }) => void;
}) {
  const { platformCapabilities } = useAuth();
  const [subTab, setSubTab] = useState<'plans' | 'financial'>('plans');
  const [overview, setOverview] = useState<PlatformSubscriptionAdminOverview | null>(null);
  const [financialOverview, setFinancialOverview] =
    useState<PlatformFinancialAdminOverview | null>(null);
  const [loading, setLoading] = useState(false);

  // Plan editor state
  const [editingPlanId, setEditingPlanId] = useState<SubscriptionPlanId>('starter');
  const [monthlyPriceDraft, setMonthlyPriceDraft] = useState(49);
  const [annualPriceDraft, setAnnualPriceDraft] = useState(468);
  const [maxSeatsDraft, setMaxSeatsDraft] = useState(3);
  const [maxProjectsDraft, setMaxProjectsDraft] = useState(3);
  const [maxAiDraft, setMaxAiDraft] = useState(75);
  const [maxStorageDraft, setMaxStorageDraft] = useState(50);

  // Org override form state
  const [overrideOrgId, setOverrideOrgId] = useState('');
  const [overridePlanId, setOverridePlanId] = useState<SubscriptionPlanId>('professional');
  const [overrideStatus, setOverrideStatus] = useState<SubscriptionStatus>('active');
  const [overrideResetUsage, setOverrideResetUsage] = useState(false);
  const [overrideNote, setOverrideNote] = useState('');

  // Tax configuration drafts (Platform Owner)
  const [taxEnabledDraft, setTaxEnabledDraft] = useState(false);
  const [taxNameDraft, setTaxNameDraft] = useState('VAT / Sales Tax');
  const [taxRateDraft, setTaxRateDraft] = useState(0);
  const [taxBehaviorDraft, setTaxBehaviorDraft] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [additionalFeeDraft, setAdditionalFeeDraft] = useState(0);

  const loadSubscriptions = useCallback(async () => {
    if (!platformCapabilities.canViewPlatformConsole) return;
    setLoading(true);
    try {
      const [res, finRes] = await Promise.all([
        saasApiClient.getPlatformSubscriptionsOverview(),
        saasApiClient.getPlatformFinancialOverview().catch(() => null),
      ]);
      setOverview(res);
      if (finRes) {
        setFinancialOverview(finRes);
        setTaxEnabledDraft(finRes.taxConfig.taxEnabled);
        setTaxNameDraft(finRes.taxConfig.taxName);
        setTaxRateDraft(finRes.taxConfig.taxRatePercent);
        setTaxBehaviorDraft(finRes.taxConfig.taxBehavior);
        setAdditionalFeeDraft(finRes.taxConfig.additionalServiceFeeUsd);
      }
      const selected = res.plans.find((p) => p.planId === editingPlanId) ?? res.plans[0];
      if (selected) {
        setMonthlyPriceDraft(selected.monthlyPriceUsd);
        setAnnualPriceDraft(selected.annualPriceUsd);
        setMaxSeatsDraft(selected.quotas.maxSeats);
        setMaxProjectsDraft(selected.quotas.maxActiveProjects);
        setMaxAiDraft(selected.quotas.maxMonthlyAiRequests);
        setMaxStorageDraft(selected.quotas.maxStorageMb);
      }
      if (!overrideOrgId && res.organizations.length > 0) {
        setOverrideOrgId(res.organizations[0].orgId);
      }
    } catch (err) {
      onNotify({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load platform subscriptions.',
      });
    } finally {
      setLoading(false);
    }
  }, [platformCapabilities.canViewPlatformConsole, editingPlanId, overrideOrgId, onNotify]);

  useEffect(() => {
    void loadSubscriptions();
  }, [loadSubscriptions]);

  const handleSelectPlanForEdit = (planId: SubscriptionPlanId) => {
    setEditingPlanId(planId);
    const found = overview?.plans.find((p) => p.planId === planId);
    if (found) {
      setMonthlyPriceDraft(found.monthlyPriceUsd);
      setAnnualPriceDraft(found.annualPriceUsd);
      setMaxSeatsDraft(found.quotas.maxSeats);
      setMaxProjectsDraft(found.quotas.maxActiveProjects);
      setMaxAiDraft(found.quotas.maxMonthlyAiRequests);
      setMaxStorageDraft(found.quotas.maxStorageMb);
    }
  };

  const handleSavePlan = async () => {
    try {
      await saasApiClient.updatePlatformPlanDefinition(editingPlanId, {
        monthlyPriceUsd: monthlyPriceDraft,
        annualPriceUsd: annualPriceDraft,
        quotas: {
          maxSeats: maxSeatsDraft,
          maxActiveProjects: maxProjectsDraft,
          maxMonthlyAiRequests: maxAiDraft,
          maxStorageMb: maxStorageDraft,
          maxMonthlyExports:
            overview?.plans.find((p) => p.planId === editingPlanId)?.quotas.maxMonthlyExports ??
            25,
          maxDocumentsPerProject:
            overview?.plans.find((p) => p.planId === editingPlanId)?.quotas
              .maxDocumentsPerProject ?? 15,
        },
      });
      await loadSubscriptions();
      onNotify({
        type: 'success',
        text: `Updated configurable plan catalog for "${editingPlanId}".`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        text: err instanceof Error ? err.message : 'Plan update failed.',
      });
    }
  };

  const handleApplyOrgOverride = async () => {
    if (!overrideOrgId.trim()) return;
    try {
      await saasApiClient.adminOverrideOrganizationSubscription(overrideOrgId.trim(), {
        planId: overridePlanId,
        status: overrideStatus,
        resetMonthlyUsage: overrideResetUsage,
        note: overrideNote.trim() || undefined,
      });
      setOverrideResetUsage(false);
      setOverrideNote('');
      await loadSubscriptions();
      onNotify({
        type: 'success',
        text: `Applied subscription override for organization "${overrideOrgId.trim()}".`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        text: err instanceof Error ? err.message : 'Organization override failed.',
      });
    }
  };

  const handleSaveTaxConfig = async () => {
    try {
      await saasApiClient.updatePlatformTaxConfig({
        taxEnabled: taxEnabledDraft,
        taxName: taxNameDraft.trim() || 'VAT / Sales Tax',
        taxRatePercent: taxRateDraft,
        taxBehavior: taxBehaviorDraft,
        additionalServiceFeeUsd: additionalFeeDraft,
      });
      await loadSubscriptions();
      onNotify({
        type: 'success',
        text: 'Updated platform tax and service fee configuration.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        text: err instanceof Error ? err.message : 'Tax configuration update failed.',
      });
    }
  };

  const handlePlatformRefund = async (orgId: string, invoiceId: string, amountUsd: number) => {
    try {
      await saasApiClient.platformAdminRefund(orgId, {
        invoiceId,
        amountUsd,
        reason: 'Platform Administrator support refund',
      });
      await loadSubscriptions();
      onNotify({
        type: 'success',
        text: `Processed simulated refund ($${amountUsd.toFixed(2)}) for ${orgId}.`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        text: err instanceof Error ? err.message : 'Platform refund failed.',
      });
    }
  };

  if (!platformCapabilities.canViewPlatformConsole) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
        <ShieldCheck className="w-9 h-9 text-navy-900 mx-auto" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-navy-900">
          Platform Staff Authorization Required (403)
        </h2>
        <p className="text-xs text-slate-600 max-w-lg mx-auto">
          Commercial plan configuration, organization quota overrides, invoices, and webhook monitoring are restricted to authorized ExchangeMatch Platform Staff.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('plans')}
            className={`px-3.5 py-1.5 rounded-md cursor-pointer ${
              subTab === 'plans' ? 'bg-navy-900 text-white' : 'text-slate-600'
            }`}
          >
            Subscriptions &amp; Plan Catalog
          </button>
          <button
            type="button"
            onClick={() => setSubTab('financial')}
            className={`px-3.5 py-1.5 rounded-md cursor-pointer ${
              subTab === 'financial' ? 'bg-navy-900 text-white' : 'text-slate-600'
            }`}
          >
            Financial Ledger, Tax &amp; Webhooks
          </button>
        </div>
        <button
          type="button"
          onClick={() => void loadSubscriptions()}
          className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Billing State</span>
        </button>
      </div>

      {subTab === 'plans' ? (
        <>
          {/* Platform Commercial & Metering KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Total Organizations</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                {overview?.summary.totalOrgs ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Paid / Trialing Orgs</p>
              <p className="font-display text-2xl font-bold text-emerald-700 mt-1">
                {overview?.summary.activePaidOrgs ?? 0} / {overview?.summary.trialingOrgs ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Simulated MRR</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                ${overview?.summary.simulatedMrrUsd.toLocaleString() ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Monthly AI &amp; Export Runs</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                {overview?.summary.totalMonthlyAiRequests ?? 0} /{' '}
                {overview?.summary.totalMonthlyExports ?? 0}
              </p>
            </div>
          </div>

          {/* Configurable Plan Catalog Editor (Platform Owner Only) */}
          {platformCapabilities.canManagePlatformRoles && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Configurable Plan Catalog (Platform Owner)</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Adjust tier pricing and server-enforced quotas dynamically without code deployment.
                  </p>
                </div>
                <select
                  aria-label="Select plan to edit"
                  value={editingPlanId}
                  onChange={(e) => handleSelectPlanForEdit(e.target.value as SubscriptionPlanId)}
                  className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="free">Free</option>
                  <option value="starter">Starter</option>
                  <option value="professional">Professional</option>
                  <option value="business">Business</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs tabular-nums">
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Monthly USD</label>
                  <input
                    type="number"
                    min={0}
                    value={monthlyPriceDraft}
                    onChange={(e) => setMonthlyPriceDraft(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Annual USD</label>
                  <input
                    type="number"
                    min={0}
                    value={annualPriceDraft}
                    onChange={(e) => setAnnualPriceDraft(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Max Seats</label>
                  <input
                    type="number"
                    min={1}
                    value={maxSeatsDraft}
                    onChange={(e) => setMaxSeatsDraft(Number(e.target.value) || 1)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Max Projects</label>
                  <input
                    type="number"
                    min={1}
                    value={maxProjectsDraft}
                    onChange={(e) => setMaxProjectsDraft(Number(e.target.value) || 1)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">AI Requests/mo</label>
                  <input
                    type="number"
                    min={0}
                    value={maxAiDraft}
                    onChange={(e) => setMaxAiDraft(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Storage MB</label>
                  <input
                    type="number"
                    min={0}
                    value={maxStorageDraft}
                    onChange={(e) => setMaxStorageDraft(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSavePlan()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                >
                  Save Plan Definition
                </button>
              </div>
            </section>
          )}

          {/* Organization Subscription Override */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Organization Subscription Override &amp; Quota Reset
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                value={overrideOrgId}
                onChange={(e) => setOverrideOrgId(e.target.value)}
                placeholder="Target Organization ID"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <select
                value={overridePlanId}
                onChange={(e) => setOverridePlanId(e.target.value as SubscriptionPlanId)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="free">Free</option>
                <option value="starter">Starter</option>
                <option value="professional">Professional</option>
                <option value="business">Business</option>
              </select>
              <select
                value={overrideStatus}
                onChange={(e) => setOverrideStatus(e.target.value as SubscriptionStatus)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="active">Active</option>
                <option value="trialing">Trialing (14d)</option>
                <option value="past_due">Past Due</option>
                <option value="canceled">Canceled</option>
                <option value="suspended">Suspended</option>
              </select>
              <button
                type="button"
                onClick={() => void handleApplyOrgOverride()}
                className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                Apply Admin Override
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideResetUsage}
                  onChange={(e) => setOverrideResetUsage(e.target.checked)}
                />
                <span>Reset monthly AI/export counters to zero</span>
              </label>
              <input
                type="text"
                value={overrideNote}
                onChange={(e) => setOverrideNote(e.target.value)}
                placeholder="Audit reason note..."
                className="flex-1 min-w-[200px] px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>

            {loading ? (
              <p className="text-xs text-slate-500">Loading organization subscriptions...</p>
            ) : !overview || overview.organizations.length === 0 ? (
              <p className="text-xs text-slate-500">
                No organization subscription records indexed yet.
              </p>
            ) : (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Organization</th>
                      <th className="py-2 pr-4">Plan &amp; Status</th>
                      <th className="py-2 pr-4 text-right">Seats / Projects</th>
                      <th className="py-2 pr-4 text-right">AI / Exports</th>
                      <th className="py-2 text-right">Est. Monthly USD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.organizations.map((row) => (
                      <tr key={row.orgId} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4">
                          <p className="font-semibold text-navy-900">{row.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">{row.orgId}</p>
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="font-semibold text-navy-900 capitalize">
                            {row.subscription.planId}
                          </span>{' '}
                          · <span className="text-slate-600">{row.subscription.status}</span>
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono">
                          {row.usage.seatsUsedCount} / {row.usage.activeProjectsCount}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono">
                          {row.usage.aiRequestsUsed} / {row.usage.exportsUsed}
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-navy-900">
                          ${row.estimatedMonthlyRevenueUsd}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-6">
          {/* Simulated Financial Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Simulated Gross Volume</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                ${financialOverview?.financialSummary.simulatedGrossRevenueUsd.toFixed(2) ?? '0.00'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Simulated Refunds</p>
              <p className="font-display text-2xl font-bold text-rose-700 mt-1">
                ${financialOverview?.financialSummary.simulatedRefundedUsd.toFixed(2) ?? '0.00'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Paid / Open Invoices</p>
              <p className="font-display text-2xl font-bold text-emerald-700 mt-1">
                {financialOverview?.financialSummary.paidInvoicesCount ?? 0} /{' '}
                {financialOverview?.financialSummary.openOrOverdueInvoicesCount ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Failed Tx / Webhooks</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                {financialOverview?.financialSummary.failedTransactionsCount ?? 0} /{' '}
                {financialOverview?.financialSummary.webhookDeliveriesCount ?? 0}
              </p>
            </div>
          </div>

          {/* Tax Configuration (Platform Owner) */}
          {platformCapabilities.canManagePlatformRoles && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-navy-900">
                Global Tax &amp; Additional Surcharge Rules (Platform Owner)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs tabular-nums">
                <label className="flex items-center gap-2 font-semibold text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taxEnabledDraft}
                    onChange={(e) => setTaxEnabledDraft(e.target.checked)}
                  />
                  <span>Enable Tax Calculation</span>
                </label>
                <input
                  type="text"
                  value={taxNameDraft}
                  onChange={(e) => setTaxNameDraft(e.target.value)}
                  placeholder="Tax Label (e.g. VAT)"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={40}
                  value={taxRateDraft}
                  onChange={(e) => setTaxRateDraft(Number(e.target.value) || 0)}
                  placeholder="Tax %"
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <select
                  value={taxBehaviorDraft}
                  onChange={(e) =>
                    setTaxBehaviorDraft(e.target.value as 'exclusive' | 'inclusive')
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="exclusive">Exclusive (Added to subtotal)</option>
                  <option value="inclusive">Inclusive (Extracted from total)</option>
                </select>
                <input
                  type="number"
                  step="1"
                  min={0}
                  value={additionalFeeDraft}
                  onChange={(e) => setAdditionalFeeDraft(Number(e.target.value) || 0)}
                  placeholder="Service fee USD"
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveTaxConfig()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                >
                  Save Tax Settings
                </button>
              </div>
            </section>
          )}

          {/* Provider Capabilities Matrix */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Payment Gateway Adapter Registry &amp; Limitations
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4">Adapter</th>
                    <th className="py-2 pr-4">Region Focus</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Recurring / Partial Refund</th>
                    <th className="py-2">Key Limitations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(financialOverview?.providers ?? []).map((p) => (
                    <tr key={p.providerId}>
                      <td className="py-2.5 pr-4 font-semibold text-navy-900">{p.displayName}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{p.regionFocus}</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {p.isSimulated
                          ? 'TEST / SIMULATED'
                          : p.isConfigured
                            ? 'Configured'
                            : 'Stub (No Key)'}
                      </td>
                      <td className="py-2.5 pr-4">
                        {p.supportsRecurringBilling ? 'Recurring' : 'One-time'} ·{' '}
                        {p.supportsPartialRefund ? 'Partial Refund' : 'Full Only'}
                      </td>
                      <td className="py-2.5 text-slate-500 max-w-md">{p.limitations[0]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Platform Invoices & Refund Controls */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Platform Invoice Ledger ({financialOverview?.invoices.length ?? 0})</span>
            </h2>
            {(!financialOverview || financialOverview.invoices.length === 0) ? (
              <p className="text-xs text-slate-500">No invoices generated yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Invoice #</th>
                      <th className="py-2 pr-4">Org ID</th>
                      <th className="py-2 pr-4">Plan &amp; Status</th>
                      <th className="py-2 pr-4 text-right">Total / Refunded</th>
                      <th className="py-2 text-right">Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {financialOverview.invoices.slice(0, 25).map((inv) => {
                      const remaining = inv.totalUsd - inv.refundedAmountUsd;
                      return (
                        <tr key={inv.invoiceId}>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-navy-900">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-slate-600">{inv.orgId}</td>
                          <td className="py-2.5 pr-4">
                            {inv.planName} · <strong className="uppercase">{inv.status}</strong>
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono">
                            ${inv.totalUsd.toFixed(2)} / -${inv.refundedAmountUsd.toFixed(2)}
                          </td>
                          <td className="py-2.5 text-right">
                            {remaining > 0 &&
                              (inv.status === 'paid' || inv.status === 'partially_refunded') && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handlePlatformRefund(inv.orgId, inv.invoiceId, remaining)
                                  }
                                  className="px-2.5 py-1 font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded cursor-pointer"
                                >
                                  Refund Remaining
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
          </section>

          {/* Webhook Delivery Audit Log */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Payment Webhook Audit Log ({financialOverview?.webhookLogs.length ?? 0})
            </h2>
            {(!financialOverview || financialOverview.webhookLogs.length === 0) ? (
              <p className="text-xs text-slate-500">No webhook deliveries recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Event ID</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Signature</th>
                      <th className="py-2 pr-4">Processing</th>
                      <th className="py-2">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {financialOverview.webhookLogs.slice(0, 20).map((whk) => (
                      <tr key={whk.webhookId}>
                        <td className="py-2 pr-4 font-mono">{whk.eventId}</td>
                        <td className="py-2 pr-4 font-mono">{whk.eventType}</td>
                        <td className="py-2 pr-4">
                          {whk.signatureValid ? 'Valid HMAC' : 'Invalid'}
                        </td>
                        <td className="py-2 pr-4 font-semibold">{whk.processingStatus}</td>
                        <td className="py-2 text-slate-600">{whk.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
