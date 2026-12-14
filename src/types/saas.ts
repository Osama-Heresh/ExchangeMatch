import type { AiStrategyReport, AiTaskKind, PersistedPrepPlanSession } from './ai.ts';
import type { ProjectAssessment } from './assessment.ts';
import type { CostCalculationInput, TimelineCalculationInput } from './intelligence.ts';

export type OrganizationRole = 'Owner' | 'Admin' | 'Analyst' | 'Member' | 'Viewer';

export type PlatformRole =
  | 'Platform Owner'
  | 'Platform Administrator'
  | 'Verification Reviewer'
  | 'Data Analyst'
  | 'Support Agent';

export interface UserPrivacyPreferences {
  analyticsOptIn: boolean;
  productUpdatesOptIn: boolean;
  acceptedTermsVersion: string;
  acceptedPrivacyVersion: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  companyOrProjectName: string;
  roleTitle: string;
  countryOrRegion: string;
  accountType: 'individual' | 'organization';
  onboardingCompleted: boolean;
  onboardingSkipped: boolean;
  defaultOrgId: string | null;
  privacyPreferences: UserPrivacyPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  orgId: string;
  name: string;
  slug: string;
  type: 'Personal Workspace' | 'Team Organization';
  ownerUid: string;
  industryFocus: string;
  primaryRegion: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  uid: string;
  orgId: string;
  email: string;
  displayName: string;
  role: OrganizationRole;
  status: 'active' | 'removed';
  invitedByUid: string | null;
  joinedAt: string;
  updatedAt: string;
}

export interface OrganizationSummary {
  organization: Organization;
  myRole: OrganizationRole;
  memberCount: number;
  projectCount: number;
}

export type InvitationStatus = 'pending' | 'accepted' | 'rejected' | 'canceled' | 'expired';

export interface OrganizationInvitation {
  invitationId: string;
  orgId: string;
  orgName: string;
  invitedEmail: string;
  role: OrganizationRole;
  tokenHash: string;
  status: InvitationStatus;
  invitedByUid: string;
  invitedByName: string;
  emailDeliveryStatus: 'not-configured' | 'sent' | 'manual-link';
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  acceptedByUid: string | null;
}

export type WorkspaceProjectStatus = 'active' | 'archived';

export interface WorkspaceProject {
  projectId: string;
  orgId: string;
  name: string;
  tokenSymbol: string;
  assetCategory: string;
  developmentStage: string;
  description: string;
  status: WorkspaceProjectStatus;
  ownerUid: string;
  assessment: ProjectAssessment | null;
  assessmentStep: number;
  hasCompletedAssessment: boolean;
  shortlistedIds: string[];
  compareIds: string[];
  costInput: CostCalculationInput | null;
  timelineInput: TimelineCalculationInput | null;
  prepPlanSession: PersistedPrepPlanSession | null;
  strategyReports: AiStrategyReport[];
  tags: string[];
  fingerprintHash?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectComment {
  commentId: string;
  orgId: string;
  projectId: string;
  authorUid: string;
  authorName: string;
  authorEmail: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectActivityItem {
  activityId: string;
  orgId: string;
  projectId: string;
  actorUid: string;
  actorName: string;
  actionType:
    | 'project_created'
    | 'project_updated'
    | 'project_archived'
    | 'project_reopened'
    | 'project_duplicated'
    | 'assessment_updated'
    | 'shortlist_updated'
    | 'cost_updated'
    | 'timeline_updated'
    | 'prep_plan_saved'
    | 'strategy_report_saved'
    | 'document_uploaded'
    | 'document_archived'
    | 'comment_added'
    | 'local_migrated';
  summary: string;
  createdAt: string;
}

export type WorkspaceDocumentCategory =
  | 'whitepaper'
  | 'tokenomics'
  | 'legal'
  | 'audit'
  | 'exchange-submission'
  | 'other';

export interface WorkspaceDocumentRecord {
  docId: string;
  orgId: string;
  projectId: string;
  fileName: string;
  safeStoragePath: string;
  mimeType: string;
  sizeBytes: number;
  category: WorkspaceDocumentCategory;
  uploadedByUid: string;
  uploadedByName: string;
  status: 'uploaded' | 'archived';
  createdAt: string;
}

export interface PlatformAuditLog {
  logId: string;
  actorUid: string;
  actorEmail: string;
  actorPlatformRole: PlatformRole;
  action: string;
  targetType:
    | 'venue_field'
    | 'source'
    | 'schedule'
    | 'platform_role'
    | 'ai_extraction'
    | 'subscription'
    | 'plan_catalog'
    | 'invoice'
    | 'refund'
    | 'tax_config';
  targetId: string;
  details: string;
  createdAt: string;
}

export interface AiUsageRecord {
  usageId: string;
  uid: string | null;
  orgId: string | null;
  projectId: string | null;
  taskKind: AiTaskKind;
  model: string;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  cached: boolean;
  status: 'success' | 'error' | 'rate_limited';
  createdAt: string;
}

export type MigrationConflictMode = 'skip' | 'overwrite' | 'copy';

export interface LocalStorageSnapshot {
  assessmentSession: {
    hasData: boolean;
    projectName: string;
    hasCompletedAssessment: boolean;
    shortlistedCount: number;
    fingerprintHash: string;
    raw: unknown;
  } | null;
  intelligenceSession: {
    hasData: boolean;
    exchangeId: string;
    fingerprintHash: string;
    raw: unknown;
  } | null;
  prepPlanSession: {
    hasData: boolean;
    planId: string;
    exchangeName: string;
    fingerprintHash: string;
    raw: unknown;
  } | null;
  strategyReports: {
    count: number;
    items: Array<{
      reportId: string;
      projectName: string;
      fingerprintHash: string;
      raw: unknown;
    }>;
  };
  verificationCustomChanges: {
    hasData: boolean;
    sourcesCount: number;
    historyCount: number;
    fingerprintHash: string;
    raw: unknown;
  } | null;
  totalItemsDetected: number;
}

export interface LocalMigrationItemResult {
  itemType: 'assessment' | 'intelligence' | 'prep_plan' | 'strategy_report' | 'verification_dataset';
  label: string;
  status: 'migrated' | 'skipped_duplicate' | 'requires_attention' | 'error';
  detail: string;
  targetId?: string;
}

export interface LocalMigrationSummary {
  orgId: string;
  targetProjectId: string | null;
  conflictMode: MigrationConflictMode;
  detectedCount: number;
  migratedCount: number;
  skippedCount: number;
  attentionCount: number;
  errorCount: number;
  results: LocalMigrationItemResult[];
  completedAt: string;
}

export interface AccountBootstrapResponse {
  configured: boolean;
  authenticated: boolean;
  user: UserProfile | null;
  platformRole: PlatformRole | null;
  organizations: OrganizationSummary[];
  pendingInvitations: OrganizationInvitation[];
  firebaseAdminStatus: {
    configured: boolean;
    authReady: boolean;
    firestoreReady: boolean;
    storageReady: boolean;
    projectId: string | null;
  };
}
