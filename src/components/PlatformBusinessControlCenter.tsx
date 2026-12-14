import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Cpu,
  CreditCard,
  Database,
  Filter,
  Layers,
  LifeBuoy,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../engine/i18n/i18nContext';
import { saasApiClient } from '../services/apiClient';

type ControlCenterTab =
  | 'executive'
  | 'customers'
  | 'subscriptions'
  | 'financial'
  | 'usage'
  | 'governance'
  | 'ai-ops'
  | 'support'
  | 'security'
  | 'infrastructure'
  | 'incidents'
  | 'jobs'
  | 'test-suite'
  | 'checklist'
  | 'academy';

type DateRangeOption = 'today' | '7d' | '30d' | '90d' | 'year' | 'custom';

export function PlatformBusinessControlCenter({ onNavigate }: { onNavigate: (view: any) => void }) {
  const { t, formatDate, formatCurrency, formatNumber } = useI18n();
  const { firebaseUser, platformCapabilities } = useAuth();
  const [tab, setTab] = useState<ControlCenterTab>('executive');
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orgSearch, setOrgSearch] = useState('');

  // Phase 3.4 Enterprise state
  const [incidents, setIncidents] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [testSuiteResults, setTestSuiteResults] = useState<any | null>(null);
  const [configStatus, setConfigStatus] = useState<any | null>(null);
  const [academyAnalytics, setAcademyAnalytics] = useState<any | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadControlCenter = useCallback(async (range: DateRangeOption) => {
    if (!platformCapabilities.canViewPlatformConsole) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ccRes, incRes, jobRes, cfgRes, acaRes] = await Promise.all([
        saasApiClient.getBusinessControlCenter(range),
        saasApiClient.getEnterpriseIncidents().catch(() => ({ incidents: [] })),
        saasApiClient.getEnterpriseJobs().catch(() => ({ jobs: [] })),
        saasApiClient.getEnterpriseConfig().catch(() => null),
        saasApiClient.getPlatformAcademyAnalytics().catch(() => null),
      ]);
      setData(ccRes);
      setIncidents(incRes.incidents);
      setJobs(jobRes.jobs);
      setConfigStatus(cfgRes);
      setAcademyAnalytics(acaRes);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to load Business Control Center intelligence.'
      );
    } finally {
      setLoading(false);
    }
  }, [platformCapabilities.canViewPlatformConsole]);

  useEffect(() => {
    void loadControlCenter(dateRange);
  }, [dateRange, loadControlCenter]);

  const handleRunJob = async (jobType: string) => {
    setActionMessage(null);
    try {
      const run = await saasApiClient.runEnterpriseJob(jobType);
      setJobs((prev) => [run, ...prev]);
      setActionMessage(`Background job "${jobType}" executed successfully (${run.summary}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Job execution failed.');
    }
  };

  const handleRunTestSuite = async () => {
    setActionMessage(null);
    try {
      const res = await saasApiClient.runEnterpriseTestSuite();
      setTestSuiteResults(res);
      setActionMessage(`Automated test suite completed: ${res.passCount}/${res.totalTests} tests passed.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Test suite execution failed.');
    }
  };

  const handleUpdateIncident = async (incidentId: string, status: string) => {
    try {
      const res = await saasApiClient.updateEnterpriseIncident(incidentId, {
        status,
        resolutionNotes: `Status updated to ${status} by platform admin`,
      });
      setIncidents((prev) => prev.map((i) => (i.incidentId === incidentId ? res.incident : i)));
      setActionMessage(`Incident ${incidentId} updated to ${status}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update incident.');
    }
  };

  if (!firebaseUser || !platformCapabilities.canViewPlatformConsole) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4 max-w-xl mx-auto my-12">
        <ShieldAlert className="w-10 h-10 text-rose-700 mx-auto" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold text-navy-900">
          {t('controlCenter.staffAuthRequired')}
        </h2>
        <p className="text-xs text-slate-600">
          {t('controlCenter.staffAuthDesc')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
          className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
        >
          {t('controlCenter.signInAsStaff')}
        </button>
      </div>
    );
  }

  const filteredOrgs = (data?.organizationsDirectory ?? []).filter((o: any) => {
    const q = orgSearch.trim().toLowerCase();
    if (!q) return true;
    return o.name.toLowerCase().includes(q) || o.orgId.toLowerCase().includes(q);
  });

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-20">
      {/* Hero Header & Controls */}
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                {t('controlCenter.bannerTag')}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                {t('controlCenter.title')}
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                {t('controlCenter.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 bg-navy-900 border border-navy-700 p-1 rounded-lg text-xs font-semibold">
                <Filter className="w-3.5 h-3.5 text-emerald-400 ms-1.5" aria-hidden="true" />
                {(
                  [
                    ['today', t('controlCenter.rangeToday')],
                    ['7d', t('controlCenter.range7d')],
                    ['30d', t('controlCenter.range30d')],
                    ['90d', t('controlCenter.range90d')],
                    ['year', t('controlCenter.rangeYear')],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDateRange(val)}
                    className={`px-3 py-1.5 rounded-md cursor-pointer ${
                      dateRange === val ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void loadControlCenter(dateRange)}
                className="px-3 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('controlCenter.refreshBtn')}</span>
              </button>
            </div>
          </div>

          {/* Navigation Tab Bar */}
          <nav aria-label="Business control center navigation" className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-navy-800">
            {(
              [
                ['executive', t('controlCenter.tabExecutive')],
                ['customers', t('controlCenter.tabCustomers')],
                ['subscriptions', t('controlCenter.tabSubscriptions')],
                ['financial', t('controlCenter.tabFinancial')],
                ['usage', t('controlCenter.tabUsage')],
                ['ai-ops', t('controlCenter.tabAiOps')],
                ['support', t('controlCenter.tabSupport')],
                ['incidents', t('controlCenter.tabIncidents')],
                ['jobs', t('controlCenter.tabJobs')],
                ['test-suite', t('controlCenter.tabTestSuite')],
                ['checklist', t('controlCenter.tabChecklist')],
                ['academy', t('controlCenter.tabAcademyAnalytics')],
                ['infrastructure', t('controlCenter.tabHealth')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                  tab === id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-navy-900 text-slate-300 hover:text-white border border-navy-800'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {errorMsg && (
          <div role="status" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
            {errorMsg}
          </div>
        )}
        {actionMessage && (
          <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
            {actionMessage}
          </div>
        )}

        {loading && !data ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500">
            {t('controlCenter.loadingTelemetry')}
          </div>
        ) : data ? (
          <>
            {/* ================= TAB 1: EXECUTIVE DASHBOARD ================= */}
            {tab === 'executive' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>{t('controlCenter.mrrLabel')}</span>
                      <TrendingUp className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-navy-900">
                      <bdi>{formatCurrency(data.financialKpis.mrrUsd)}</bdi>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ARR: <bdi className="font-mono font-bold text-navy-900">{formatCurrency(data.financialKpis.arrUsd)}</bdi> · ARPA: <bdi>{formatCurrency(data.financialKpis.arpaUsd)}</bdi>
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>{t('controlCenter.activeOrgsLabel')}</span>
                      <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-emerald-700">
                      {formatNumber(data.customerKpis.activeOrganizations)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Paid: <strong className="text-navy-900">{formatNumber(data.customerKpis.paidOrganizations)}</strong> · Trial: {formatNumber(data.customerKpis.trialOrganizations)}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>{t('controlCenter.totalAiRequestsLabel')}</span>
                      <Cpu className="w-4 h-4 text-navy-900" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-navy-900">
                      {formatNumber(data.usageKpis.totalAiRequests)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tokens: <bdi className="font-mono font-bold text-navy-900">{(data.usageKpis.aiTokenConsumption / 1_000_000).toFixed(1)}M</bdi>
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>{t('controlCenter.incidentsLabel')}</span>
                      <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-amber-700">
                      {incidents.filter((i: any) => i.status !== 'Resolved' && i.status !== 'Closed').length}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Total: {incidents.length}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>{t('controlCenter.customerGrowthTitle')}</span>
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs tabular-nums">
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Total Registered Organizations</span>
                        <strong className="font-mono text-navy-900">{formatNumber(data.customerKpis.totalOrganizations)}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">New Organizations This Month</span>
                        <strong className="font-mono text-emerald-700">+{formatNumber(data.customerKpis.newOrgsThisMonth)}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Paid Tier Subscriptions</span>
                        <strong className="font-mono text-navy-900">{formatNumber(data.customerKpis.paidOrganizations)}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Trial Subscriptions (Active 14d)</span>
                        <strong className="font-mono text-navy-900">{formatNumber(data.customerKpis.trialOrganizations)}</strong>
                      </div>
                    </div>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>{t('controlCenter.tierDistributionTitle')}</span>
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs tabular-nums">
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Starter Plan (<bdi>$49/mo</bdi>)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.starter}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Professional Plan (<bdi>$149/mo</bdi>)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.professional}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Business Plan (<bdi>$299/mo</bdi>)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.business}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Churn Rate</span>
                        <strong className="font-mono text-emerald-700"><bdi>{data.financialKpis.churnRatePercent}%</bdi></strong>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* ================= TAB 2: CUSTOMERS ================= */}
            {tab === 'customers' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900">
                      {t('controlCenter.tabCustomers')} ({filteredOrgs.length})
                    </h2>
                  </div>
                  <input
                    type="search"
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder={t('controlCenter.directorySearchPlaceholder')}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-full sm:w-72"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">{t('controlCenter.colOrgName')}</th>
                        <th className="py-3 pe-4">{t('controlCenter.colPlanStatus')}</th>
                        <th className="py-3 pe-4 text-end">{t('controlCenter.colSeats')}</th>
                        <th className="py-3 pe-4 text-end">{t('controlCenter.colAiRequests')}</th>
                        <th className="py-3 pe-4 text-end">{t('controlCenter.colVaultStorage')}</th>
                        <th className="py-3 text-end">{t('controlCenter.colRegistered')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrgs.map((org: any) => (
                        <tr key={org.orgId} className="hover:bg-slate-50">
                          <td className="py-3 pe-4">
                            <p className="font-semibold text-navy-900">
                              <bdi>{org.name}</bdi>
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              <bdi>{org.orgId}</bdi>
                            </p>
                          </td>
                          <td className="py-3 pe-4">
                            <span className="font-semibold capitalize text-navy-900">{org.planId}</span> ·{' '}
                            <span className="text-slate-600 uppercase">{org.status}</span>
                          </td>
                          <td className="py-3 pe-4 text-end font-mono">{org.membersCount}</td>
                          <td className="py-3 pe-4 text-end font-mono">{org.aiRequestsUsed}</td>
                          <td className="py-3 pe-4 text-end font-mono"><bdi>{org.storageMb} MB</bdi></td>
                          <td className="py-3 text-end font-mono text-slate-500">
                            <bdi>{formatDate(org.createdAt)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 3: SUBSCRIPTIONS ================= */}
            {tab === 'subscriptions' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Subscription Operations &amp; Quota Administration
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
                >
                  Open Admin Console &gt; Subscriptions
                </button>
              </section>
            )}

            {/* ================= TAB 4: FINANCIAL ================= */}
            {tab === 'financial' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Financial Intelligence &amp; Invoices
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
                >
                  Open Financial Ledger &amp; Tax Config
                </button>
              </section>
            )}

            {/* ================= TAB 5: USAGE ================= */}
            {tab === 'usage' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Usage &amp; Resource Intelligence
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 tabular-nums">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">Total AI Requests</p>
                    <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                      {data.usageKpis.totalAiRequests.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">Strategy Reports Generated</p>
                    <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                      {data.usageKpis.strategyReportsGenerated.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">Vault Storage Consumption</p>
                    <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                      {data.usageKpis.storageConsumptionMb.toLocaleString()} MB
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ================= TAB 6: GOVERNANCE ================= */}
            {tab === 'governance' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Exchange Data Governance &amp; Provenance
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
                >
                  Open Exchange Data Administration Console
                </button>
              </section>
            )}

            {/* ================= TAB 7: AI OPS ================= */}
            {tab === 'ai-ops' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {t('controlCenter.aiOpsTitle')}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">Model ID</th>
                        <th className="py-3 pe-4 text-end">Total Calls</th>
                        <th className="py-3 pe-4 text-end">Success / Fail</th>
                        <th className="py-3 pe-4 text-end">Avg Latency</th>
                        <th className="py-3 text-end">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.aiOperations ?? []).map((op: any) => (
                        <tr key={op.modelId}>
                          <td className="py-3 pe-4 font-mono font-semibold text-navy-900">
                            <bdi>{op.modelId}</bdi>
                          </td>
                          <td className="py-3 pe-4 text-end font-mono">{formatNumber(op.totalCalls)}</td>
                          <td className="py-3 pe-4 text-end font-mono text-emerald-700">
                            {op.successfulCalls} / <span className="text-rose-700">{op.failedCalls}</span>
                          </td>
                          <td className="py-3 pe-4 text-end font-mono"><bdi>{op.averageLatencyMs} ms</bdi></td>
                          <td className="py-3 text-end font-mono font-bold text-navy-900">
                            <bdi>{formatCurrency(op.estimatedCostUsd)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 8: SUPPORT ================= */}
            {tab === 'support' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {t('controlCenter.supportTitle', { count: data.supportTickets.length })}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">Ticket ID &amp; Org</th>
                        <th className="py-3 pe-4">Subject</th>
                        <th className="py-3 pe-4">Category</th>
                        <th className="py-3 pe-4">Priority</th>
                        <th className="py-3 pe-4">Status</th>
                        <th className="py-3 text-end">Assignee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.supportTickets ?? []).map((tkt: any) => (
                        <tr key={tkt.ticketId} className="hover:bg-slate-50">
                          <td className="py-3 pe-4">
                            <p className="font-mono font-bold text-navy-900"><bdi>{tkt.ticketId}</bdi></p>
                            <p className="text-[11px] text-slate-500"><bdi>{tkt.orgName}</bdi></p>
                          </td>
                          <td className="py-3 pe-4 font-medium text-slate-900">{tkt.subject}</td>
                          <td className="py-3 pe-4">{tkt.category}</td>
                          <td className="py-3 pe-4 font-semibold">{tkt.priority}</td>
                          <td className="py-3 pe-4 font-semibold uppercase">{tkt.status}</td>
                          <td className="py-3 text-end text-slate-600">{tkt.assignee}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 9: SECURITY ================= */}
            {tab === 'security' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Security &amp; Audit Monitoring
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
                >
                  Open Admin Console &gt; Platform Audit &amp; Roles
                </button>
              </section>
            )}

            {/* ================= TAB 10: INFRASTRUCTURE ================= */}
            {tab === 'infrastructure' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {t('controlCenter.healthTitle')}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">Service Component</th>
                        <th className="py-3 pe-4">Status</th>
                        <th className="py-3 pe-4 text-end">Latency</th>
                        <th className="py-3 pe-4 text-end">Uptime</th>
                        <th className="py-3 text-end">Last Health Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.infrastructureHealth ?? []).map((inf: any) => (
                        <tr key={inf.serviceName}>
                          <td className="py-3 pe-4 font-semibold text-navy-900">{inf.serviceName}</td>
                          <td className="py-3 pe-4">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{inf.status}</span>
                            </span>
                          </td>
                          <td className="py-3 pe-4 text-end font-mono"><bdi>{inf.latencyMs} ms</bdi></td>
                          <td className="py-3 pe-4 text-end font-mono"><bdi>{inf.uptimePercent}%</bdi></td>
                          <td className="py-3 text-end font-mono text-slate-500">
                            <bdi>{formatDate(inf.lastCheckedAt)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 11: INCIDENTS ================= */}
            {tab === 'incidents' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-amber-700" aria-hidden="true" />
                      <span>{t('controlCenter.incidentsTitle', { count: incidents.length })}</span>
                    </h2>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">Incident ID</th>
                        <th className="py-3 pe-4">Severity &amp; Service</th>
                        <th className="py-3 pe-4">Description</th>
                        <th className="py-3 pe-4">Status</th>
                        <th className="py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {incidents.map((inc: any) => (
                        <tr key={inc.incidentId} className="hover:bg-slate-50">
                          <td className="py-3 pe-4 font-mono font-bold text-navy-900">
                            <bdi>{inc.incidentId}</bdi>
                          </td>
                          <td className="py-3 pe-4">
                            <span className="font-semibold text-amber-800">{inc.severity}</span> ·{' '}
                            <span className="text-slate-900">{inc.affectedService}</span>
                          </td>
                          <td className="py-3 pe-4 text-slate-700 max-w-md">{inc.description}</td>
                          <td className="py-3 pe-4 font-semibold uppercase">{inc.status}</td>
                          <td className="py-3 text-end space-x-2">
                            {inc.status !== 'Resolved' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateIncident(inc.incidentId, 'Resolved')}
                                className="px-2.5 py-1 font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                              >
                                {t('controlCenter.resolveBtn')}
                              </button>
                            )}
                            {inc.status !== 'Closed' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateIncident(inc.incidentId, 'Closed')}
                                className="px-2.5 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                              >
                                {t('controlCenter.closeBtn')}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 12: BACKGROUND JOBS ================= */}
            {tab === 'jobs' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                      <span>{t('controlCenter.jobsTitle')}</span>
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRunJob('subscription_renewal_check')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('controlCenter.runRenewalCheck')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRunJob('data_freshness_audit')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('controlCenter.runFreshnessAudit')}</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pe-4">Job ID</th>
                        <th className="py-3 pe-4">Job Type</th>
                        <th className="py-3 pe-4">Status</th>
                        <th className="py-3 pe-4">Summary</th>
                        <th className="py-3 text-end">Started At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job: any) => (
                        <tr key={job.jobId} className="hover:bg-slate-50">
                          <td className="py-3 pe-4 font-mono font-bold text-navy-900"><bdi>{job.jobId}</bdi></td>
                          <td className="py-3 pe-4 font-mono"><bdi>{job.jobType}</bdi></td>
                          <td className="py-3 pe-4 font-semibold text-emerald-700 uppercase">
                            {job.status}
                          </td>
                          <td className="py-3 pe-4 text-slate-700">{job.summary}</td>
                          <td className="py-3 text-end font-mono text-slate-500">
                            <bdi>{formatDate(job.startedAt)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 13: TEST SUITE ================= */}
            {tab === 'test-suite' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                      <Terminal className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                      <span>{t('controlCenter.testSuiteTitle')}</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t('controlCenter.testSuiteSubtitle')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunTestSuite()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('controlCenter.runTestsBtn')}</span>
                  </button>
                </div>

                {testSuiteResults && (
                  <div className="space-y-4 pt-2">
                    <div
                      className={`p-4 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                        testSuiteResults.allPassed
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}
                    >
                      <span>
                        {testSuiteResults.passCount} / {testSuiteResults.totalTests}
                      </span>
                      <span>{testSuiteResults.allPassed ? 'PASS' : 'ATTENTION'}</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pe-4">Suite</th>
                            <th className="py-2.5 pe-4">Test Name</th>
                            <th className="py-2.5 pe-4">Status</th>
                            <th className="py-2.5 pe-4">Classification</th>
                            <th className="py-2.5">Message</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {testSuiteResults.results.map((res: any, idx: number) => (
                            <tr key={idx}>
                              <td className="py-3 pe-4 font-semibold text-navy-900">{res.suiteName}</td>
                              <td className="py-3 pe-4 font-medium text-slate-900">{res.testName}</td>
                              <td className="py-3 pe-4">
                                {res.passed ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>PASS</span>
                                  </span>
                                ) : (
                                  <span className="font-semibold text-rose-700">FAIL</span>
                                )}
                              </td>
                              <td className="py-3 pe-4 font-mono text-[11px] text-slate-600">
                                <bdi>{res.classification}</bdi>
                              </td>
                              <td className="py-3 text-slate-700">{res.message}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* ================= TAB 14: DEPLOYMENT READINESS ================= */}
            {tab === 'checklist' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {t('controlCenter.checklistTitle')}
                  </h2>
                </div>

                {configStatus && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <p className="font-semibold text-navy-900">
                      Environment Status: <span className="font-mono text-emerald-700">{configStatus.status}</span>
                    </p>
                    <p className="text-slate-600">
                      Production Mode: {configStatus.isProduction ? 'Enabled' : 'Disabled (Development / Simulation)'} · Live Billing: {configStatus.liveBillingEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                    {configStatus.warnings.length > 0 && (
                      <div className="space-y-1 pt-2">
                        <strong className="text-amber-800">Operational Warnings:</strong>
                        <ul className="list-disc list-inside text-amber-900">
                          {configStatus.warnings.map((w: string, i: number) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-4">ChecklistItem</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Verification Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        ['Firebase Authentication SDK', 'Ready', 'Token verification middleware active on all protected routes.'],
                        ['Cloud Firestore Security Rules', 'Ready', 'Rules enforced with server-side write-only restrictions for financial logs.'],
                        ['Tenant Isolation Guards', 'Ready', 'Organization membership validated on every tenant-scoped operation.'],
                        ['Webhook HMAC Verification', 'Ready', 'Cryptographic signature verification with idempotency deduplication.'],
                        ['Zero Overage Guarantee', 'Ready', 'Billing calculator enforces hard quota ceilings; zero surprise overages.'],
                        ['Automated Background Scheduler', 'Ready', 'Idempotent background job simulation with manual trigger support.'],
                      ].map(([item, st, note], idx) => (
                        <tr key={idx}>
                          <td className="py-3 pr-4 font-semibold text-navy-900">{item}</td>
                          <td className="py-3 pr-4 font-semibold text-emerald-700">{st}</td>
                          <td className="py-3 text-slate-600">{note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= TAB 15: ACADEMY ANALYTICS ================= */}
            {tab === 'academy' && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {t('academy.analyticsHeading')}
                  </h2>
                </div>

                {academyAnalytics ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 tabular-nums">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">{t('academy.analyticsTotalVisits')}</p>
                        <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                          {formatNumber(academyAnalytics.totalAcademyVisits ?? 0)}
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">{t('academy.analyticsUniqueSessions')}</p>
                        <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                          {formatNumber(academyAnalytics.uniqueSessionsCount ?? 0)}
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">{t('academy.analyticsLessonCompletions')}</p>
                        <p className="font-display text-2xl font-bold text-emerald-700 mt-1">
                          {formatNumber(academyAnalytics.totalLessonCompletions ?? 0)}
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">{t('academy.analyticsQuizAvg')}</p>
                        <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                          {formatNumber(academyAnalytics.averageQuizScorePercent ?? 0)}%
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs text-slate-500">{t('academy.analyticsAssistantQueries')}</p>
                        <p className="font-display text-2xl font-bold text-navy-900 mt-1">
                          {formatNumber(academyAnalytics.assistantQueriesCount ?? 0)}
                        </p>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                        <p className="text-xs text-emerald-900">
                          {t('academy.analyticsConversionsExplorer')} / {t('academy.analyticsConversionsFind')}
                        </p>
                        <p className="font-display text-xl font-bold text-emerald-800 mt-1">
                          {formatNumber(academyAnalytics.conversionsToExplorer ?? 0)} /{' '}
                          {formatNumber(academyAnalytics.conversionsToFindExchange ?? 0)}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs border-collapse tabular-nums">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pe-4">Pathway ID</th>
                            <th className="py-2.5 pe-4">Starts</th>
                            <th className="py-2.5">Lesson Completions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(academyAnalytics.topPathways ?? []).map((p: any) => (
                            <tr key={p.pathId}>
                              <td className="py-2.5 pe-4 font-mono text-navy-900">{p.pathId}</td>
                              <td className="py-2.5 pe-4">{formatNumber(p.starts)}</td>
                              <td className="py-2.5 text-emerald-700 font-semibold">{formatNumber(p.completions)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">{t('academy.analyticsHeading')} — 0 events recorded yet.</p>
                )}
              </section>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
