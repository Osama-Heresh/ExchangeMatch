import type { Language } from '../engine/i18n/types';

export type AcademyPathId =
  | 'money-and-crypto'
  | 'blockchain-and-wallets'
  | 'crypto-exchanges'
  | 'cex-vs-dex'
  | 'exchanges-vs-other-platforms'
  | 'token-launches-and-listings'
  | 'listing-costs-and-timelines'
  | 'risks-and-due-diligence';

export type AcademyDifficulty = 'beginner' | 'intermediate' | 'founder';
export type AcademyJourneyId = 'beginner' | 'founder';

export interface BilingualText {
  en: string;
  ar: string;
}

export interface AcademySourceReference {
  id: string;
  title: string;
  organization: string;
  url: string;
  category: 'official-docs' | 'protocol-spec' | 'regulatory-guidance' | 'security-standard';
}

export interface AcademyLessonExample {
  title: BilingualText;
  description: BilingualText;
  isIllustrativeOnly: boolean;
}

export interface AcademyLessonSection {
  heading: BilingualText;
  body: BilingualText;
  keyDistinction?: BilingualText;
}

export interface AcademyLesson {
  id: string;
  pathId: AcademyPathId;
  order: number;
  title: BilingualText;
  subtitle: BilingualText;
  summary: BilingualText;
  difficulty: AcademyDifficulty;
  estimatedMinutes: number;
  journeyTracks: AcademyJourneyId[];
  visualDiagramType?:
    | 'money-vs-crypto'
    | 'coin-vs-token'
    | 'wallet-custody'
    | 'orderbook-vs-amm'
    | 'platform-boundaries'
    | 'token-launch-lifecycle'
    | 'cost-structure'
    | 'scam-defense';
  sections: AcademyLessonSection[];
  practicalExample: AcademyLessonExample;
  keyTakeaways: BilingualText[];
  relatedGlossaryKeys: string[];
  // Editorial governance metadata
  editorialOwner: string;
  lastReviewedAt: string;
  reviewCycleDays: number;
  needsPeriodicReview: boolean;
  sources: AcademySourceReference[];
}

export interface AcademyPathway {
  id: AcademyPathId;
  number: number;
  title: BilingualText;
  shortTitle: BilingualText;
  description: BilingualText;
  audience: BilingualText;
  difficulty: AcademyDifficulty;
  estimatedMinutes: number;
  coreMisconceptionAddressed: BilingualText;
  topicTags: BilingualText[];
}

export interface AcademyGuidedStep {
  stepNumber: number;
  lessonId: string;
  pathId: AcademyPathId;
  goal: BilingualText;
}

export interface AcademyGuidedJourney {
  id: AcademyJourneyId;
  title: BilingualText;
  subtitle: BilingualText;
  targetAudience: BilingualText;
  outcomeSummary: BilingualText;
  steps: AcademyGuidedStep[];
  ctaLabel: BilingualText;
  ctaTarget: 'explorer' | 'find-exchange';
}

export interface CexDexComparisonRow {
  dimensionId: string;
  dimension: BilingualText;
  cexDetail: BilingualText;
  dexDetail: BilingualText;
  neutralTradeoffNote: BilingualText;
}

export interface TokenLaunchStage {
  stageNumber: number;
  id: string;
  title: BilingualText;
  requirementType: 'mandatory' | 'conditional' | 'optional';
  dependsOnStageIds: string[];
  whatHappens: BilingualText;
  whatDoesNotHappenAutomatically: BilingualText;
}

export interface ListingReadinessCheckItem {
  id: string;
  category:
    | 'legal'
    | 'technical'
    | 'security'
    | 'tokenomics'
    | 'liquidity'
    | 'documentation'
    | 'operations';
  title: BilingualText;
  description: BilingualText;
  whyExchangesAsk: BilingualText;
  recommendedEvidence: BilingualText;
}

export interface AcademyQuizOption {
  id: string;
  text: BilingualText;
  explanation: BilingualText;
}

export interface AcademyQuizQuestion {
  id: string;
  pathId: AcademyPathId;
  difficulty: AcademyDifficulty;
  question: BilingualText;
  options: AcademyQuizOption[];
  correctOptionId: string;
}

export interface AcademyGlossaryExtendedItem {
  key: string;
  termEn: string;
  termAr: string;
  abbreviation?: string;
  category: 'foundations' | 'wallets-chain' | 'exchanges-trading' | 'listing-readiness' | 'risk-security';
  definitionEn: string;
  definitionAr: string;
  exampleEn: string;
  exampleAr: string;
  relatedKeys: string[];
}

export type AcademyContextualConceptId =
  | 'cex'
  | 'liquidity'
  | 'listing'
  | 'undisclosed-fees'
  | 'suitability-score'
  | 'exchange-vs-cmc';

export interface AcademyContextualConcept {
  id: AcademyContextualConceptId;
  triggerLabel: BilingualText;
  title: BilingualText;
  conciseExplanation: BilingualText;
  importantCaution: BilingualText;
  targetPathId: AcademyPathId;
  targetLessonId: string;
}

export interface AcademyProgressState {
  visitedAtLeastOnce: boolean;
  selectedJourney: AcademyJourneyId;
  completedLessonIds: string[];
  startedPathIds: AcademyPathId[];
  quizAnswers: Record<string, { selectedOptionId: string; isCorrect: boolean; answeredAt: string }>;
  checklistCompletedIds: string[];
  earnedBadges: string[];
  dismissedWizardBanner: boolean;
  lastActivePathId: AcademyPathId;
  lastActiveLessonId: string;
  updatedAt: string;
}

export interface AcademyAssistantResponse {
  answer: string;
  difficultyAdapted: 'beginner' | 'experienced';
  referencedModules: Array<{
    pathId: AcademyPathId;
    lessonId: string;
    title: string;
  }>;
  uncertaintyNotes: string[];
  educationalDisclaimer: string;
  meta: {
    model: string;
    cached: boolean;
    generatedAt: string;
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
}

export type AcademyAnalyticsEventType =
  | 'academy_visit'
  | 'pathway_start'
  | 'lesson_complete'
  | 'quiz_complete'
  | 'assistant_query'
  | 'convert_to_explorer'
  | 'convert_to_find_exchange';

export interface AcademyAnalyticsEventPayload {
  eventType: AcademyAnalyticsEventType;
  pathId?: AcademyPathId;
  lessonId?: string;
  journeyId?: AcademyJourneyId;
  quizScorePercent?: number;
  language: Language;
  sessionHash: string;
}

export interface AcademyAnalyticsSummary {
  totalAcademyVisits: number;
  uniqueSessionsCount: number;
  totalPathwayStarts: number;
  totalLessonCompletions: number;
  totalQuizCompletions: number;
  averageQuizScorePercent: number;
  assistantQueriesCount: number;
  conversionsToExplorer: number;
  conversionsToFindExchange: number;
  topPathways: Array<{
    pathId: AcademyPathId;
    starts: number;
    completions: number;
  }>;
  recentEvents: Array<{
    eventType: AcademyAnalyticsEventType;
    pathId?: AcademyPathId;
    lessonId?: string;
    language: Language;
    timestamp: string;
  }>;
}
