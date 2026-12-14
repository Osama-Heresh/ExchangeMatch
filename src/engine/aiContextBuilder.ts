import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges.ts';
import { getListingCostRecord, getListingTimelineRecord } from '../data/costTimelineRecords.ts';
import { calculateListingCosts } from './costCalculator.ts';
import { runMatchingAssessment } from './matchingEngine.ts';
import { calculateListingTimeline } from './timelineCalculator.ts';
import { calculateVenueDataQuality, evaluateFieldFreshness } from './verificationEngine.ts';
import type { ProjectAssessment, ExchangeMatchResult } from '../types/assessment.ts';
import type { ExchangeRecord } from '../types/exchange.ts';
import type {
  CostCalculationInput,
  CostCalculationResult,
  TimelineCalculationInput,
  TimelineCalculationResult,
} from '../types/intelligence.ts';
import type { PersistedVerificationDataset } from '../types/verification.ts';
import type { AiTaskKind, GroundingContextBundle, StrategyApproach } from '../types/ai.ts';

function buildVenueContextSummary(
  exchange: ExchangeRecord,
  dataset: PersistedVerificationDataset,
  assessment?: ProjectAssessment | null,
  matchResult?: ExchangeMatchResult | null
) {
  const fields = dataset.venueFields[exchange.id] ?? [];
  const quality = calculateVenueDataQuality(exchange.id, dataset);
  const costRecord = getListingCostRecord(exchange.id);
  const timelineRecord = getListingTimelineRecord(exchange.id);

  const keyFields = fields.map((f) => {
    const freshness = evaluateFieldFreshness(f, dataset.reviewSchedule);
    return {
      key: f.attributeKey,
      label: f.attributeLabel,
      domain: f.domainCategory,
      value: f.currentValue,
      status: freshness.effectiveStatus,
      sourceId: f.sourceId,
      sourceName: f.sourceName,
      sourceUrl: f.sourceUrl,
      dateLastVerified: f.dateLastVerified,
      notes: f.verificationNotes,
      conflictingClaimNote: f.conflictingClaimNote ?? undefined,
    };
  });

  const relatedSources = dataset.sources
    .filter((s) => s.relatedExchangeIds.includes(exchange.id))
    .map((s) => ({
      sourceId: s.sourceId,
      title: s.title,
      publisher: s.publisher,
      category: s.category,
      url: s.url,
      reliability: s.reliability,
      status: s.status,
    }));

  const defaultCost = calculateListingCosts(
    {
      exchangeId: exchange.id,
      useProjectAssessment: Boolean(assessment),
      includeIllustrativePrep: false,
      customBudgetUsd: null,
      launchRequirements: {
        includeLegal: true,
        includeAudits: true,
        includeDocs: true,
        includeIntegration: true,
        includeMarketMaking: true,
        includeLiquidity: true,
        includeMarketing: false,
        includeOperational: false,
      },
      userOverrides: {},
    },
    assessment,
    dataset
  );

  const defaultTimeline = calculateListingTimeline(
    {
      exchangeId: exchange.id,
      displayUnit: 'calendar-days',
      useProjectAssessment: Boolean(assessment),
      useIllustrativeEstimates: false,
      stageOverrides: {},
    },
    assessment,
    dataset
  );

  return {
    exchange: {
      id: exchange.id,
      name: exchange.name,
      category: exchange.category,
      categoryLabel: getCategoryLabel(exchange.category),
      officialDomain: exchange.officialDomain,
      hqLocation: exchange.hqLocation,
      custodyModel: exchange.custodyModel,
      settlementLayer: exchange.settlementLayer,
      supportedChains: exchange.supportedChains,
      tokenStandards: exchange.tokenStandards,
      fiatSupport: exchange.fiatSupport,
      kycModel: exchange.kycModel,
      apiAccess: exchange.apiAccess,
      listingFeeDisclosure: exchange.listingFee,
      acceptanceStatusDisclosure: exchange.acceptanceStatus,
      processingTimeDisclosure: exchange.processingTime,
      regulatoryStatusDisclosure: exchange.regulatoryStatus,
      disclosureNote: exchange.disclosureNote,
    },
    dataQuality: {
      overallScore: quality.overallScore,
      reviewCompletionStatus: quality.reviewCompletionStatus,
      verifiedCount: quality.verifiedFieldCount,
      publiclyReportedCount: quality.publiclyReportedFieldCount,
      undisclosedCount: quality.undisclosedFieldCount,
      unverifiedCount: quality.unverifiedFieldCount,
      outdatedCount: quality.outdatedFieldCount,
      conflictingCount: quality.conflictingFieldCount,
    },
    fieldProvenance: keyFields,
    sources: relatedSources,
    costSummary: {
      overallStatus: costRecord?.overallStatus ?? 'Not publicly disclosed',
      availabilityLabel: defaultCost.dataAvailabilityLabel,
      minKnownExpensesUsd: defaultCost.minEstimatedExpense,
      maxKnownExpensesUsd: defaultCost.maxEstimatedExpense,
      unknownExpenseLabels: defaultCost.unknownExpenseLabels,
      liquidityCapitalRangeUsd: [
        defaultCost.capitalRequirements.minCapital,
        defaultCost.capitalRequirements.maxCapital,
      ],
    },
    timelineSummary: {
      overallStatus: timelineRecord?.overallStatus ?? 'Unknown / not disclosed',
      availabilityLabel: defaultTimeline.availabilityLabel,
      earliestLaunchDays: defaultTimeline.earliestLaunchDays,
      potentialDelayedDays: defaultTimeline.potentialDelayedDays,
      unknownStageCount: defaultTimeline.unknownStageCount,
    },
    deterministicMatch: matchResult
      ? {
          compatibilityScore: matchResult.compatibilityScore,
          bucket: matchResult.bucket,
          hardFilterStatus: matchResult.hardFilterStatus,
          matchingChains: matchResult.matchingChains,
          matchingStandards: matchResult.matchingStandards,
          reasonsForMatch: matchResult.reasonsForMatch,
          potentialObstacles: matchResult.potentialObstacles,
          missingInformation: matchResult.missingInformation,
          dataConfidence: matchResult.dataConfidence,
          provenanceAlerts: matchResult.provenanceAlerts,
        }
      : null,
  };
}

function collectValidIds(
  exchanges: ExchangeRecord[],
  dataset: PersistedVerificationDataset
): { validExchangeIds: string[]; validSourceIds: string[] } {
  const validExchangeIds = exchanges.map((e) => e.id);
  const validSourceIds = dataset.sources
    .filter((s) => s.relatedExchangeIds.some((id) => validExchangeIds.includes(id)))
    .map((s) => s.sourceId);
  return { validExchangeIds, validSourceIds };
}

export function buildAssistantContextBundle(params: {
  dataset: PersistedVerificationDataset;
  assessment?: ProjectAssessment | null;
  hasCompletedAssessment?: boolean;
  selectedExchangeId?: string | null;
}): GroundingContextBundle {
  const { dataset, assessment, hasCompletedAssessment, selectedExchangeId } = params;
  const matching =
    assessment && hasCompletedAssessment
      ? runMatchingAssessment(assessment, dataset)
      : null;

  // If a specific venue is focused, include full detail for it plus compact catalog overview for all 21 venues
  const focusedExchange = selectedExchangeId ? getExchangeById(selectedExchangeId) : undefined;
  const focusedDetail = focusedExchange
    ? buildVenueContextSummary(
        focusedExchange,
        dataset,
        assessment,
        matching?.results.find((r) => r.exchangeId === focusedExchange.id)
      )
    : null;

  const catalogOverview = EXCHANGES.map((ex) => {
    const match = matching?.results.find((r) => r.exchangeId === ex.id);
    const quality = calculateVenueDataQuality(ex.id, dataset);
    const costRecord = getListingCostRecord(ex.id);
    const timelineRecord = getListingTimelineRecord(ex.id);
    const src = dataset.sources.find((s) => s.relatedExchangeIds.includes(ex.id));
    return {
      id: ex.id,
      name: ex.name,
      category: ex.category,
      custodyModel: ex.custodyModel,
      supportedChains: ex.supportedChains,
      tokenStandards: ex.tokenStandards,
      fiatSupport: ex.fiatSupport,
      listingFee: ex.listingFee,
      processingTime: ex.processingTime,
      regulatoryStatus: ex.regulatoryStatus,
      costOverallStatus: costRecord?.overallStatus ?? 'Not publicly disclosed',
      timelineOverallStatus: timelineRecord?.overallStatus ?? 'Unknown / not disclosed',
      dataQualityScore: quality.overallScore,
      primarySourceId: src?.sourceId ?? null,
      primarySourceTitle: src?.title ?? null,
      matchScore: match?.compatibilityScore ?? null,
      matchBucket: match?.bucket ?? null,
    };
  });

  const compatMap: Record<string, number> = {};
  const qualityMap: Record<string, number> = {};
  const undisclosedFees: string[] = [];
  const undisclosedTimelines: string[] = [];

  for (const row of catalogOverview) {
    if (row.matchScore !== null) compatMap[row.id] = row.matchScore;
    qualityMap[row.id] = row.dataQualityScore;
    if (row.listingFee === 'Not publicly disclosed' || row.listingFee === 'Not verified') {
      undisclosedFees.push(row.id);
    }
    if (
      row.processingTime === 'Not publicly disclosed' ||
      row.processingTime === 'Not verified'
    ) {
      undisclosedTimelines.push(row.id);
    }
  }

  return {
    taskKind: 'assistant',
    validExchangeIds: EXCHANGES.map((e) => e.id),
    validSourceIds: dataset.sources.map((s) => s.sourceId),
    lockedDeterministicFacts: {
      compatibilityScores: compatMap,
      dataQualityScores: qualityMap,
      undisclosedFeeExchangeIds: undisclosedFees,
      undisclosedTimelineExchangeIds: undisclosedTimelines,
    },
    contextJson: JSON.stringify({
      projectAssessment: assessment && hasCompletedAssessment ? assessment : null,
      matchingSummaryOverview: matching
        ? {
            counts: matching.counts,
            requiresLegalReview: matching.requiresLegalReview,
            mainObstacles: matching.mainObstacles,
          }
        : null,
      focusedExchangeDetail: focusedDetail,
      all21VenuesCatalog: catalogOverview,
    }),
  };
}

export function buildMatchExplanationContextBundle(params: {
  exchangeId: string;
  assessment: ProjectAssessment;
  matchResult: ExchangeMatchResult;
  dataset: PersistedVerificationDataset;
}): GroundingContextBundle {
  const ex = getExchangeById(params.exchangeId) ?? EXCHANGES[0];
  const detail = buildVenueContextSummary(ex, params.dataset, params.assessment, params.matchResult);
  const { validExchangeIds, validSourceIds } = collectValidIds([ex], params.dataset);

  return {
    taskKind: 'explain-match',
    validExchangeIds,
    validSourceIds,
    lockedDeterministicFacts: {
      compatibilityScores: { [ex.id]: params.matchResult.compatibilityScore },
      dataQualityScores: { [ex.id]: params.matchResult.dataQualityScore },
      undisclosedFeeExchangeIds:
        ex.listingFee === 'Not publicly disclosed' ? [ex.id] : [],
      undisclosedTimelineExchangeIds:
        ex.processingTime === 'Not publicly disclosed' ? [ex.id] : [],
    },
    contextJson: JSON.stringify({
      projectAssessment: params.assessment,
      matchResult: params.matchResult,
      venueDetail: detail,
    }),
  };
}

export function buildPreparationPlanContextBundle(params: {
  exchangeId: string;
  assessment?: ProjectAssessment | null;
  hasCompletedAssessment?: boolean;
  dataset: PersistedVerificationDataset;
}): GroundingContextBundle {
  const ex = getExchangeById(params.exchangeId) ?? EXCHANGES[0];
  const matching =
    params.assessment && params.hasCompletedAssessment
      ? runMatchingAssessment(params.assessment, params.dataset).results.find(
          (r) => r.exchangeId === ex.id
        ) ?? null
      : null;

  const detail = buildVenueContextSummary(
    ex,
    params.dataset,
    params.hasCompletedAssessment ? params.assessment : null,
    matching
  );
  const { validExchangeIds, validSourceIds } = collectValidIds([ex], params.dataset);

  return {
    taskKind: 'preparation-plan',
    validExchangeIds,
    validSourceIds,
    lockedDeterministicFacts: {
      dataQualityScores: { [ex.id]: detail.dataQuality.overallScore },
    },
    contextJson: JSON.stringify({
      projectAssessment: params.hasCompletedAssessment ? params.assessment : null,
      venueDetail: detail,
    }),
  };
}

export function buildAdminDocumentContextBundle(params: {
  exchangeId: string;
  dataset: PersistedVerificationDataset;
  taskKind: Extract<AiTaskKind, 'analyze-document' | 'detect-conflicts'>;
}): GroundingContextBundle {
  const ex = getExchangeById(params.exchangeId) ?? EXCHANGES[0];
  const fields = params.dataset.venueFields[ex.id] ?? [];
  const currentMap: Record<string, string> = {};
  const fieldSnapshot = fields.map((f) => {
    currentMap[f.attributeKey] = f.currentValue;
    return {
      attributeKey: f.attributeKey,
      attributeLabel: f.attributeLabel,
      domainCategory: f.domainCategory,
      currentValue: f.currentValue,
      verificationStatus: f.verificationStatus,
      sourceName: f.sourceName,
      sourceUrl: f.sourceUrl,
      verificationNotes: f.verificationNotes,
    };
  });

  const { validExchangeIds, validSourceIds } = collectValidIds([ex], params.dataset);

  return {
    taskKind: params.taskKind,
    validExchangeIds,
    validSourceIds,
    lockedDeterministicFacts: {
      venueCurrentFieldValues: { [ex.id]: currentMap },
    },
    contextJson: JSON.stringify({
      exchange: {
        id: ex.id,
        name: ex.name,
        category: ex.category,
        officialDomain: ex.officialDomain,
        custodyModel: ex.custodyModel,
      },
      existingAuditedFields: fieldSnapshot,
      existingSources: params.dataset.sources.filter((s) =>
        s.relatedExchangeIds.includes(ex.id)
      ),
    }),
  };
}

export function buildCostTimelineExplanationBundle(params: {
  focus: 'cost' | 'timeline';
  exchangeId: string;
  dataset: PersistedVerificationDataset;
  assessment?: ProjectAssessment | null;
  costInput?: CostCalculationInput;
  costResult?: CostCalculationResult;
  timelineInput?: TimelineCalculationInput;
  timelineResult?: TimelineCalculationResult;
}): GroundingContextBundle {
  const ex = getExchangeById(params.exchangeId) ?? EXCHANGES[0];
  const { validExchangeIds, validSourceIds } = collectValidIds([ex], params.dataset);
  const sources = params.dataset.sources.filter((s) =>
    s.relatedExchangeIds.includes(ex.id)
  );

  return {
    taskKind: 'explain-cost-timeline',
    validExchangeIds,
    validSourceIds,
    lockedDeterministicFacts: {
      undisclosedFeeExchangeIds:
        ex.listingFee === 'Not publicly disclosed' ? [ex.id] : [],
      undisclosedTimelineExchangeIds:
        ex.processingTime === 'Not publicly disclosed' ? [ex.id] : [],
    },
    contextJson: JSON.stringify({
      focus: params.focus,
      exchange: {
        id: ex.id,
        name: ex.name,
        category: ex.category,
        custodyModel: ex.custodyModel,
        listingFeeDisclosure: ex.listingFee,
        processingTimeDisclosure: ex.processingTime,
      },
      projectAssessment: params.assessment ?? null,
      costResult: params.costResult ?? null,
      timelineResult: params.timelineResult ?? null,
      sources,
    }),
  };
}

export function buildStrategyReportContextBundle(params: {
  exchangeIds: string[];
  strategyApproach: StrategyApproach;
  assessment: ProjectAssessment;
  dataset: PersistedVerificationDataset;
}): GroundingContextBundle {
  const selectedExchanges = params.exchangeIds
    .map((id) => getExchangeById(id))
    .filter((ex): ex is ExchangeRecord => Boolean(ex));
  const venues = selectedExchanges.length > 0 ? selectedExchanges : EXCHANGES.slice(0, 3);
  const matching = runMatchingAssessment(params.assessment, params.dataset);

  const compatMap: Record<string, number> = {};
  const qualityMap: Record<string, number> = {};

  const venueDetails = venues.map((ex) => {
    const match = matching.results.find((r) => r.exchangeId === ex.id) ?? null;
    const summary = buildVenueContextSummary(ex, params.dataset, params.assessment, match);
    if (match) compatMap[ex.id] = match.compatibilityScore;
    qualityMap[ex.id] = summary.dataQuality.overallScore;
    return summary;
  });

  const { validExchangeIds, validSourceIds } = collectValidIds(venues, params.dataset);

  return {
    taskKind: 'strategy-report',
    validExchangeIds,
    validSourceIds,
    lockedDeterministicFacts: {
      compatibilityScores: compatMap,
      dataQualityScores: qualityMap,
    },
    contextJson: JSON.stringify({
      strategyApproach: params.strategyApproach,
      projectAssessment: params.assessment,
      requiresLegalReview: matching.requiresLegalReview,
      overallMainObstacles: matching.mainObstacles,
      selectedVenues: venueDetails,
    }),
  };
}
