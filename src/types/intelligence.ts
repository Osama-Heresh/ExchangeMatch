import { VenueCategory } from './exchange';

export type CurrencyCode = 'USD';

export type ConfidenceLevel =
  | 'High'
  | 'Moderate'
  | 'Limited'
  | 'Insufficient evidence';

export type CostVerificationStatus =
  | 'Verified official fee'
  | 'Publicly reported fee'
  | 'Third-party estimate'
  | 'User-provided estimate'
  | 'Not publicly disclosed'
  | 'Not applicable';

export type TimelineVerificationStatus =
  | 'Officially published timeline'
  | 'Verified historical timeline'
  | 'Industry-informed estimate'
  | 'User-provided estimate'
  | 'Unknown / not disclosed';

export interface DataSource {
  sourceName: string;
  sourceUrl?: string;
  dateCollected: string;
  lastVerifiedDate: string;
}

export type CostCategoryId =
  | 'exchange-listing-fee'
  | 'legal-regulatory'
  | 'security-audit'
  | 'tokenomics-docs'
  | 'blockchain-integration'
  | 'market-making'
  | 'liquidity-provision'
  | 'marketing-launch'
  | 'operational-other';

export type CostClassificationGroup =
  | 'mandatory'
  | 'recommended'
  | 'optional'
  | 'capital';

export interface CostComponent {
  id: CostCategoryId;
  label: string;
  group: CostClassificationGroup;
  minAmount: number | null;
  maxAmount: number | null;
  expectedAmount: number | null;
  currency: CurrencyCode;
  status: CostVerificationStatus;
  confidence: ConfidenceLevel;
  source: DataSource;
  notes: string;
  isApplicable: boolean;
}

export interface ListingCostRecord {
  exchangeId: string;
  venueType: VenueCategory;
  currency: CurrencyCode;
  overallStatus: CostVerificationStatus;
  overallConfidence: ConfidenceLevel;
  dateCollected: string;
  lastVerifiedDate: string;
  source: DataSource;
  summaryNote: string;
  components: CostComponent[];
}

export type TimelineStageId =
  | 'project-preparation'
  | 'application-submission'
  | 'initial-review'
  | 'due-diligence'
  | 'legal-regulatory-review'
  | 'technical-integration'
  | 'final-approval'
  | 'pair-configuration'
  | 'trading-launch';

export type TimelineControlOwner = 'exchange' | 'project' | 'external';

export type TimeUnit = 'calendar-days' | 'business-days';

export interface TimelineStage {
  id: TimelineStageId;
  order: number;
  label: string;
  owner: TimelineControlOwner;
  minDays: number | null;
  maxDays: number | null;
  expectedDays: number | null;
  unit: TimeUnit;
  verificationStatus: TimelineVerificationStatus;
  confidence: ConfidenceLevel;
  source: DataSource;
  dependencies: TimelineStageId[];
  overlapsWith: TimelineStageId[];
  possibleDelays: string[];
  isApplicable: boolean;
  notes: string;
}

export interface ListingTimelineRecord {
  exchangeId: string;
  venueType: VenueCategory;
  overallStatus: TimelineVerificationStatus;
  overallConfidence: ConfidenceLevel;
  dateCollected: string;
  lastVerifiedDate: string;
  source: DataSource;
  summaryNote: string;
  stages: TimelineStage[];
}

export interface CostUserOverride {
  minAmount: number | null;
  maxAmount: number | null;
}

export interface LaunchRequirementsConfig {
  includeLegal: boolean;
  includeAudits: boolean;
  includeDocs: boolean;
  includeIntegration: boolean;
  includeMarketMaking: boolean;
  includeLiquidity: boolean;
  includeMarketing: boolean;
  includeOperational: boolean;
}

export interface CostCalculationInput {
  exchangeId: string;
  useProjectAssessment: boolean;
  includeIllustrativePrep: boolean;
  customBudgetUsd: number | null;
  launchRequirements: LaunchRequirementsConfig;
  userOverrides: Partial<Record<CostCategoryId, CostUserOverride>>;
}

export interface EvaluatedCostComponent extends CostComponent {
  effectiveStatus: CostVerificationStatus;
  effectiveMin: number | null;
  effectiveMax: number | null;
  effectiveExpected: number | null;
  isUserEntered: boolean;
  isCoveredSeparately: boolean;
}

export interface CostCalculationResult {
  exchangeId: string;
  currency: CurrencyCode;
  components: EvaluatedCostComponent[];
  // Service & Preparation Expenses (excludes liquidity & market-making capital)
  hasSufficientExpenseData: boolean;
  insufficientDataReason: string | null;
  minEstimatedExpense: number | null;
  maxEstimatedExpense: number | null;
  expectedPlanningExpense: number | null;
  verifiedSubtotal: { min: number; max: number };
  estimatedSubtotal: { min: number; max: number };
  userEnteredSubtotal: { min: number; max: number };
  unknownExpenseCount: number;
  unknownExpenseLabels: string[];
  // Capital Requirements (strictly separate from service fees)
  capitalRequirements: {
    minCapital: number | null;
    maxCapital: number | null;
    unknownCapitalCount: number;
    items: EvaluatedCostComponent[];
  };
  // Budget comparison
  budgetAvailableUsd: number | null;
  budgetComparisonLabel: string;
  budgetRemainingMin: number | null;
  budgetRemainingMax: number | null;
  dataAvailabilityLabel: string;
  confidence: ConfidenceLevel;
}

export interface TimelineStageOverride {
  minDays: number | null;
  maxDays: number | null;
}

export interface TimelineCalculationInput {
  exchangeId: string;
  displayUnit: TimeUnit;
  useProjectAssessment: boolean;
  useIllustrativeEstimates: boolean;
  stageOverrides: Partial<Record<TimelineStageId, TimelineStageOverride>>;
}

export interface EvaluatedTimelineStage extends TimelineStage {
  effectiveStatus: TimelineVerificationStatus;
  effectiveMinDays: number | null;
  effectiveMaxDays: number | null;
  effectiveExpectedDays: number | null;
  earliestStartMin: number | null;
  earliestFinishMin: number | null;
  earliestStartMax: number | null;
  earliestFinishMax: number | null;
  isUserEntered: boolean;
  isCriticalPath: boolean;
}

export interface TimelineCalculationResult {
  exchangeId: string;
  displayUnit: TimeUnit;
  stages: EvaluatedTimelineStage[];
  hasSufficientTimelineData: boolean;
  insufficientDataReason: string | null;
  isIllustrativeOnly: boolean;
  earliestLaunchDays: number | null;
  expectedRangeMinDays: number | null;
  expectedRangeMaxDays: number | null;
  potentialDelayedDays: number | null;
  naiveSequentialMinDays: number | null;
  naiveSequentialMaxDays: number | null;
  overlapSavedMaxDays: number | null;
  unknownStageCount: number;
  unknownExchangeControlledCount: number;
  ownershipBreakdown: {
    exchange: { min: number | null; max: number | null; unknownCount: number };
    project: { min: number | null; max: number | null; unknownCount: number };
    external: { min: number | null; max: number | null; unknownCount: number };
  };
  criticalDependencies: string[];
  mainDelayCauses: string[];
  availabilityLabel: string;
  confidence: ConfidenceLevel;
}

export interface PersistedIntelligenceSession {
  schemaVersion: '2.2';
  selectedCostExchangeId: string;
  selectedTimelineExchangeId: string;
  costInput: CostCalculationInput;
  timelineInput: TimelineCalculationInput;
  intelligenceCompareIds: string[];
}
