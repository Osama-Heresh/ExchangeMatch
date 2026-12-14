import { getFreshIdToken } from '../lib/firebaseClient';
import type {
  BillingInterval,
  CheckoutSession,
  InvoiceRecord,
  OrganizationBillingOverview,
  OrganizationBillingProfile,
  OrganizationUsagePeriod,
  PaymentProviderKind,
  PaymentTransaction,
  PlatformFinancialAdminOverview,
  PlatformSubscriptionAdminOverview,
  ProviderCapabilities,
  RefundRecord,
  SubscriptionPlanDefinition,
  SubscriptionPlanId,
  SupportedProviderId,
  TaxConfiguration,
  WebhookEventRecord,
} from '../types/billing';
import type { BillingQuoteResult } from '../engine/billingCalculator';
import type {
  AccountBootstrapResponse,
  AiUsageRecord,
  LocalMigrationSummary,
  LocalStorageSnapshot,
  MigrationConflictMode,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
  OrganizationSummary,
  PlatformAuditLog,
  PlatformRole,
  ProjectActivityItem,
  ProjectComment,
  UserProfile,
  WorkspaceDocumentCategory,
  WorkspaceDocumentRecord,
  WorkspaceProject,
} from '../types/saas';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    status = 500,
    code = 'API_ERROR',
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const token = await getFreshIdToken();
  if (options.requireAuth && !token) {
    throw new ApiClientError('Sign in required to perform this action.', 401, 'AUTH_REQUIRED');
  }

  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiClientError('Network error communicating with ExchangeMatch backend.', 503, 'NETWORK_ERROR');
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    throw new ApiClientError(`Unreadable response (${res.status}).`, res.status, 'INVALID_RESPONSE');
  }

  if (!res.ok) {
    const errObj = data as {
      error?: string;
      code?: string;
      details?: Record<string, unknown>;
    };
    throw new ApiClientError(
      errObj?.error || `Request failed (${res.status})`,
      res.status,
      errObj?.code || 'API_ERROR',
      errObj?.details
    );
  }

  return data as T;
}

export const saasApiClient = {
  async getSystemHealth(): Promise<{
    ok: boolean;
    firebaseAdmin: AccountBootstrapResponse['firebaseAdminStatus'];
  }> {
    return requestJson('/api/health');
  },

  async bootstrapMe(): Promise<AccountBootstrapResponse> {
    return requestJson('/api/me', { method: 'GET', requireAuth: true });
  },

  async updateMe(patch: Partial<UserProfile>): Promise<{ user: UserProfile }> {
    return requestJson('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
      requireAuth: true,
    });
  },

  async exportMyData(): Promise<Record<string, unknown>> {
    return requestJson('/api/me/export', { method: 'GET', requireAuth: true });
  },

  async deleteMyAccount(): Promise<{ deleted: boolean; message: string }> {
    return requestJson('/api/me', { method: 'DELETE', requireAuth: true });
  },

  async createOrganization(input: {
    name: string;
    type: 'Personal Workspace' | 'Team Organization';
    industryFocus?: string;
    primaryRegion?: string;
  }): Promise<OrganizationSummary> {
    return requestJson('/api/orgs', {
      method: 'POST',
      body: JSON.stringify(input),
      requireAuth: true,
    });
  },

  async updateOrganization(
    orgId: string,
    patch: Partial<Pick<Organization, 'name' | 'industryFocus' | 'primaryRegion'>>
  ): Promise<{ organization: Organization }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
      requireAuth: true,
    });
  },

  async getOrganizationMembers(orgId: string): Promise<{
    members: OrganizationMember[];
    invitations: OrganizationInvitation[];
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/members`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async createInvitation(
    orgId: string,
    payload: { email: string; role: OrganizationRole }
  ): Promise<{
    invitation: OrganizationInvitation;
    acceptUrl: string;
    emailDelivery: { delivered: boolean; status: string; message: string };
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/invitations`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async acceptInvitation(token: string): Promise<{
    organizationId: string;
    role: OrganizationRole;
    orgName: string;
  }> {
    return requestJson('/api/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token }),
      requireAuth: true,
    });
  },

  async manageInvitation(
    orgId: string,
    invitationId: string,
    action: 'cancel' | 'reject' | 'resend'
  ): Promise<{
    invitation: OrganizationInvitation;
    acceptUrl?: string;
    emailDelivery?: { delivered: boolean; status: string; message: string };
  }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(invitationId)}/${action}`,
      { method: 'POST', requireAuth: true }
    );
  },

  async updateMemberRole(
    orgId: string,
    targetUid: string,
    role: OrganizationRole
  ): Promise<{ member: OrganizationMember }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/members/${encodeURIComponent(targetUid)}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
        requireAuth: true,
      }
    );
  },

  async removeMember(orgId: string, targetUid: string): Promise<{ removed: boolean }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/members/${encodeURIComponent(targetUid)}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );
  },

  async transferOwnership(orgId: string, targetUid: string): Promise<{ transferred: boolean }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/transfer-ownership`, {
      method: 'POST',
      body: JSON.stringify({ targetUid }),
      requireAuth: true,
    });
  },

  async listProjects(orgId: string): Promise<{ projects: WorkspaceProject[] }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/projects`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async createProject(
    orgId: string,
    payload: Partial<WorkspaceProject> & { name: string }
  ): Promise<{ project: WorkspaceProject }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/projects`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async updateProject(
    orgId: string,
    projectId: string,
    patch: Partial<WorkspaceProject>
  ): Promise<{ project: WorkspaceProject }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
        requireAuth: true,
      }
    );
  },

  async projectAction(
    orgId: string,
    projectId: string,
    action: 'archive' | 'reopen' | 'duplicate' | 'delete'
  ): Promise<{ project?: WorkspaceProject; deleted?: boolean }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/${action}`,
      { method: 'POST', requireAuth: true }
    );
  },

  async listProjectComments(
    orgId: string,
    projectId: string
  ): Promise<{ comments: ProjectComment[] }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/comments`,
      { method: 'GET', requireAuth: true }
    );
  },

  async addProjectComment(
    orgId: string,
    projectId: string,
    body: string
  ): Promise<{ comment: ProjectComment }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
        requireAuth: true,
      }
    );
  },

  async listProjectActivity(
    orgId: string,
    projectId: string
  ): Promise<{ activity: ProjectActivityItem[] }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/activity`,
      { method: 'GET', requireAuth: true }
    );
  },

  async migrateLocalData(
    orgId: string,
    payload: {
      snapshot: LocalStorageSnapshot;
      conflictMode: MigrationConflictMode;
      targetProjectId?: string | null;
    }
  ): Promise<LocalMigrationSummary> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/migrate-local`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async listDocuments(
    orgId: string,
    projectId: string
  ): Promise<{ documents: WorkspaceDocumentRecord[] }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/documents`,
      { method: 'GET', requireAuth: true }
    );
  },

  async uploadDocument(
    orgId: string,
    projectId: string,
    file: File,
    category: WorkspaceDocumentCategory
  ): Promise<{ document: WorkspaceDocumentRecord }> {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/documents`,
      {
        method: 'POST',
        body: form,
        requireAuth: true,
      }
    );
  },

  async downloadDocumentBlob(
    orgId: string,
    projectId: string,
    docId: string
  ): Promise<Blob> {
    const token = await getFreshIdToken();
    if (!token) {
      throw new ApiClientError('Sign in required to download private documents.', 401, 'AUTH_REQUIRED');
    }
    const res = await fetch(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(docId)}/download`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) {
      throw new ApiClientError(`Failed to download document (${res.status}).`, res.status);
    }
    return res.blob();
  },

  async deleteDocument(
    orgId: string,
    projectId: string,
    docId: string,
    permanent = false
  ): Promise<{ ok: boolean }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(docId)}?permanent=${permanent ? 'true' : 'false'}`,
      { method: 'DELETE', requireAuth: true }
    );
  },

  async getOrganizationAiUsage(orgId: string): Promise<{ logs: AiUsageRecord[] }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/ai-usage`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async getPlatformOverview(): Promise<{
    callerRole: PlatformRole;
    auditLogs: PlatformAuditLog[];
    platformStaff: Array<{ uid: string; role: PlatformRole; active: boolean }>;
    cloudSourcesCount: number;
    cloudHistoryCount: number;
  }> {
    return requestJson('/api/platform-admin/overview', { method: 'GET', requireAuth: true });
  },

  async submitPlatformVerificationReview(payload: Record<string, unknown>): Promise<{
    ok: boolean;
    historyId: string;
    auditLog: PlatformAuditLog;
  }> {
    return requestJson('/api/platform-admin/verification/review', {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async assignPlatformRole(payload: {
    targetUid: string;
    role: PlatformRole;
    active: boolean;
  }): Promise<{ ok: boolean; auditLog: PlatformAuditLog }> {
    return requestJson('/api/platform-admin/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  // Phase 3.1: Subscription Plans, Metering & Billing
  async getPublicPlans(): Promise<{
    plans: SubscriptionPlanDefinition[];
    paymentProviderMode: {
      activeProvider: PaymentProviderKind;
      isSimulated: boolean;
      message: string;
    };
  }> {
    return requestJson('/api/plans', { method: 'GET' });
  },

  async getOrganizationSubscription(orgId: string): Promise<OrganizationBillingOverview> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/subscription`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async changeOrganizationSubscription(
    orgId: string,
    payload: {
      action?: 'change_plan' | 'start_trial' | 'cancel' | 'resume';
      planId?: SubscriptionPlanId;
      billingInterval?: BillingInterval;
      startTrial?: boolean;
    }
  ): Promise<{ overview: OrganizationBillingOverview; message: string }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/subscription/change`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async recordOrganizationExport(
    orgId: string,
    exportKind: string
  ): Promise<{ ok: boolean; usage: OrganizationUsagePeriod }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/usage/record-export`, {
      method: 'POST',
      body: JSON.stringify({ exportKind }),
      requireAuth: true,
    });
  },

  async getPlatformSubscriptionsOverview(): Promise<PlatformSubscriptionAdminOverview> {
    return requestJson('/api/platform-admin/subscriptions', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async updatePlatformPlanDefinition(
    planId: SubscriptionPlanId,
    patch: Partial<SubscriptionPlanDefinition>
  ): Promise<{ plan: SubscriptionPlanDefinition }> {
    return requestJson(`/api/platform-admin/plans/${encodeURIComponent(planId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
      requireAuth: true,
    });
  },

  async adminOverrideOrganizationSubscription(
    orgId: string,
    payload: {
      planId?: SubscriptionPlanId;
      status?: string;
      resetMonthlyUsage?: boolean;
      customQuotaOverrides?: Record<string, number>;
      note?: string;
    }
  ): Promise<{ overview: OrganizationBillingOverview }> {
    return requestJson(
      `/api/platform-admin/subscriptions/${encodeURIComponent(orgId)}/override`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
        requireAuth: true,
      }
    );
  },

  // Phase 3.2: Checkout, Payment Providers, Invoices, Transactions & Refunds
  async getBillingProviders(): Promise<{
    providers: ProviderCapabilities[];
    taxConfig: TaxConfiguration;
  }> {
    return requestJson('/api/billing/providers', { method: 'GET' });
  },

  async getOrgBillingProfile(orgId: string): Promise<{ billingProfile: OrganizationBillingProfile }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/profile`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async updateOrgBillingProfile(
    orgId: string,
    patch: Partial<OrganizationBillingProfile>
  ): Promise<{ billingProfile: OrganizationBillingProfile }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/profile`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
      requireAuth: true,
    });
  },

  async previewCheckoutQuote(
    orgId: string,
    payload: { planId: SubscriptionPlanId; billingInterval: BillingInterval; discountUsd?: number }
  ): Promise<{
    quote: BillingQuoteResult;
    billingProfile: OrganizationBillingProfile;
    taxConfig: TaxConfiguration;
    providers: ProviderCapabilities[];
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/quote`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async createCheckoutSession(
    orgId: string,
    payload: {
      planId: SubscriptionPlanId;
      billingInterval: BillingInterval;
      providerId?: SupportedProviderId;
      discountUsd?: number;
      billingProfile?: Partial<OrganizationBillingProfile>;
    }
  ): Promise<{ session: CheckoutSession; invoice: InvoiceRecord }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/checkout`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async getCheckoutSession(
    orgId: string,
    sessionId: string
  ): Promise<{ session: CheckoutSession; invoice: InvoiceRecord | null }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/billing/checkout/${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        requireAuth: true,
      }
    );
  },

  async simulateCheckoutOutcome(
    orgId: string,
    sessionId: string,
    outcome:
      | 'successful_payment'
      | 'declined_payment'
      | 'pending_payment'
      | 'expired_checkout'
      | 'canceled_order'
  ): Promise<{
    session: CheckoutSession;
    invoice: InvoiceRecord | null;
    transaction: PaymentTransaction | null;
    overview: OrganizationBillingOverview;
    message: string;
  }> {
    return requestJson(
      `/api/orgs/${encodeURIComponent(orgId)}/billing/checkout/${encodeURIComponent(sessionId)}/simulate`,
      {
        method: 'POST',
        body: JSON.stringify({ outcome }),
        requireAuth: true,
      }
    );
  },

  async listOrgInvoices(orgId: string): Promise<{ invoices: InvoiceRecord[] }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/invoices`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async listOrgTransactions(orgId: string): Promise<{
    transactions: PaymentTransaction[];
    refunds: RefundRecord[];
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/transactions`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async requestOrgRefund(
    orgId: string,
    payload: {
      invoiceId: string;
      amountUsd?: number;
      reason: string;
      simulatePendingOnly?: boolean;
    }
  ): Promise<{
    refund: RefundRecord;
    invoice: InvoiceRecord;
    transaction: PaymentTransaction;
    overview: OrganizationBillingOverview;
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/refunds`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async simulateBillingLifecycle(
    orgId: string,
    scenario:
      | 'successful_renewal'
      | 'failed_recurring_payment'
      | 'retry_payment_succeed'
      | 'retry_payment_fail'
      | 'duplicate_webhook_test'
      | 'invalid_signature_webhook_test'
  ): Promise<{
    overview: OrganizationBillingOverview;
    webhookLog?: WebhookEventRecord;
    message: string;
  }> {
    return requestJson(`/api/orgs/${encodeURIComponent(orgId)}/billing/simulate-lifecycle`, {
      method: 'POST',
      body: JSON.stringify({ scenario }),
      requireAuth: true,
    });
  },

  async getPlatformFinancialOverview(): Promise<PlatformFinancialAdminOverview> {
    return requestJson('/api/platform-admin/billing/overview', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async updatePlatformTaxConfig(
    patch: Partial<TaxConfiguration>
  ): Promise<{ taxConfig: TaxConfiguration }> {
    return requestJson('/api/platform-admin/billing/tax', {
      method: 'PATCH',
      body: JSON.stringify(patch),
      requireAuth: true,
    });
  },

  async platformAdminRefund(
    orgId: string,
    payload: {
      invoiceId: string;
      amountUsd?: number;
      reason: string;
      simulatePendingOnly?: boolean;
    }
  ): Promise<{
    refund: RefundRecord;
    invoice: InvoiceRecord;
    transaction: PaymentTransaction;
    overview: OrganizationBillingOverview;
  }> {
    return requestJson(`/api/platform-admin/billing/${encodeURIComponent(orgId)}/refunds`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async platformAdminRetryOrGrace(
    orgId: string,
    scenario: 'retry_payment_succeed' | 'retry_payment_fail' | 'failed_recurring_payment'
  ): Promise<{ overview: OrganizationBillingOverview; message: string }> {
    return requestJson(`/api/platform-admin/billing/${encodeURIComponent(orgId)}/retry-or-grace`, {
      method: 'POST',
      body: JSON.stringify({ scenario }),
      requireAuth: true,
    });
  },

  async getBusinessControlCenter(range = '30d'): Promise<any> {
    return requestJson(`/api/platform-admin/business-control-center?range=${encodeURIComponent(range)}`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  async getEnterpriseConfig(): Promise<any> {
    return requestJson('/api/platform-admin/enterprise/config', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async getEnterpriseIncidents(): Promise<{ incidents: any[] }> {
    return requestJson('/api/platform-admin/enterprise/incidents', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async updateEnterpriseIncident(
    incidentId: string,
    payload: { status: string; resolutionNotes?: string }
  ): Promise<{ incident: any }> {
    return requestJson(`/api/platform-admin/enterprise/incidents/${encodeURIComponent(incidentId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  async getEnterpriseJobs(): Promise<{ jobs: any[] }> {
    return requestJson('/api/platform-admin/enterprise/jobs', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async runEnterpriseJob(jobType: string): Promise<any> {
    return requestJson('/api/platform-admin/enterprise/jobs/run', {
      method: 'POST',
      body: JSON.stringify({ jobType }),
      requireAuth: true,
    });
  },

  async runEnterpriseTestSuite(): Promise<any> {
    return requestJson('/api/platform-admin/enterprise/test-suite', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async trackAcademyEvent(payload: {
    eventType:
      | 'academy_visit'
      | 'pathway_start'
      | 'lesson_complete'
      | 'quiz_complete'
      | 'assistant_query'
      | 'convert_to_explorer'
      | 'convert_to_find_exchange';
    pathId?: string;
    lessonId?: string;
    journeyId?: 'beginner' | 'founder';
    quizScorePercent?: number;
    language: 'en' | 'ar';
    sessionHash: string;
  }): Promise<{ recorded: boolean; id: string }> {
    return requestJson('/api/academy/analytics/event', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getPlatformAcademyAnalytics(): Promise<any> {
    return requestJson('/api/platform-admin/academy-analytics', {
      method: 'GET',
      requireAuth: true,
    });
  },
};
