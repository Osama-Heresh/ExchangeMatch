import type { VerificationStatus } from './verification.ts';

export type AiTaskKind =
  | 'assistant'
  | 'explain-match'
  | 'preparation-plan'
  | 'analyze-document'
  | 'detect-conflicts'
  | 'explain-cost-timeline'
  | 'strategy-report';

export interface AiCitationRef {
  sourceId: string;
  sourceTitle: string;
  exchangeId?: string;
  attributeKey?: string;
  verificationStatus?: string;
  note?: string;
}

export interface AiValidationReport {
  groundingPassed: boolean;
  removedUnsupportedClaimsCount: number;
  strippedCitationsCount: number;
  unverifiedClaimsFlagged: string[];
  warnings: string[];
  injectionSignalsDetected: boolean;
}

export interface AiResponseMeta {
  model: string;
  cached: boolean;
  generatedAt: string;
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  validation: AiValidationReport;
}

export interface AiUsageSnapshot {
  configured: boolean;
  activeModel: string;
  totalRequests: number;
  cachedHits: number;
  rateLimitedRequests: number;
  failedRequests: number;
  totalPromptTokens: number;
  totalOutputTokens: number;
  rateLimitWindowSeconds: number;
  rateLimitMaxRequests: number;
}

// 1. Intelligence Assistant
export interface AiAssistantAnswer {
  directAnswer: string;
  supportingEvidence: string[];
  verifiedInformation: string[];
  estimatedInformation: string[];
  unknownOrUndisclosed: string[];
  risksAndLimitations: string[];
  recommendedNextSteps: string[];
  citations: AiCitationRef[];
  insufficientEvidence: boolean;
  meta: AiResponseMeta;
}

// 2. Match Explanation
export interface AiMatchExplanation {
  exchangeId: string;
  exchangeName: string;
  deterministicScore: number;
  deterministicBucket: string;
  matchSummary: string;
  blockchainAlignment: string;
  tokenStandardSupport: string;
  assetCategoryConsiderations: string;
  stageReadiness: string;
  budgetComparison: string;
  timelineOverview: string;
  undisclosedFacts: string[];
  missingEvidence: string[];
  nextSteps: string[];
  citations: AiCitationRef[];
  meta: AiResponseMeta;
}

// 3. Listing Preparation Advisor
export type PrepRequirementClassification =
  | 'Confirmed exchange requirement'
  | 'Recommended industry preparation'
  | 'Potential requirement requiring confirmation'
  | 'Not applicable'
  | 'Unknown';

export interface PrepChecklistItem {
  itemId: string;
  category:
    | 'Project Documentation'
    | 'Technical Preparation'
    | 'Commercial Preparation'
    | 'Compliance Preparation';
  title: string;
  classification: PrepRequirementClassification;
  rationale: string;
  relatedSourceId?: string | null;
}

export interface PrepActionTask {
  taskId: string;
  order: number;
  task: string;
  reason: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  responsibleParty: string;
  dependencies: string[];
  relatedSourceId?: string | null;
  relatedSourceTitle?: string;
}

export interface AiPreparationPlan {
  planId: string;
  exchangeId: string;
  exchangeName: string;
  projectName: string;
  overview: string;
  checklist: PrepChecklistItem[];
  actionPlan: PrepActionTask[];
  unknownOrDisputedNotes: string[];
  citations: AiCitationRef[];
  meta: AiResponseMeta;
}

export interface PersistedPrepPlanSession {
  activePlan: AiPreparationPlan | null;
  completedTaskIds: string[];
  completedChecklistIds: string[];
}

// 4. Admin Documentation Analyzer
export type CandidateSuggestedClassification =
  | 'Publicly Reported'
  | 'User Submitted'
  | 'Under Review'
  | 'Not Publicly Disclosed'
  | 'Conflicting Information';

export interface AiExtractedCandidate {
  candidateId: string;
  attributeKey: string;
  fieldName: string;
  extractedValue: string;
  supportingQuotation: string;
  sourceDocument: string;
  sectionOrPage: string;
  confidenceLevel: 'High' | 'Moderate' | 'Limited';
  potentialAmbiguity: string;
  suggestedClassification: CandidateSuggestedClassification;
  reviewDecision?:
    | 'pending'
    | 'accepted-user-submitted'
    | 'sent-for-verification'
    | 'rejected'
    | 'evidence-requested';
}

export interface AiDocumentAnalysisResult {
  exchangeId: string;
  exchangeName: string;
  documentName: string;
  documentSummary: string;
  candidates: AiExtractedCandidate[];
  unaddressedGaps: string[];
  injectionAlert: string | null;
  meta: AiResponseMeta;
}

// 5. Conflict & Change Detection
export interface AiConflictDetectionItem {
  conflictId: string;
  attributeKey: string;
  fieldLabel: string;
  existingRecordedValue: string;
  existingStatus: VerificationStatus;
  newCandidateValue: string;
  existingEvidence: string;
  candidateEvidence: string;
  differenceNature:
    | 'Value mismatch'
    | 'Newly expanded capability'
    | 'Fee/commercial discrepancy'
    | 'Timeline contradiction'
    | 'Policy/URL change'
    | 'Consistent / no material conflict';
  isConflict: boolean;
  implications: string;
  suggestedAction:
    | 'Flag Conflicting Information for senior review'
    | 'Create candidate update (User Submitted)'
    | 'Request additional primary evidence'
    | 'No change required';
  resolutionStatus?: 'pending' | 'flagged-conflict' | 'queued-review' | 'dismissed';
}

export interface AiConflictAnalysisResult {
  exchangeId: string;
  exchangeName: string;
  summary: string;
  findings: AiConflictDetectionItem[];
  meta: AiResponseMeta;
}

// 6. Cost & Timeline Explanation
export interface AiCostTimelineExplanation {
  focus: 'cost' | 'timeline';
  exchangeId: string;
  exchangeName: string;
  question: string;
  directExplanation: string;
  verifiedVsEstimatedBreakdown: {
    verifiedFacts: string[];
    publiclyReportedFacts: string[];
    thirdPartyOrUserEstimates: string[];
    illustrativeBenchmarks: string[];
    undisclosedItems: string[];
  };
  optimizationOrAccelerationNotes: string[];
  riskWarnings: string[];
  citations: AiCitationRef[];
  meta: AiResponseMeta;
}

// 7. Personalized Listing Strategy Report
export type StrategyApproach =
  | 'lowest-cost'
  | 'fastest-launch'
  | 'balanced'
  | 'cex-focused'
  | 'dex-first'
  | 'nft-marketplace'
  | 'gradual-expansion';

export interface AiStrategyReport {
  reportId: string;
  createdAt: string;
  projectName: string;
  strategyApproach: StrategyApproach;
  selectedExchangeIds: string[];
  executiveSummary: string;
  projectOverview: string;
  recommendedShortlist: {
    exchangeId: string;
    exchangeName: string;
    roleInStrategy: string;
    compatibilityScore: number;
    dataQualityScore: number;
    rationale: string;
  }[];
  compatibilityAnalysis: string;
  costComparison: string;
  timelineComparison: string;
  documentationReadiness: string;
  mainObstacles: string[];
  riskAndUncertaintyAssessment: string;
  recommendedListingStrategy: string;
  actionPlan: {
    phase: string;
    task: string;
    owner: string;
    notes: string;
  }[];
  sourcesAndVerificationStatus: {
    exchangeName: string;
    dataQualityScore: number;
    statusSummary: string;
    keyUnknowns: string[];
  }[];
  citations: AiCitationRef[];
  disclaimer: string;
  meta: AiResponseMeta;
}

export interface GroundingContextBundle {
  taskKind: AiTaskKind;
  validExchangeIds: string[];
  validSourceIds: string[];
  lockedDeterministicFacts: {
    compatibilityScores?: Record<string, number>;
    dataQualityScores?: Record<string, number>;
    undisclosedFeeExchangeIds?: string[];
    undisclosedTimelineExchangeIds?: string[];
    venueCurrentFieldValues?: Record<string, Record<string, string>>;
  };
  contextJson: string;
}
