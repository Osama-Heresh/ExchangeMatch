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
  | 'checklist';

type DateRangeOption = 'today' | '7d' | '30d' | '90d' | 'year' | 'custom';

export function PlatformBusinessControlCenter({ onNavigate }: { onNavigate: (view: any) => void }) {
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
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadControlCenter = useCallback(async (range: DateRangeOption) => {
    if (!platformCapabilities.canViewPlatformConsole) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ccRes, incRes, jobRes, cfgRes] = await Promise.all([
        saasApiClient.getBusinessControlCenter(range),
        saasApiClient.getEnterpriseIncidents().catch(() => ({ incidents: [] })),
        saasApiClient.getEnterpriseJobs().catch(() => ({ jobs: [] })),
        saasApiClient.getEnterpriseConfig().catch(() => null),
      ]);
      setData(ccRes);
      setIncidents(incRes.incidents);
      setJobs(jobRes.jobs);
      setConfigStatus(cfgRes);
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
          Platform Staff Authorization Required (403)
        </h2>
        <p className="text-xs text-slate-600">
          The ExchangeMatch Business Control Center requires verified Platform Owner or Administrator privileges.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
          className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
        >
          Sign In as Staff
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
                Phase 3.4 · Enterprise Readiness, Advanced Security &amp; Operational Automation
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                ExchangeMatch Business Control Center
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Executive analytics, tenant isolation validation, incident register, background automation, and deployment readiness.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 bg-navy-900 border border-navy-700 p-1 rounded-lg text-xs font-semibold">
                <Filter className="w-3.5 h-3.5 text-emerald-400 ml-1.5" aria-hidden="true" />
                {(
                  [
                    ['today', 'Today'],
                    ['7d', '7 Days'],
                    ['30d', '30 Days'],
                    ['90d', '90 Days'],
                    ['year', '1 Year'],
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
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Navigation Tab Bar */}
          <nav aria-label="Business control center navigation" className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-navy-800">
            {(
              [
                ['executive', 'Executive Dashboard'],
                ['customers', 'Customer Directory'],
                ['subscriptions', 'Subscription Ops'],
                ['financial', 'Financial Intelligence'],
                ['usage', 'Usage & Resources'],
                ['ai-ops', 'AI Operations'],
                ['support', 'Support Tickets'],
                ['incidents', 'Incident Register'],
                ['jobs', 'Background Automation'],
                ['test-suite', 'Security Test Suite'],
                ['checklist', 'Deployment Readiness'],
                ['infrastructure', 'Infrastructure Health'],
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
            Aggregating enterprise telemetry and operational metrics...
          </div>
        ) : data ? (
          <>
            {/* ================= TAB 1: EXECUTIVE DASHBOARD ================= */}
            {tab === 'executive' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>Monthly Recurring Revenue (MRR)</span>
                      <TrendingUp className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-navy-900">
                      ${data.financialKpis.mrrUsd.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ARR: <strong className="font-mono text-navy-900">${data.financialKpis.arrUsd.toLocaleString()}</strong> · ARPA: ${data.financialKpis.arpaUsd}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>Active Organizations</span>
                      <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-emerald-700">
                      {data.customerKpis.activeOrganizations}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Paid: <strong className="text-navy-900">{data.customerKpis.paidOrganizations}</strong> · Trial: {data.customerKpis.trialOrganizations}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>Monthly AI Requests</span>
                      <Cpu className="w-4 h-4 text-navy-900" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-navy-900">
                      {data.usageKpis.totalAiRequests.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tokens: <strong className="font-mono text-navy-900">{(data.usageKpis.aiTokenConsumption / 1_000_000).toFixed(1)}M</strong>
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-slate-500 text-xs">
                      <span>Operational Incidents</span>
                      <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    </div>
                    <p className="font-display text-3xl font-bold text-amber-700">
                      {incidents.filter((i: any) => i.status !== 'Resolved' && i.status !== 'Closed').length}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Total Recorded Incidents: {incidents.length}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Customer &amp; Organization Growth</span>
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs tabular-nums">
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Total Registered Organizations</span>
                        <strong className="font-mono text-navy-900">{data.customerKpis.totalOrganizations}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">New Organizations This Month</span>
                        <strong className="font-mono text-emerald-700">+{data.customerKpis.newOrgsThisMonth}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Paid Tier Subscriptions</span>
                        <strong className="font-mono text-navy-900">{data.customerKpis.paidOrganizations}</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Trial Subscriptions (Active 14d)</span>
                        <strong className="font-mono text-navy-900">{data.customerKpis.trialOrganizations}</strong>
                      </div>
                    </div>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Subscription Tier Distribution</span>
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs tabular-nums">
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Starter Plan ($49/mo)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.starter} orgs</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Professional Plan ($149/mo)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.professional} orgs</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Business Plan ($299/mo)</span>
                        <strong className="font-mono text-navy-900">{data.subscriptionKpis.planDistribution.business} orgs</strong>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-600">Estimated Churn Rate</span>
                        <strong className="font-mono text-emerald-700">{data.financialKpis.churnRatePercent}%</strong>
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
                      Customer &amp; Organization Directory ({filteredOrgs.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tenant-isolated organization records and consumption metrics.
                    </p>
                  </div>
                  <input
                    type="search"
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder="Search organization name or ID..."
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-full sm:w-72"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Organization Name</th>
                        <th className="py-3 pr-4">Plan &amp; Status</th>
                        <th className="py-3 pr-4 text-right">Seats</th>
                        <th className="py-3 pr-4 text-right">AI Requests</th>
                        <th className="py-3 pr-4 text-right">Vault Storage</th>
                        <th className="py-3 text-right">Registered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrgs.map((org: any) => (
                        <tr key={org.orgId} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-navy-900">{org.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">{org.orgId}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-semibold capitalize text-navy-900">{org.planId}</span> ·{' '}
                            <span className="text-slate-600 uppercase">{org.status}</span>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono">{org.membersCount}</td>
                          <td className="py-3 pr-4 text-right font-mono">{org.aiRequestsUsed}</td>
                          <td className="py-3 pr-4 text-right font-mono">{org.storageMb} MB</td>
                          <td className="py-3 text-right font-mono text-slate-500">
                            {new Date(org.createdAt).toLocaleDateString()}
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
                  AI Operations &amp; Model Telemetry
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Model ID</th>
                        <th className="py-3 pr-4 text-right">Total Calls</th>
                        <th className="py-3 pr-4 text-right">Success / Fail</th>
                        <th className="py-3 pr-4 text-right">Avg Latency</th>
                        <th className="py-3 text-right">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.aiOperations ?? []).map((op: any) => (
                        <tr key={op.modelId}>
                          <td className="py-3 pr-4 font-mono font-semibold text-navy-900">{op.modelId}</td>
                          <td className="py-3 pr-4 text-right font-mono">{op.totalCalls.toLocaleString()}</td>
                          <td className="py-3 pr-4 text-right font-mono text-emerald-700">
                            {op.successfulCalls} / <span className="text-rose-700">{op.failedCalls}</span>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono">{op.averageLatencyMs} ms</td>
                          <td className="py-3 text-right font-mono font-bold text-navy-900">${op.estimatedCostUsd.toFixed(2)}</td>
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
                  Customer Support Management &amp; Ticketing Queue ({data.supportTickets.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Ticket ID &amp; Org</th>
                        <th className="py-3 pr-4">Subject</th>
                        <th className="py-3 pr-4">Category</th>
                        <th className="py-3 pr-4">Priority</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Assignee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.supportTickets ?? []).map((tkt: any) => (
                        <tr key={tkt.ticketId} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <p className="font-mono font-bold text-navy-900">{tkt.ticketId}</p>
                            <p className="text-[11px] text-slate-500">{tkt.orgName}</p>
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900">{tkt.subject}</td>
                          <td className="py-3 pr-4">{tkt.category}</td>
                          <td className="py-3 pr-4 font-semibold">{tkt.priority}</td>
                          <td className="py-3 pr-4 font-semibold uppercase">{tkt.status}</td>
                          <td className="py-3 text-right text-slate-600">{tkt.assignee}</td>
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
                  Application &amp; Infrastructure Health
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Service Component</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4 text-right">Latency</th>
                        <th className="py-3 pr-4 text-right">Uptime</th>
                        <th className="py-3 text-right">Last Health Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.infrastructureHealth ?? []).map((inf: any) => (
                        <tr key={inf.serviceName}>
                          <td className="py-3 pr-4 font-semibold text-navy-900">{inf.serviceName}</td>
                          <td className="py-3 pr-4">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{inf.status}</span>
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono">{inf.latencyMs} ms</td>
                          <td className="py-3 pr-4 text-right font-mono">{inf.uptimePercent}%</td>
                          <td className="py-3 text-right font-mono text-slate-500">
                            {new Date(inf.lastCheckedAt).toLocaleTimeString()}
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
                      <span>Operational Incident Register ({incidents.length})</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Track security incidents, severity levels, affected services, and resolution notes.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Incident ID</th>
                        <th className="py-3 pr-4">Severity &amp; Service</th>
                        <th className="py-3 pr-4">Description</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {incidents.map((inc: any) => (
                        <tr key={inc.incidentId} className="hover:bg-slate-50">
                          <td className="py-3 pr-4 font-mono font-bold text-navy-900">
                            {inc.incidentId}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-semibold text-amber-800">{inc.severity}</span> ·{' '}
                            <span className="text-slate-900">{inc.affectedService}</span>
                          </td>
                          <td className="py-3 pr-4 text-slate-700 max-w-md">{inc.description}</td>
                          <td className="py-3 pr-4 font-semibold uppercase">{inc.status}</td>
                          <td className="py-3 text-right space-x-2">
                            {inc.status !== 'Resolved' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateIncident(inc.incidentId, 'Resolved')}
                                className="px-2.5 py-1 font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                              >
                                Resolve
                              </button>
                            )}
                            {inc.status !== 'Closed' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateIncident(inc.incidentId, 'Closed')}
                                className="px-2.5 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                              >
                                Close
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
                      <span>Background Jobs &amp; Operational Automation</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Idempotent background job scheduler with manual retry triggers and execution logs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRunJob('subscription_renewal_check')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Run Renewal Check</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRunJob('data_freshness_audit')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Run Freshness Audit</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 pr-4">Job ID</th>
                        <th className="py-3 pr-4">Job Type</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Summary</th>
                        <th className="py-3 text-right">Started At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job: any) => (
                        <tr key={job.jobId} className="hover:bg-slate-50">
                          <td className="py-3 pr-4 font-mono font-bold text-navy-900">{job.jobId}</td>
                          <td className="py-3 pr-4 font-mono">{job.jobType}</td>
                          <td className="py-3 pr-4 font-semibold text-emerald-700 uppercase">
                            {job.status}
                          </td>
                          <td className="py-3 pr-4 text-slate-700">{job.summary}</td>
                          <td className="py-3 text-right font-mono text-slate-500">
                            {new Date(job.startedAt).toLocaleString()}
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
                      <span>Automated Security &amp; Cross-Tenant Test Suite</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Verify authentication token validation, RBAC boundaries, webhook HMAC signatures, and financial idempotency.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunTestSuite()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Run Security &amp; Regression Test Suite</span>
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
                        Test Results Summary: {testSuiteResults.passCount} / {testSuiteResults.totalTests} Passed
                      </span>
                      <span>{testSuiteResults.allPassed ? 'ALL TESTS PASSED SUCCESSFULLY' : 'ATTENTION REQUIRED'}</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pr-4">Suite</th>
                            <th className="py-2.5 pr-4">Test Name</th>
                            <th className="py-2.5 pr-4">Status</th>
                            <th className="py-2.5 pr-4">Classification</th>
                            <th className="py-2.5">Message</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {testSuiteResults.results.map((res: any, idx: number) => (
                            <tr key={idx}>
                              <td className="py-3 pr-4 font-semibold text-navy-900">{res.suiteName}</td>
                              <td className="py-3 pr-4 font-medium text-slate-900">{res.testName}</td>
                              <td className="py-3 pr-4">
                                {res.passed ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>PASS</span>
                                  </span>
                                ) : (
                                  <span className="font-semibold text-rose-700">FAIL</span>
                                )}
                              </td>
                              <td className="py-3 pr-4 font-mono text-[11px] text-slate-600">
                                {res.classification}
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
                    Enterprise Deployment Readiness Checklist &amp; Configuration Status
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Server startup configuration validation and production readiness checklist.
                  </p>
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
          </>
        ) : null}
      </div>
    </div>
  );
}
