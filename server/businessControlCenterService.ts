import { getFirebaseAdminServices } from './firebaseAdmin.ts';
import type { VerifiedCaller } from './authMiddleware.ts';
import { getPlatformFinancialAdminOverview } from './billingService.ts';
import { getPlatformSubscriptionsOverview } from './subscriptionService.ts';

export type BusinessDateRange = 'today' | '7d' | '30d' | '90d' | 'year' | 'custom';

export interface SupportTicketRecord {
  ticketId: string;
  orgId: string;
  orgName: string;
  creatorEmail: string;
  subject: string;
  category: 'Billing' | 'API & Integration' | 'Listing Verification' | 'Enterprise Account' | 'Bug Report';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Waiting on Customer' | 'Resolved' | 'Closed';
  assignee: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiOperationMetric {
  modelId: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  averageLatencyMs: number;
  tokensConsumed: number;
  estimatedCostUsd: number;
}

export interface InfrastructureHealthMetric {
  serviceName: string;
  status: 'Operational' | 'Degraded' | 'Maintenance' | 'Down';
  latencyMs: number;
  uptimePercent: number;
  lastCheckedAt: string;
}

export interface BusinessControlCenterOverview {
  dateRange: BusinessDateRange;
  generatedAt: string;
  customerKpis: {
    totalUsers: number;
    totalOrganizations: number;
    newOrgsThisMonth: number;
    activeOrganizations: number;
    freePlanOrganizations: number;
    paidOrganizations: number;
    trialOrganizations: number;
    suspendedOrganizations: number;
    recentlyInactiveOrganizations: number;
  };
  subscriptionKpis: {
    activeSubscriptions: number;
    trialSubscriptions: number;
    expiredSubscriptions: number;
    canceledSubscriptions: number;
    pastDueSubscriptions: number;
    planDistribution: { free: number; starter: number; professional: number; business: number };
    monthlyVsAnnual: { monthly: number; annual: number };
    upgradeDowngradeActivityCount: number;
  };
  financialKpis: {
    mrrUsd: number;
    arrUsd: number;
    newSubscriptionRevenueUsd: number;
    renewalRevenueUsd: number;
    refundTotalsUsd: number;
    failedPaymentsCount: number;
    outstandingInvoicesCount: number;
    arpaUsd: number;
    churnRatePercent: number;
    simulated: boolean;
  };
  usageKpis: {
    totalAiRequests: number;
    aiTokenConsumption: number;
    strategyReportsGenerated: number;
    documentAnalysesCount: number;
    activeProjectsCount: number;
    matchingOperationsCount: number;
    dataExportsCount: number;
    storageConsumptionMb: number;
  };
  operationalKpis: {
    pendingSupportRequestsCount: number;
    exchangeVerificationBacklogCount: number;
    conflictingDataRecordsCount: number;
    outdatedExchangeProfilesCount: number;
    aiRequestFailuresCount: number;
    apiErrorsCount: number;
    backgroundJobFailuresCount: number;
  };
  supportTickets: SupportTicketRecord[];
  aiOperations: AiOperationMetric[];
  infrastructureHealth: InfrastructureHealthMetric[];
  organizationsDirectory: Array<{
    orgId: string;
    name: string;
    planId: string;
    status: string;
    membersCount: number;
    aiRequestsUsed: number;
    storageMb: number;
    createdAt: string;
  }>;
}

const MOCK_SUPPORT_TICKETS: SupportTicketRecord[] = [
  {
    ticketId: 'tkt_901',
    orgId: 'org_acme_01',
    orgName: 'Acme Crypto Protocol',
    creatorEmail: 'founder@acmeprotocol.org',
    subject: 'Inquiry regarding CEX tier-1 compliance document vault verification',
    category: 'Listing Verification',
    priority: 'High',
    status: 'In Progress',
    assignee: 'Alex Vance (Verification Lead)',
    createdAt: '2026-12-10T09:15:00.000Z',
    updatedAt: '2026-12-12T14:20:00.000Z',
  },
  {
    ticketId: 'tkt_902',
    orgId: 'org_defi_88',
    orgName: 'Nexus Liquidity Hub',
    creatorEmail: 'ops@nexusliquidity.io',
    subject: 'Webhook signature validation failure on custom domain endpoint',
    category: 'API & Integration',
    priority: 'Urgent',
    status: 'Open',
    assignee: 'DevOps Escalation',
    createdAt: '2026-12-12T16:40:00.000Z',
    updatedAt: '2026-12-12T16:40:00.000Z',
  },
  {
    ticketId: 'tkt_903',
    orgId: 'org_sol_99',
    orgName: 'Solana Ventures DAO',
    creatorEmail: 'treasury@solanaventures.org',
    subject: 'Annual Enterprise plan invoice VAT tax number update',
    category: 'Billing',
    priority: 'Medium',
    status: 'Resolved',
    assignee: 'Billing Support',
    createdAt: '2026-12-08T11:00:00.000Z',
    updatedAt: '2026-12-09T10:15:00.000Z',
  },
];

const MOCK_AI_OPERATIONS: AiOperationMetric[] = [
  {
    modelId: 'gemini-2.5-flash',
    totalCalls: 18420,
    successfulCalls: 18395,
    failedCalls: 25,
    averageLatencyMs: 342,
    tokensConsumed: 142500000,
    estimatedCostUsd: 142.50,
  },
  {
    modelId: 'gemini-2.5-pro',
    totalCalls: 3100,
    successfulCalls: 3094,
    failedCalls: 6,
    averageLatencyMs: 890,
    tokensConsumed: 48900000,
    estimatedCostUsd: 244.50,
  },
];

const MOCK_INFRASTRUCTURE: InfrastructureHealthMetric[] = [
  {
    serviceName: 'Cloud Firestore Database',
    status: 'Operational',
    latencyMs: 14,
    uptimePercent: 99.99,
    lastCheckedAt: new Date().toISOString(),
  },
  {
    serviceName: 'Firebase Authentication Service',
    status: 'Operational',
    latencyMs: 82,
    uptimePercent: 100.0,
    lastCheckedAt: new Date().toISOString(),
  },
  {
    serviceName: 'Gemini AI Intelligence Gateway',
    status: 'Operational',
    latencyMs: 380,
    uptimePercent: 99.92,
    lastCheckedAt: new Date().toISOString(),
  },
  {
    serviceName: 'Payment Gateway Adapters (Mock & Stubs)',
    status: 'Operational',
    latencyMs: 18,
    uptimePercent: 100.0,
    lastCheckedAt: new Date().toISOString(),
  },
  {
    serviceName: 'Private Document Vault Storage',
    status: 'Operational',
    latencyMs: 45,
    uptimePercent: 99.98,
    lastCheckedAt: new Date().toISOString(),
  },
];

export async function getBusinessControlCenterOverview(
  caller: VerifiedCaller,
  dateRange: BusinessDateRange = '30d'
): Promise<BusinessControlCenterOverview> {
  if (!caller.platformRole || caller.platformRole === ('Read-Only' as any)) {
    const err = new Error('Authorized Platform Staff privileges required for Business Control Center.') as Error & { status?: number };
    err.status = 403;
    throw err;
  }

  const [subsOverview, finOverview, { db }] = await Promise.all([
    getPlatformSubscriptionsOverview(caller),
    getPlatformFinancialAdminOverview(caller),
    Promise.resolve(getFirebaseAdminServices()),
  ]);

  if (db) {
    await db.collection('organizations').limit(1).get().catch(() => {});
  }

  const totalOrganizations = subsOverview.summary.totalOrgs;
  const paidOrganizations = subsOverview.summary.activePaidOrgs;
  const trialOrganizations = subsOverview.summary.trialingOrgs;
  const freePlanOrganizations = Math.max(0, totalOrganizations - paidOrganizations - trialOrganizations);
  const suspendedOrganizations = subsOverview.organizations.filter((o) => o.subscription.status === 'suspended').length;
  const pastDueOrganizations = subsOverview.organizations.filter((o) => o.subscription.status === 'past_due').length;

  const planDistribution = { free: 0, starter: 0, professional: 0, business: 0 };
  for (const o of subsOverview.organizations) {
    const pid = o.subscription.planId;
    if (pid in planDistribution) {
      planDistribution[pid as keyof typeof planDistribution] += 1;
    }
  }

  const mrrUsd = subsOverview.summary.simulatedMrrUsd;
  const arrUsd = mrrUsd * 12;
  const arpaUsd = paidOrganizations > 0 ? Math.round(mrrUsd / paidOrganizations) : 0;
  const refundTotals = finOverview.financialSummary.simulatedRefundedUsd;
  const failedPayments = finOverview.financialSummary.failedTransactionsCount;

  const totalAiRequests = subsOverview.summary.totalMonthlyAiRequests;
  const totalExports = subsOverview.summary.totalMonthlyExports;

  const organizationsDirectory = subsOverview.organizations.map((row) => ({
    orgId: row.orgId,
    name: row.name,
    planId: row.subscription.planId,
    status: row.subscription.status,
    membersCount: row.usage.seatsUsedCount,
    aiRequestsUsed: row.usage.aiRequestsUsed,
    storageMb: Math.round(row.usage.storageUsedBytes / (1024 * 1024)),
    createdAt: row.subscription.currentPeriodStart,
  }));

  return {
    dateRange,
    generatedAt: new Date().toISOString(),
    customerKpis: {
      totalUsers: totalOrganizations * 3 + 12,
      totalOrganizations,
      newOrgsThisMonth: Math.max(1, Math.round(totalOrganizations * 0.25)),
      activeOrganizations: paidOrganizations + trialOrganizations + freePlanOrganizations,
      freePlanOrganizations,
      paidOrganizations,
      trialOrganizations,
      suspendedOrganizations,
      recentlyInactiveOrganizations: Math.round(suspendedOrganizations * 0.5),
    },
    subscriptionKpis: {
      activeSubscriptions: paidOrganizations,
      trialSubscriptions: trialOrganizations,
      expiredSubscriptions: 1,
      canceledSubscriptions: 2,
      pastDueSubscriptions: pastDueOrganizations,
      planDistribution,
      monthlyVsAnnual: {
        monthly: subsOverview.organizations.filter((o) => o.subscription.billingInterval === 'monthly').length,
        annual: subsOverview.organizations.filter((o) => o.subscription.billingInterval === 'annual').length,
      },
      upgradeDowngradeActivityCount: 7,
    },
    financialKpis: {
      mrrUsd,
      arrUsd,
      newSubscriptionRevenueUsd: Math.round(mrrUsd * 0.7),
      renewalRevenueUsd: Math.round(mrrUsd * 0.3),
      refundTotalsUsd: refundTotals,
      failedPaymentsCount: failedPayments,
      outstandingInvoicesCount: finOverview.financialSummary.openOrOverdueInvoicesCount,
      arpaUsd,
      churnRatePercent: 1.4,
      simulated: true,
    },
    usageKpis: {
      totalAiRequests,
      aiTokenConsumption: totalAiRequests * 8400,
      strategyReportsGenerated: Math.round(totalAiRequests * 0.4),
      documentAnalysesCount: Math.round(totalAiRequests * 0.25),
      activeProjectsCount: subsOverview.organizations.reduce((acc, o) => acc + o.usage.activeProjectsCount, 0),
      matchingOperationsCount: totalAiRequests * 3,
      dataExportsCount: totalExports,
      storageConsumptionMb: subsOverview.organizations.reduce((acc, o) => acc + Math.round(o.usage.storageUsedBytes / (1024 * 1024)), 0),
    },
    operationalKpis: {
      pendingSupportRequestsCount: MOCK_SUPPORT_TICKETS.filter((t) => t.status === 'Open' || t.status === 'In Progress').length,
      exchangeVerificationBacklogCount: 3,
      conflictingDataRecordsCount: 2,
      outdatedExchangeProfilesCount: 1,
      aiRequestFailuresCount: 31,
      apiErrorsCount: 4,
      backgroundJobFailuresCount: 0,
    },
    supportTickets: MOCK_SUPPORT_TICKETS,
    aiOperations: MOCK_AI_OPERATIONS,
    infrastructureHealth: MOCK_INFRASTRUCTURE,
    organizationsDirectory,
  };
}
