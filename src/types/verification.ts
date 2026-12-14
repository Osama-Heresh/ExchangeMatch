export type VerificationStatus =
  | 'Verified Official'
  | 'Verified Independent'
  | 'Publicly Reported'
  | 'User Submitted'
  | 'Under Review'
  | 'Not Publicly Disclosed'
  | 'Not Verified'
  | 'Conflicting Information'
  | 'Outdated'
  | 'Not Applicable';

export type SourceCategory =
  | 'Official exchange website'
  | 'Official exchange documentation'
  | 'Official listing application page'
  | 'Official fee schedule'
  | 'Official announcements'
  | 'Regulatory authority'
  | 'Government registry'
  | 'Independent research provider'
  | 'Established industry publication'
  | 'Reputable market data provider'
  | 'Other';

export type SourceReliability =
  | 'Authoritative Primary'
  | 'Authoritative Regulatory'
  | 'Credible Independent'
  | 'Unverified Secondary'
  | 'Pending Assessment';

export type SourceRecordStatus =
  | 'Active'
  | 'Pending Review'
  | 'Superseded'
  | 'Disputed'
  | 'Archived';

export type FieldDomainCategory =
  | 'General'
  | 'Technical'
  | 'Listing'
  | 'Commercial'
  | 'Timeline'
  | 'Regulatory'
  | 'Security';

export type ProvenanceConfidenceLevel =
  | 'High'
  | 'Moderate'
  | 'Limited'
  | 'Insufficient evidence';

export type ReviewIntervalCategory =
  | 'official-website-contact'
  | 'supported-blockchains-networks'
  | 'listing-application-availability'
  | 'listing-fees'
  | 'application-requirements'
  | 'processing-times'
  | 'trading-pairs-markets'
  | 'regulatory-disclosures'
  | 'security-certifications';

export type OverduePolicy = 'mark-outdated' | 'flag-review';

export type ReviewPriority = 'Critical' | 'High' | 'Normal' | 'Pending Initial Review';

export interface ExchangeSource {
  sourceId: string;
  title: string;
  publisher: string;
  category: SourceCategory;
  url: string;
  publicationDate: string | null;
  dateAccessed: string;
  reliability: SourceReliability;
  relatedExchangeIds: string[];
  relatedAttributeKeys: string[];
  notes: string;
  reviewer: string | null;
  status: SourceRecordStatus;
  supersededBySourceId?: string | null;
}

export interface ExchangeFieldVerification {
  attributeKey: string;
  attributeLabel: string;
  domainCategory: FieldDomainCategory;
  scheduleCategory: ReviewIntervalCategory;
  currentValue: string;
  verificationStatus: VerificationStatus;
  sourceType: SourceCategory | 'Internal baseline catalog' | 'None';
  sourceId: string | null;
  sourceName: string;
  sourceUrl: string | null;
  dateCollected: string;
  dateLastVerified: string | null;
  verificationNotes: string;
  reviewer: string | null;
  confidenceLevel: ProvenanceConfidenceLevel;
  nextReviewDate: string | null;
  conflictingClaimNote?: string | null;
  isCustomField?: boolean;
}

export interface VerificationReview {
  exchangeId: string;
  attributeKey: string;
  newValue: string;
  newStatus: VerificationStatus;
  sourceId: string | null;
  verificationNotes: string;
  conflictingClaimNote?: string | null;
  reviewer: string;
  reason: string;
  confidenceLevel?: ProvenanceConfidenceLevel;
}

export interface VerificationHistory {
  historyId: string;
  exchangeId: string;
  attributeKey: string;
  attributeLabel: string;
  previousValue: string;
  newValue: string;
  previousStatus: VerificationStatus;
  newStatus: VerificationStatus;
  sourceId: string | null;
  sourceTitle: string;
  timestamp: string;
  reviewer: string;
  reason: string;
  storageNotice: string;
}

export interface CategoryCoverageStats {
  category: FieldDomainCategory;
  totalFields: number;
  applicableFields: number;
  verifiedCount: number;
  publiclyReportedCount: number;
  undisclosedCount: number;
  unverifiedOrPendingCount: number;
  outdatedCount: number;
  conflictingCount: number;
  coveragePercent: number;
}

export interface DataQualityAssessment {
  exchangeId: string;
  overallScore: number;
  sourceAuthorityScore: number; // 30% weight
  verificationCoverageScore: number; // 30% weight
  freshnessScore: number; // 20% weight
  completenessTraceabilityScore: number; // 20% weight
  reviewCompletionStatus: 'Fully Reviewed' | 'Partially Reviewed' | 'Unreviewed Baseline';
  categoryBreakdown: CategoryCoverageStats[];
  verifiedFieldCount: number;
  publiclyReportedFieldCount: number;
  unverifiedFieldCount: number;
  outdatedFieldCount: number;
  conflictingFieldCount: number;
  undisclosedFieldCount: number;
  notApplicableFieldCount: number;
  explanation: string;
  disclaimer: string;
}

export interface ReviewScheduleRule {
  category: ReviewIntervalCategory;
  label: string;
  intervalDays: number;
  notes: string;
}

export interface ReviewSchedule {
  overduePolicy: OverduePolicy;
  rules: ReviewScheduleRule[];
}

export interface FieldFreshnessEvaluation {
  effectiveStatus: VerificationStatus;
  isOverdue: boolean;
  daysOverdue: number;
  nextReviewDate: string | null;
  reviewPriority: ReviewPriority;
}

export type VerificationQueueCategory =
  | 'newly-submitted'
  | 'outdated-overdue'
  | 'conflicting-sources'
  | 'unverified-commercial'
  | 'unverified-timelines'
  | 'regulatory-scrutiny';

export interface VerificationQueueItem {
  queueId: string;
  exchangeId: string;
  exchangeName: string;
  venueCategory: 'CEX' | 'DEX' | 'NFT';
  attributeKey: string;
  attributeLabel: string;
  domainCategory: FieldDomainCategory;
  queueCategory: VerificationQueueCategory;
  effectiveStatus: VerificationStatus;
  daysOverdue: number;
  priority: ReviewPriority;
  reason: string;
}

export interface AdminDashboardSummary {
  totalVenues: number;
  cexCount: number;
  dexCount: number;
  nftCount: number;
  fullyReviewedRecords: number;
  partiallyReviewedRecords: number;
  unreviewedBaselineRecords: number;
  unverifiedFields: number;
  outdatedFields: number;
  conflictingRecords: number;
  sourcesAwaitingReview: number;
  recordsRequiringAttention: number;
  averageDataQualityScore: number;
}

export interface DevAdminSession {
  enabled: boolean;
  reviewerName: string;
  reviewerRole: 'Lead Data Reviewer' | 'Compliance Reviewer' | 'Technical Auditor';
}

export interface PersistedVerificationDataset {
  schemaVersion: '2.3';
  lastUpdatedAt: string;
  venueFields: Record<string, ExchangeFieldVerification[]>;
  sources: ExchangeSource[];
  history: VerificationHistory[];
  reviewSchedule: ReviewSchedule;
  adminSession: DevAdminSession;
}
