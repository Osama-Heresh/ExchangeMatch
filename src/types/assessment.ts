export type DigitalAssetCategory =
  | 'utility'
  | 'payment'
  | 'governance'
  | 'stablecoin'
  | 'security'
  | 'asset-backed'
  | 'gaming'
  | 'defi'
  | 'nft'
  | 'other';

export type BlockchainOption =
  | 'Ethereum'
  | 'Polygon'
  | 'BNB Chain'
  | 'Solana'
  | 'Tron'
  | 'Avalanche'
  | 'Arbitrum'
  | 'Optimism'
  | 'Base'
  | 'Other';

export type ProjectStage =
  | 'idea'
  | 'development'
  | 'contract-deployed'
  | 'token-launched'
  | 'dex-trading'
  | 'cex-listed'
  | 'seeking-additional';

export type BudgetRangeId =
  | 'under-5k'
  | '5k-10k'
  | '10k-25k'
  | '25k-50k'
  | '50k-100k'
  | '100k-250k'
  | '250k-500k'
  | 'above-500k'
  | 'tbd';

export type BudgetCostItem =
  | 'listing-fees'
  | 'initial-liquidity'
  | 'market-making'
  | 'security-audits'
  | 'legal-services'
  | 'marketing'
  | 'technical-integration';

export type GeographicRegion =
  | 'Global'
  | 'Middle East'
  | 'Europe'
  | 'Asia'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Specific countries';

export type FounderPriority =
  | 'lowest-cost'
  | 'lowest-total-cost'
  | 'fastest-listing'
  | 'shortest-time-to-trading'
  | 'highest-exposure'
  | 'strongest-credibility'
  | 'highest-liquidity'
  | 'regulatory-compatibility'
  | 'broadest-access'
  | 'balanced';

export interface ProjectAssessment {
  assessmentId: string;
  schemaVersion: '2.1';
  updatedAt: string;

  // A. Project Identity
  projectName: string;
  websiteUrl: string;
  whitepaperUrl: string;
  description: string;
  tokenTicker: string;

  // B. Digital Asset Category
  assetCategory: DigitalAssetCategory | '';
  customCategoryDetail: string;

  // C. Blockchain Compatibility
  blockchains: BlockchainOption[];
  otherBlockchainName: string;
  tokenStandards: string[];

  // D. Project Development Stage
  developmentStage: ProjectStage | '';

  // E. Financial Capacity
  budgetRange: BudgetRangeId | '';
  budgetIncludes: BudgetCostItem[];
  expensesAlreadyCovered: BudgetCostItem[];

  // F. Geographic Preferences
  regions: GeographicRegion[];
  specificCountries: string;

  // G. Founder Priorities
  selectedPriorities: FounderPriority[];
  primaryPriority: FounderPriority;
}

// Matching Engine Output Types (kept separate from ExchangeRecord)
export type HardFilterStatus =
  | 'eligible'
  | 'confirmed-incompatible'
  | 'potential-incompatible'
  | 'missing-info';

export type MatchBucket =
  | 'strong'
  | 'potential'
  | 'investigate'
  | 'not-suitable';

export type DataConfidenceLevel =
  | 'Officially verified'
  | 'Independently corroborated'
  | 'Publicly reported'
  | 'Estimated'
  | 'Outdated — reduced reliability'
  | 'Conflicting — review required'
  | 'Unknown';

export interface ScoringWeights {
  eligibilityCompatibility: number;
  financialAffordability: number;
  processingTime: number;
  marketExposure: number;
  liquidityIndicators: number;
  regulatoryGeographic: number;
  documentationReadiness: number;
}

export interface CriterionBreakdown {
  key: keyof ScoringWeights;
  label: string;
  weight: number; // Normalized 0-100 integer/float
  rawScore: number; // 0-100
  weightedContribution: number;
  rationale: string;
}

export interface ExchangeMatchResult {
  exchangeId: string;
  bucket: MatchBucket;
  hardFilterStatus: HardFilterStatus;
  compatibilityScore: number; // 0-100
  matchingChains: string[];
  matchingStandards: string[];
  eligibilityLabel: string;
  financialSuitability: string;
  processingTimeInfo: string;
  dataConfidence: DataConfidenceLevel;
  confidenceDetails: {
    architecture: DataConfidenceLevel;
    commercialTerms: DataConfidenceLevel;
    regulatory: DataConfidenceLevel;
  };
  reasonsForMatch: string[];
  potentialObstacles: string[];
  missingInformation: string[];
  explanation: string;
  criteriaBreakdown: CriterionBreakdown[];
  // Phase 2.2 Cost & Timeline summaries
  costAvailability: string;
  estimatedCostRange: string;
  timelineAvailability: string;
  estimatedTimelineRange: string;
  // Phase 2.3 Data Quality & Provenance summaries (distinct from compatibilityScore)
  dataQualityScore: number;
  dataQualityExplanation: string;
  provenanceAlerts: string[];
}

export interface AssessmentMatchingSummary {
  assessment: ProjectAssessment;
  normalizedWeights: ScoringWeights;
  results: ExchangeMatchResult[];
  counts: {
    strong: number;
    potential: number;
    investigate: number;
    notSuitable: number;
    compatibleTotal: number;
  };
  mainObstacles: string[];
  suggestedNextSteps: string[];
  requiresLegalReview: boolean;
}

export interface PersistedAssessmentSession {
  assessment: ProjectAssessment;
  currentStep: number;
  hasCompletedAssessment: boolean;
  shortlistedIds: string[];
}
