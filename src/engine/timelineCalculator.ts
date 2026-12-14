import {
  ILLUSTRATIVE_TIMELINE_DAYS,
  getListingTimelineRecord,
} from '../data/costTimelineRecords';
import { getExchangeById } from '../data/exchanges';
import { ProjectAssessment } from '../types/assessment';
import {
  ConfidenceLevel,
  EvaluatedTimelineStage,
  TimeUnit,
  TimelineCalculationInput,
  TimelineCalculationResult,
  TimelineStageId,
  TimelineVerificationStatus,
} from '../types/intelligence';
import { PersistedVerificationDataset } from '../types/verification';
import { getEffectiveField } from './verificationEngine';

export function convertDays(
  days: number,
  fromUnit: TimeUnit,
  toUnit: TimeUnit
): number {
  if (fromUnit === toUnit) return days;
  if (fromUnit === 'business-days' && toUnit === 'calendar-days') {
    return Math.round(days * 1.4);
  }
  // calendar-days -> business-days
  return Math.max(days === 0 ? 0 : 1, Math.round((days * 5) / 7));
}

export function formatDurationLabel(
  minDays: number | null,
  maxDays: number | null,
  unit: TimeUnit
): string {
  const unitLabel = unit === 'calendar-days' ? 'calendar days' : 'business days';
  if (minDays === null || maxDays === null) return 'Unknown / not disclosed';
  if (minDays === maxDays) return `${minDays} ${unitLabel}`;
  return `${minDays}–${maxDays} ${unitLabel}`;
}

function getPreparationDaysFromAssessment(
  assessment?: ProjectAssessment | null
): { min: number; max: number; note: string } | null {
  if (!assessment || !assessment.developmentStage) return null;
  const auditCovered = assessment.expensesAlreadyCovered.includes('security-audits');
  switch (assessment.developmentStage) {
    case 'idea':
      return {
        min: 45,
        max: 90,
        note: 'Derived from Project Assessment (Idea stage: contract engineering, audits & docs needed).',
      };
    case 'development':
      return {
        min: 21,
        max: 60,
        note: 'Derived from Project Assessment (Under development: completion & audit needed).',
      };
    case 'contract-deployed':
      return {
        min: auditCovered ? 5 : 14,
        max: auditCovered ? 14 : 35,
        note: auditCovered
          ? 'Derived from Project Assessment (Deployed + audit covered).'
          : 'Derived from Project Assessment (Deployed; audit & docs preparation).',
      };
    case 'token-launched':
    case 'dex-trading':
      return {
        min: auditCovered ? 2 : 10,
        max: auditCovered ? 7 : 21,
        note: 'Derived from Project Assessment (Token live; application & compliance packaging).',
      };
    case 'cex-listed':
    case 'seeking-additional':
      return {
        min: 2,
        max: 5,
        note: 'Derived from Project Assessment (Existing CEX/market readiness package available).',
      };
  }
}

export function calculateListingTimeline(
  input: TimelineCalculationInput,
  assessment?: ProjectAssessment | null,
  verificationDataset?: PersistedVerificationDataset | null
): TimelineCalculationResult {
  const exchange = getExchangeById(input.exchangeId);
  const record = getListingTimelineRecord(input.exchangeId);

  if (!exchange || !record) {
    return {
      exchangeId: input.exchangeId,
      displayUnit: input.displayUnit,
      stages: [],
      hasSufficientTimelineData: false,
      insufficientDataReason: 'Selected exchange timeline record was not found.',
      isIllustrativeOnly: false,
      earliestLaunchDays: null,
      expectedRangeMinDays: null,
      expectedRangeMaxDays: null,
      potentialDelayedDays: null,
      naiveSequentialMinDays: null,
      naiveSequentialMaxDays: null,
      overlapSavedMaxDays: null,
      unknownStageCount: 0,
      unknownExchangeControlledCount: 0,
      ownershipBreakdown: {
        exchange: { min: null, max: null, unknownCount: 0 },
        project: { min: null, max: null, unknownCount: 0 },
        external: { min: null, max: null, unknownCount: 0 },
      },
      criticalDependencies: [],
      mainDelayCauses: [],
      availabilityLabel: 'Unavailable',
      confidence: 'Insufficient evidence',
    };
  }

  const activeAssessment = input.useProjectAssessment ? assessment : null;
  const isPermissionlessAmm = exchange.custodyModel === 'Non-Custodial AMM';
  const venueBucketKey =
    exchange.category === 'CEX'
      ? 'cex'
      : isPermissionlessAmm
        ? 'amm'
        : exchange.category === 'DEX'
          ? 'dexOrderBook'
          : 'nft';

  let usedIllustrativeForAnyStage = false;

  // Step 1: Resolve effective durations in input.displayUnit
  const resolvedStages: EvaluatedTimelineStage[] = record.stages.map((stage) => {
    const override = input.stageOverrides[stage.id];
    const hasOverride =
      override &&
      ((override.minDays !== null && override.minDays >= 0) ||
        (override.maxDays !== null && override.maxDays >= 0));

    if (!stage.isApplicable) {
      return {
        ...stage,
        effectiveStatus: stage.verificationStatus,
        effectiveMinDays: 0,
        effectiveMaxDays: 0,
        effectiveExpectedDays: 0,
        earliestStartMin: null,
        earliestFinishMin: null,
        earliestStartMax: null,
        earliestFinishMax: null,
        isUserEntered: false,
        isCriticalPath: false,
      };
    }

    if (hasOverride && override) {
      const minV = override.minDays ?? override.maxDays ?? 0;
      const maxV = override.maxDays ?? override.minDays ?? 0;
      const orderedMin = Math.min(minV, maxV);
      const orderedMax = Math.max(minV, maxV);
      return {
        ...stage,
        effectiveStatus: 'User-provided estimate',
        effectiveMinDays: orderedMin,
        effectiveMaxDays: orderedMax,
        effectiveExpectedDays: Math.round((orderedMin + orderedMax) / 2),
        earliestStartMin: null,
        earliestFinishMin: null,
        earliestStartMax: null,
        earliestFinishMax: null,
        isUserEntered: true,
        isCriticalPath: false,
      };
    }

    // Project preparation derived from assessment if available
    if (stage.id === 'project-preparation' && activeAssessment) {
      const prep = getPreparationDaysFromAssessment(activeAssessment);
      if (prep) {
        const minConverted = convertDays(prep.min, 'calendar-days', input.displayUnit);
        const maxConverted = convertDays(prep.max, 'calendar-days', input.displayUnit);
        return {
          ...stage,
          effectiveStatus: 'Industry-informed estimate',
          effectiveMinDays: minConverted,
          effectiveMaxDays: maxConverted,
          effectiveExpectedDays: Math.round((minConverted + maxConverted) / 2),
          notes: prep.note,
          earliestStartMin: null,
          earliestFinishMin: null,
          earliestStartMax: null,
          earliestFinishMax: null,
          isUserEntered: false,
          isCriticalPath: false,
        };
      }
    }

    // Existing documented stage duration (only AMM architectural steps have non-null defaults)
    if (stage.minDays !== null && stage.maxDays !== null) {
      const minConverted = convertDays(stage.minDays, stage.unit, input.displayUnit);
      const maxConverted = convertDays(stage.maxDays, stage.unit, input.displayUnit);
      return {
        ...stage,
        effectiveStatus: stage.verificationStatus,
        effectiveMinDays: minConverted,
        effectiveMaxDays: maxConverted,
        effectiveExpectedDays: Math.round((minConverted + maxConverted) / 2),
        earliestStartMin: null,
        earliestFinishMin: null,
        earliestStartMax: null,
        earliestFinishMax: null,
        isUserEntered: false,
        isCriticalPath: false,
      };
    }

    // Optional Illustrative Planning Estimates (strictly badged illustrative, never official)
    if (input.useIllustrativeEstimates) {
      const ill = ILLUSTRATIVE_TIMELINE_DAYS[stage.id]?.[venueBucketKey];
      if (ill) {
        usedIllustrativeForAnyStage = true;
        const minConverted = convertDays(ill.min, 'calendar-days', input.displayUnit);
        const maxConverted = convertDays(ill.max, 'calendar-days', input.displayUnit);
        return {
          ...stage,
          effectiveStatus: 'Industry-informed estimate',
          effectiveMinDays: minConverted,
          effectiveMaxDays: maxConverted,
          effectiveExpectedDays: Math.round((minConverted + maxConverted) / 2),
          notes: `${stage.notes} [Illustrative planning range — not an official exchange commitment.]`,
          earliestStartMin: null,
          earliestFinishMin: null,
          earliestStartMax: null,
          earliestFinishMax: null,
          isUserEntered: false,
          isCriticalPath: false,
        };
      }
    }

    // Unknown / not disclosed — NEVER treated as 0!
    return {
      ...stage,
      effectiveStatus: 'Unknown / not disclosed',
      effectiveMinDays: null,
      effectiveMaxDays: null,
      effectiveExpectedDays: null,
      earliestStartMin: null,
      earliestFinishMin: null,
      earliestStartMax: null,
      earliestFinishMax: null,
      isUserEntered: false,
      isCriticalPath: false,
    };
  });

  // Step 2: Critical-Path DAG Scheduling (prevents double-counting overlapping stages)
  const stageMap = new Map<TimelineStageId, EvaluatedTimelineStage>();
  resolvedStages.forEach((s) => stageMap.set(s.id, s));

  const applicableStages = resolvedStages.filter((s) => s.isApplicable);
  const unknownApplicable = applicableStages.filter(
    (s) => s.effectiveMinDays === null || s.effectiveMaxDays === null
  );
  const unknownExchangeControlled = unknownApplicable.filter((s) => s.owner === 'exchange');

  const hasSufficientTimelineData = unknownApplicable.length === 0;

  let earliestLaunchDays: number | null = null;
  let potentialDelayedDays: number | null = null;
  let naiveSequentialMinDays: number | null = null;
  let naiveSequentialMaxDays: number | null = null;
  let overlapSavedMaxDays: number | null = null;

  if (hasSufficientTimelineData) {
    // Topological order guaranteed by stage.order (1..9)
    for (const stage of resolvedStages) {
      if (!stage.isApplicable) continue;
      let startMin = 0;
      let startMax = 0;
      for (const depId of stage.dependencies) {
        const dep = stageMap.get(depId);
        if (!dep || !dep.isApplicable) continue;
        startMin = Math.max(startMin, dep.earliestFinishMin ?? 0);
        startMax = Math.max(startMax, dep.earliestFinishMax ?? 0);
      }
      stage.earliestStartMin = startMin;
      stage.earliestFinishMin = startMin + (stage.effectiveMinDays ?? 0);
      stage.earliestStartMax = startMax;
      stage.earliestFinishMax = startMax + (stage.effectiveMaxDays ?? 0);
    }

    earliestLaunchDays = Math.max(
      0,
      ...applicableStages.map((s) => s.earliestFinishMin ?? 0)
    );
    potentialDelayedDays = Math.max(
      0,
      ...applicableStages.map((s) => s.earliestFinishMax ?? 0)
    );

    naiveSequentialMinDays = applicableStages.reduce(
      (sum, s) => sum + (s.effectiveMinDays ?? 0),
      0
    );
    naiveSequentialMaxDays = applicableStages.reduce(
      (sum, s) => sum + (s.effectiveMaxDays ?? 0),
      0
    );
    overlapSavedMaxDays = Math.max(0, naiveSequentialMaxDays - potentialDelayedDays);

    // Mark critical path stages by backward pass on max finish
    const totalMax = potentialDelayedDays;
    const latestFinish = new Map<TimelineStageId, number>();
    const latestStart = new Map<TimelineStageId, number>();

    for (let i = resolvedStages.length - 1; i >= 0; i--) {
      const stage = resolvedStages[i];
      if (!stage.isApplicable) continue;
      const dependents = applicableStages.filter((other) =>
        other.dependencies.includes(stage.id)
      );
      const lf =
        dependents.length === 0
          ? totalMax
          : Math.min(...dependents.map((d) => latestStart.get(d.id) ?? totalMax));
      latestFinish.set(stage.id, lf);
      latestStart.set(stage.id, lf - (stage.effectiveMaxDays ?? 0));
      if (
        stage.earliestStartMax !== null &&
        Math.abs((latestStart.get(stage.id) ?? 0) - stage.earliestStartMax) < 0.01
      ) {
        stage.isCriticalPath = true;
      }
    }
  }

  // Step 3: Ownership breakdown (Exchange vs Project vs External)
  const calcOwnerStats = (owner: 'exchange' | 'project' | 'external') => {
    const list = applicableStages.filter((s) => s.owner === owner);
    const unknowns = list.filter(
      (s) => s.effectiveMinDays === null || s.effectiveMaxDays === null
    );
    if (list.length === 0) {
      return { min: 0, max: 0, unknownCount: 0 };
    }
    if (unknowns.length > 0) {
      return { min: null, max: null, unknownCount: unknowns.length };
    }
    return {
      min: list.reduce((acc, s) => acc + (s.effectiveMinDays ?? 0), 0),
      max: list.reduce((acc, s) => acc + (s.effectiveMaxDays ?? 0), 0),
      unknownCount: 0,
    };
  };

  const ownershipBreakdown = {
    exchange: calcOwnerStats('exchange'),
    project: calcOwnerStats('project'),
    external: calcOwnerStats('external'),
  };

  const expectedRangeMinDays =
    earliestLaunchDays !== null && potentialDelayedDays !== null
      ? Math.round(earliestLaunchDays + (potentialDelayedDays - earliestLaunchDays) * 0.3)
      : null;
  const expectedRangeMaxDays =
    earliestLaunchDays !== null && potentialDelayedDays !== null
      ? Math.round(earliestLaunchDays + (potentialDelayedDays - earliestLaunchDays) * 0.75)
      : null;

  let insufficientDataReason: string | null = null;
  if (!hasSufficientTimelineData) {
    insufficientDataReason = `${exchange.name} has ${unknownApplicable.length} stage(s) with "Unknown / not disclosed" duration (${unknownExchangeControlled.length} exchange-controlled). Unknown durations are never treated as zero days. Enter your own estimates or load the clearly labeled Illustrative Planning Scenario to model critical-path schedules.`;
  }

  const criticalDependencies = [
    'Smart contract deployment & security audit clearance prior to venue integration',
    ...(exchange.category === 'CEX'
      ? [
          'Exchange compliance & KYB due diligence completion before final approval',
          'Parallel legal/regulatory review and custody wallet integration before pair launch',
        ]
      : isPermissionlessAmm
        ? ['Initial liquidity capital and token price range setup before pool initialization']
        : ['Collection/contract verification prior to marketplace drop or indexing']),
  ];

  const mainDelayCauses = Array.from(
    new Set(applicableStages.flatMap((s) => s.possibleDelays))
  ).slice(0, 5);

  const hasUserEstimates = applicableStages.some((s) => s.isUserEntered);
  let availabilityLabel = 'Unknown / not disclosed';
  let confidence: ConfidenceLevel = 'Insufficient evidence';

  if (hasSufficientTimelineData && !usedIllustrativeForAnyStage && !hasUserEstimates) {
    availabilityLabel = isPermissionlessAmm
      ? 'Architectural protocol estimate (front-end listing undisclosed)'
      : 'Documented timeline';
    confidence = 'Limited';
  } else if (usedIllustrativeForAnyStage) {
    availabilityLabel = 'Illustrative scenario active (not official SLA)';
    confidence = 'Limited';
  } else if (hasUserEstimates) {
    availabilityLabel = hasSufficientTimelineData
      ? 'User-supplied estimates'
      : 'Partial user estimates · Exchange stages undisclosed';
    confidence = 'Limited';
  }

  if (verificationDataset) {
    const timeProv = getEffectiveField(
      verificationDataset,
      input.exchangeId,
      'publishedProcessingTime'
    );
    if (timeProv?.freshness.effectiveStatus === 'Outdated') {
      availabilityLabel = `Outdated timeline provenance (${timeProv.freshness.daysOverdue}d overdue)`;
      confidence = 'Limited';
    } else if (timeProv?.freshness.effectiveStatus === 'Conflicting Information') {
      availabilityLabel = 'Conflicting timeline sources — admin review required';
      confidence = 'Insufficient evidence';
    }
  }

  return {
    exchangeId: input.exchangeId,
    displayUnit: input.displayUnit,
    stages: resolvedStages,
    hasSufficientTimelineData,
    insufficientDataReason,
    isIllustrativeOnly: usedIllustrativeForAnyStage,
    earliestLaunchDays,
    expectedRangeMinDays,
    expectedRangeMaxDays,
    potentialDelayedDays,
    naiveSequentialMinDays,
    naiveSequentialMaxDays,
    overlapSavedMaxDays,
    unknownStageCount: unknownApplicable.length,
    unknownExchangeControlledCount: unknownExchangeControlled.length,
    ownershipBreakdown,
    criticalDependencies,
    mainDelayCauses,
    availabilityLabel,
    confidence,
  };
}

export interface TimelineComparisonAnalysis {
  results: {
    exchangeId: string;
    exchangeName: string;
    category: string;
    result: TimelineCalculationResult;
  }[];
  shortestRouteExchangeId: string | null;
  mostPredictableExchangeId: string | null;
  undisclosedExchangeIds: string[];
  extraPrepExchangeIds: string[];
}

export function compareExchangeTimelines(
  exchangeIds: string[],
  displayUnit: TimeUnit,
  useProjectAssessment: boolean,
  useIllustrativeEstimates: boolean,
  assessment?: ProjectAssessment | null
): TimelineComparisonAnalysis {
  const results = exchangeIds
    .map((id) => {
      const ex = getExchangeById(id);
      if (!ex) return null;
      const result = calculateListingTimeline(
        {
          exchangeId: id,
          displayUnit,
          useProjectAssessment,
          useIllustrativeEstimates,
          stageOverrides: {},
        },
        assessment
      );
      return {
        exchangeId: id,
        exchangeName: ex.name,
        category: ex.category,
        result,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const calculable = results.filter(
    (r) => r.result.hasSufficientTimelineData && r.result.earliestLaunchDays !== null
  );

  let shortestRouteExchangeId: string | null = null;
  if (calculable.length > 0) {
    const sortedByEarliest = [...calculable].sort(
      (a, b) =>
        (a.result.earliestLaunchDays ?? Infinity) - (b.result.earliestLaunchDays ?? Infinity)
    );
    shortestRouteExchangeId = sortedByEarliest[0].exchangeId;
  }

  let mostPredictableExchangeId: string | null = null;
  if (calculable.length > 0) {
    const sortedBySpread = [...calculable].sort((a, b) => {
      const spreadA =
        (a.result.potentialDelayedDays ?? 0) - (a.result.earliestLaunchDays ?? 0);
      const spreadB =
        (b.result.potentialDelayedDays ?? 0) - (b.result.earliestLaunchDays ?? 0);
      return spreadA - spreadB;
    });
    mostPredictableExchangeId = sortedBySpread[0].exchangeId;
  }

  const undisclosedExchangeIds = results
    .filter((r) => r.result.unknownExchangeControlledCount > 0)
    .map((r) => r.exchangeId);

  const extraPrepExchangeIds = results
    .filter((r) => {
      const prep = r.result.stages.find((s) => s.id === 'project-preparation');
      return (prep?.effectiveMaxDays ?? 0) >= convertDays(14, 'calendar-days', displayUnit);
    })
    .map((r) => r.exchangeId);

  return {
    results,
    shortestRouteExchangeId,
    mostPredictableExchangeId,
    undisclosedExchangeIds,
    extraPrepExchangeIds,
  };
}

export function buildTimelineComparisonCsv(
  analysis: TimelineComparisonAnalysis
): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headers = [
    'Exchange',
    'Category',
    'Unit',
    'Timeline Availability',
    'Confidence',
    'Earliest Launch',
    'Expected Range',
    'Potential Delayed Launch',
    'Overlap Saved (Days)',
    'Undisclosed Stages',
  ];

  const rows = analysis.results.map(({ exchangeName, category, result }) => [
    exchangeName,
    category,
    result.displayUnit,
    result.availabilityLabel,
    result.confidence,
    result.earliestLaunchDays !== null ? String(result.earliestLaunchDays) : 'Unknown / not disclosed',
    result.expectedRangeMinDays !== null && result.expectedRangeMaxDays !== null
      ? `${result.expectedRangeMinDays}-${result.expectedRangeMaxDays}`
      : 'Unknown / not disclosed',
    result.potentialDelayedDays !== null ? String(result.potentialDelayedDays) : 'Unknown / not disclosed',
    result.overlapSavedMaxDays !== null ? String(result.overlapSavedMaxDays) : 'N/A',
    String(result.unknownStageCount),
  ]);

  return [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
}

export function getTimelineStatusSummaryForVenue(
  exchangeId: string,
  assessment?: ProjectAssessment | null,
  verificationDataset?: PersistedVerificationDataset | null
): { availability: string; rangeLabel: string; status: TimelineVerificationStatus } {
  const rec = getListingTimelineRecord(exchangeId);
  if (!rec) {
    return {
      availability: 'Unavailable',
      rangeLabel: 'Unknown / not disclosed',
      status: 'Unknown / not disclosed',
    };
  }
  const res = calculateListingTimeline(
    {
      exchangeId,
      displayUnit: 'calendar-days',
      useProjectAssessment: Boolean(assessment),
      useIllustrativeEstimates: false,
      stageOverrides: {},
    },
    assessment,
    verificationDataset
  );
  return {
    availability: res.availabilityLabel,
    rangeLabel:
      res.hasSufficientTimelineData &&
      res.earliestLaunchDays !== null &&
      res.potentialDelayedDays !== null
        ? formatDurationLabel(res.earliestLaunchDays, res.potentialDelayedDays, 'calendar-days')
        : 'Unknown / not disclosed',
    status: rec.overallStatus,
  };
}
