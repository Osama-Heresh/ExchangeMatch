import { EXCHANGES } from '../data/exchanges';
import {
  BASELINE_COLLECTION_DATE,
  LOCAL_STORAGE_AUDIT_NOTICE,
} from '../data/verificationBaseline';
import {
  AdminDashboardSummary,
  CategoryCoverageStats,
  DataQualityAssessment,
  ExchangeFieldVerification,
  ExchangeSource,
  FieldDomainCategory,
  FieldFreshnessEvaluation,
  PersistedVerificationDataset,
  ReviewIntervalCategory,
  ReviewPriority,
  ReviewSchedule,
  SourceCategory,
  VerificationHistory,
  VerificationQueueItem,
  VerificationReview,
  VerificationStatus,
} from '../types/verification';

export const AUTHORITATIVE_SOURCE_CATEGORIES: SourceCategory[] = [
  'Official exchange website',
  'Official exchange documentation',
  'Official listing application page',
  'Official fee schedule',
  'Official announcements',
  'Regulatory authority',
  'Government registry',
];

export const ALL_VERIFICATION_STATUSES: VerificationStatus[] = [
  'Verified Official',
  'Verified Independent',
  'Publicly Reported',
  'User Submitted',
  'Under Review',
  'Not Publicly Disclosed',
  'Not Verified',
  'Conflicting Information',
  'Outdated',
  'Not Applicable',
];

export const ALL_SOURCE_CATEGORIES: SourceCategory[] = [
  'Official exchange website',
  'Official exchange documentation',
  'Official listing application page',
  'Official fee schedule',
  'Official announcements',
  'Regulatory authority',
  'Government registry',
  'Independent research provider',
  'Established industry publication',
  'Reputable market data provider',
  'Other',
];

const ALL_DOMAINS: FieldDomainCategory[] = [
  'General',
  'Technical',
  'Listing',
  'Commercial',
  'Timeline',
  'Regulatory',
  'Security',
];

function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = new Date(`${isoDate.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function diffDaysIso(earlierIso: string, laterIso: string): number {
  const a = new Date(`${earlierIso.slice(0, 10)}T00:00:00.000Z`).getTime();
  const b = new Date(`${laterIso.slice(0, 10)}T00:00:00.000Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getReviewIntervalForField(
  scheduleCategory: ReviewIntervalCategory,
  schedule: ReviewSchedule
): number {
  const found = schedule.rules.find((r) => r.category === scheduleCategory);
  return found ? found.intervalDays : 60;
}

export function evaluateFieldFreshness(
  field: ExchangeFieldVerification,
  schedule: ReviewSchedule,
  referenceDateIso: string = getTodayIsoDate()
): FieldFreshnessEvaluation {
  const intervalDays = getReviewIntervalForField(field.scheduleCategory, schedule);

  if (field.verificationStatus === 'Not Applicable') {
    return {
      effectiveStatus: 'Not Applicable',
      isOverdue: false,
      daysOverdue: 0,
      nextReviewDate: null,
      reviewPriority: 'Normal',
    };
  }

  if (field.verificationStatus === 'Outdated') {
    const due =
      field.dateLastVerified !== null
        ? addDaysToIsoDate(field.dateLastVerified, intervalDays)
        : field.nextReviewDate;
    const overdueDays = due ? Math.max(1, diffDaysIso(due, referenceDateIso)) : 1;
    return {
      effectiveStatus: 'Outdated',
      isOverdue: true,
      daysOverdue: overdueDays,
      nextReviewDate: due,
      reviewPriority: overdueDays >= 30 ? 'Critical' : 'High',
    };
  }

  const checkableStatuses: VerificationStatus[] = [
    'Verified Official',
    'Verified Independent',
    'Publicly Reported',
  ];

  if (field.dateLastVerified && checkableStatuses.includes(field.verificationStatus)) {
    const nextReviewDate = addDaysToIsoDate(field.dateLastVerified, intervalDays);
    const daysOverdue = Math.max(0, diffDaysIso(nextReviewDate, referenceDateIso));
    const isOverdue = daysOverdue > 0;

    if (isOverdue) {
      return {
        effectiveStatus:
          schedule.overduePolicy === 'mark-outdated'
            ? 'Outdated'
            : field.verificationStatus,
        isOverdue: true,
        daysOverdue,
        nextReviewDate,
        reviewPriority: daysOverdue >= 30 ? 'Critical' : 'High',
      };
    }

    const daysRemaining = diffDaysIso(referenceDateIso, nextReviewDate);
    return {
      effectiveStatus: field.verificationStatus,
      isOverdue: false,
      daysOverdue: 0,
      nextReviewDate,
      reviewPriority: daysRemaining <= 7 ? 'High' : 'Normal',
    };
  }

  // Never verified or pending initial audit
  const priority: ReviewPriority =
    field.verificationStatus === 'Conflicting Information'
      ? 'Critical'
      : field.verificationStatus === 'User Submitted' ||
          field.domainCategory === 'Regulatory' ||
          field.domainCategory === 'Commercial' ||
          field.domainCategory === 'Timeline'
        ? 'High'
        : 'Pending Initial Review';

  return {
    effectiveStatus: field.verificationStatus,
    isOverdue: false,
    daysOverdue: 0,
    nextReviewDate: null,
    reviewPriority: priority,
  };
}

export function getEffectiveField(
  dataset: PersistedVerificationDataset,
  exchangeId: string,
  attributeKey: string,
  referenceDateIso: string = getTodayIsoDate()
): {
  field: ExchangeFieldVerification;
  freshness: FieldFreshnessEvaluation;
  linkedSource: ExchangeSource | null;
} | null {
  const fields = dataset.venueFields[exchangeId];
  if (!fields) return null;
  const field = fields.find((f) => f.attributeKey === attributeKey);
  if (!field) return null;
  const freshness = evaluateFieldFreshness(field, dataset.reviewSchedule, referenceDateIso);
  const linkedSource = field.sourceId
    ? dataset.sources.find((s) => s.sourceId === field.sourceId) ?? null
    : null;
  return { field, freshness, linkedSource };
}

function getSourceAuthorityPoints(
  field: ExchangeFieldVerification,
  effectiveStatus: VerificationStatus,
  linkedSource: ExchangeSource | null
): number {
  if (effectiveStatus === 'Outdated' || effectiveStatus === 'Conflicting Information') {
    return 0.15;
  }
  if (
    effectiveStatus === 'Not Verified' ||
    effectiveStatus === 'Not Publicly Disclosed' ||
    effectiveStatus === 'User Submitted' ||
    effectiveStatus === 'Under Review'
  ) {
    return 0;
  }

  if (effectiveStatus === 'Verified Official') {
    if (
      linkedSource &&
      (linkedSource.category === 'Regulatory authority' ||
        linkedSource.category === 'Government registry' ||
        linkedSource.category === 'Official fee schedule' ||
        linkedSource.category === 'Official exchange documentation' ||
        linkedSource.category === 'Official listing application page' ||
        linkedSource.category === 'Official exchange website')
    ) {
      return 1.0;
    }
    return 0.85;
  }

  if (effectiveStatus === 'Verified Independent') {
    return linkedSource?.reliability === 'Authoritative Regulatory' ? 1.0 : 0.85;
  }

  if (effectiveStatus === 'Publicly Reported') {
    return linkedSource && AUTHORITATIVE_SOURCE_CATEGORIES.includes(linkedSource.category)
      ? 0.55
      : 0.35;
  }

  return 0;
}

export function calculateVenueDataQuality(
  exchangeId: string,
  dataset: PersistedVerificationDataset,
  referenceDateIso: string = getTodayIsoDate()
): DataQualityAssessment {
  const fields = dataset.venueFields[exchangeId] ?? [];
  const sourceById = new Map(dataset.sources.map((s) => [s.sourceId, s]));

  let verifiedFieldCount = 0;
  let publiclyReportedFieldCount = 0;
  let unverifiedFieldCount = 0;
  let outdatedFieldCount = 0;
  let conflictingFieldCount = 0;
  let undisclosedFieldCount = 0;
  let notApplicableFieldCount = 0;

  let applicableCount = 0;
  let authoritySum = 0;
  let coverageSum = 0;
  let freshnessSum = 0;
  let traceabilitySum = 0;

  const domainMap = new Map<FieldDomainCategory, CategoryCoverageStats>();
  for (const cat of ALL_DOMAINS) {
    domainMap.set(cat, {
      category: cat,
      totalFields: 0,
      applicableFields: 0,
      verifiedCount: 0,
      publiclyReportedCount: 0,
      undisclosedCount: 0,
      unverifiedOrPendingCount: 0,
      outdatedCount: 0,
      conflictingCount: 0,
      coveragePercent: 0,
    });
  }

  let hasAnyDatedVerification = false;

  for (const field of fields) {
    const freshness = evaluateFieldFreshness(field, dataset.reviewSchedule, referenceDateIso);
    const status = freshness.effectiveStatus;
    const linkedSource = field.sourceId ? sourceById.get(field.sourceId) ?? null : null;
    const domainStat = domainMap.get(field.domainCategory)!;
    domainStat.totalFields += 1;

    if (status === 'Not Applicable') {
      notApplicableFieldCount += 1;
      continue;
    }

    applicableCount += 1;
    domainStat.applicableFields += 1;

    if (field.dateLastVerified) {
      hasAnyDatedVerification = true;
    }

    if (status === 'Verified Official' || status === 'Verified Independent') {
      verifiedFieldCount += 1;
      domainStat.verifiedCount += 1;
      coverageSum += 1.0;
    } else if (status === 'Publicly Reported') {
      publiclyReportedFieldCount += 1;
      domainStat.publiclyReportedCount += 1;
      coverageSum += 0.55;
    } else if (status === 'Not Publicly Disclosed') {
      undisclosedFieldCount += 1;
      domainStat.undisclosedCount += 1;
      // Disclosed as opaque does not earn verified coverage, but traceability gets partial credit when documented
    } else if (status === 'Outdated') {
      outdatedFieldCount += 1;
      domainStat.outdatedCount += 1;
    } else if (status === 'Conflicting Information') {
      conflictingFieldCount += 1;
      domainStat.conflictingCount += 1;
    } else {
      unverifiedFieldCount += 1;
      domainStat.unverifiedOrPendingCount += 1;
    }

    authoritySum += getSourceAuthorityPoints(field, status, linkedSource);

    // Freshness (20%): Full credit if verified with date & not overdue; partial if publicly reported without overdue; zero if outdated/unverified
    if (
      (status === 'Verified Official' || status === 'Verified Independent') &&
      field.dateLastVerified &&
      !freshness.isOverdue
    ) {
      freshnessSum += 1.0;
    } else if (status === 'Publicly Reported' && field.dateLastVerified && !freshness.isOverdue) {
      freshnessSum += 0.75;
    } else if (status === 'Publicly Reported' && !freshness.isOverdue) {
      freshnessSum += 0.35;
    }

    // Completeness & Traceability (20%): Has linked ExchangeSource + URL + non-empty evidence notes + reviewer
    let trace = 0;
    if (linkedSource && linkedSource.url) trace += 0.45;
    else if (field.sourceUrl) trace += 0.25;
    if (field.verificationNotes.trim().length >= 15) trace += 0.3;
    if (field.reviewer && field.dateLastVerified) trace += 0.25;
    traceabilitySum += Math.min(1, trace);
  }

  const denom = Math.max(1, applicableCount);
  const sourceAuthorityScore = Math.round((authoritySum / denom) * 100);
  const verificationCoverageScore = Math.round((coverageSum / denom) * 100);
  const freshnessScore = Math.round((freshnessSum / denom) * 100);
  const completenessTraceabilityScore = Math.round((traceabilitySum / denom) * 100);

  const overallScore = Math.round(
    sourceAuthorityScore * 0.3 +
      verificationCoverageScore * 0.3 +
      freshnessScore * 0.2 +
      completenessTraceabilityScore * 0.2
  );

  const categoryBreakdown: CategoryCoverageStats[] = [];
  for (const cat of ALL_DOMAINS) {
    const s = domainMap.get(cat)!;
    s.coveragePercent =
      s.applicableFields === 0
        ? 100
        : Math.round(
            ((s.verifiedCount + s.publiclyReportedCount * 0.5) / s.applicableFields) * 100
          );
    categoryBreakdown.push(s);
  }

  let reviewCompletionStatus: DataQualityAssessment['reviewCompletionStatus'] =
    'Unreviewed Baseline';
  if (
    hasAnyDatedVerification &&
    unverifiedFieldCount === 0 &&
    outdatedFieldCount === 0 &&
    conflictingFieldCount === 0
  ) {
    reviewCompletionStatus = 'Fully Reviewed';
  } else if (hasAnyDatedVerification || verifiedFieldCount > 0) {
    reviewCompletionStatus = 'Partially Reviewed';
  }

  const exchange = EXCHANGES.find((e) => e.id === exchangeId);
  const name = exchange?.name ?? exchangeId;

  const explanation = `${name} holds ${verifiedFieldCount} verified field(s), ${publiclyReportedFieldCount} publicly reported field(s), ${undisclosedFieldCount} undisclosed field(s), and ${unverifiedFieldCount + outdatedFieldCount + conflictingFieldCount} field(s) requiring verification or resolution across ${applicableCount} applicable attributes.`;

  return {
    exchangeId,
    overallScore,
    sourceAuthorityScore,
    verificationCoverageScore,
    freshnessScore,
    completenessTraceabilityScore,
    reviewCompletionStatus,
    categoryBreakdown,
    verifiedFieldCount,
    publiclyReportedFieldCount,
    unverifiedFieldCount,
    outdatedFieldCount,
    conflictingFieldCount,
    undisclosedFieldCount,
    notApplicableFieldCount,
    explanation,
    disclaimer:
      'Data Quality Score measures documentation completeness, source authority, freshness, and traceability. It is not an exchange ranking, safety certification, or probability of listing approval.',
  };
}

export function buildVerificationQueue(
  dataset: PersistedVerificationDataset,
  referenceDateIso: string = getTodayIsoDate()
): VerificationQueueItem[] {
  const queue: VerificationQueueItem[] = [];

  for (const ex of EXCHANGES) {
    const fields = dataset.venueFields[ex.id] ?? [];
    for (const field of fields) {
      const freshness = evaluateFieldFreshness(field, dataset.reviewSchedule, referenceDateIso);
      const effectiveStatus = freshness.effectiveStatus;

      if (effectiveStatus === 'Not Applicable') continue;

      if (effectiveStatus === 'User Submitted') {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'newly-submitted',
          effectiveStatus,
          daysOverdue: freshness.daysOverdue,
          priority: 'High',
          reason: 'External or contributor submission awaiting primary-source verification.',
        });
      } else if (effectiveStatus === 'Conflicting Information') {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'conflicting-sources',
          effectiveStatus,
          daysOverdue: freshness.daysOverdue,
          priority: 'Critical',
          reason:
            field.conflictingClaimNote ||
            'Credible sources disagree; administrator resolution required.',
        });
      } else if (effectiveStatus === 'Outdated' || freshness.isOverdue) {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'outdated-overdue',
          effectiveStatus,
          daysOverdue: freshness.daysOverdue,
          priority: freshness.reviewPriority,
          reason: `Exceeded ${getReviewIntervalForField(field.scheduleCategory, dataset.reviewSchedule)}-day review interval (${freshness.daysOverdue} days overdue).`,
        });
      } else if (
        field.domainCategory === 'Regulatory' &&
        (effectiveStatus === 'Not Verified' || effectiveStatus === 'Under Review')
      ) {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'regulatory-scrutiny',
          effectiveStatus,
          daysOverdue: 0,
          priority: 'High',
          reason: 'Regulatory license/jurisdiction claim requires authoritative registry inspection.',
        });
      } else if (
        field.domainCategory === 'Commercial' &&
        (effectiveStatus === 'Not Verified' || effectiveStatus === 'Under Review')
      ) {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'unverified-commercial',
          effectiveStatus,
          daysOverdue: 0,
          priority: 'High',
          reason: 'Commercial fee or liquidity requirement unverified against official schedule.',
        });
      } else if (
        field.domainCategory === 'Timeline' &&
        (effectiveStatus === 'Not Verified' || effectiveStatus === 'Under Review')
      ) {
        queue.push({
          queueId: `q_${ex.id}_${field.attributeKey}`,
          exchangeId: ex.id,
          exchangeName: ex.name,
          venueCategory: ex.category,
          attributeKey: field.attributeKey,
          attributeLabel: field.attributeLabel,
          domainCategory: field.domainCategory,
          queueCategory: 'unverified-timelines',
          effectiveStatus,
          daysOverdue: 0,
          priority: 'High',
          reason: 'Processing or integration timeframe unverified.',
        });
      }
    }
  }

  const priorityRank: Record<ReviewPriority, number> = {
    Critical: 0,
    High: 1,
    Normal: 2,
    'Pending Initial Review': 3,
  };

  return queue.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
}

export function computeAdminDashboardSummary(
  dataset: PersistedVerificationDataset,
  referenceDateIso: string = getTodayIsoDate()
): AdminDashboardSummary {
  const assessments = EXCHANGES.map((ex) =>
    calculateVenueDataQuality(ex.id, dataset, referenceDateIso)
  );

  let fullyReviewedRecords = 0;
  let partiallyReviewedRecords = 0;
  let unreviewedBaselineRecords = 0;
  let unverifiedFields = 0;
  let outdatedFields = 0;
  let conflictingRecords = 0;
  let recordsRequiringAttention = 0;
  let scoreTotal = 0;

  for (const a of assessments) {
    scoreTotal += a.overallScore;
    if (a.reviewCompletionStatus === 'Fully Reviewed') fullyReviewedRecords += 1;
    else if (a.reviewCompletionStatus === 'Partially Reviewed') partiallyReviewedRecords += 1;
    else unreviewedBaselineRecords += 1;

    unverifiedFields += a.unverifiedFieldCount;
    outdatedFields += a.outdatedFieldCount;
    if (a.conflictingFieldCount > 0) conflictingRecords += 1;

    if (
      a.outdatedFieldCount > 0 ||
      a.conflictingFieldCount > 0 ||
      a.unverifiedFieldCount > 0
    ) {
      recordsRequiringAttention += 1;
    }
  }

  const sourcesAwaitingReview = dataset.sources.filter(
    (s) => s.status === 'Pending Review' || s.status === 'Disputed'
  ).length;

  return {
    totalVenues: EXCHANGES.length,
    cexCount: EXCHANGES.filter((e) => e.category === 'CEX').length,
    dexCount: EXCHANGES.filter((e) => e.category === 'DEX').length,
    nftCount: EXCHANGES.filter((e) => e.category === 'NFT').length,
    fullyReviewedRecords,
    partiallyReviewedRecords,
    unreviewedBaselineRecords,
    unverifiedFields,
    outdatedFields,
    conflictingRecords,
    sourcesAwaitingReview,
    recordsRequiringAttention,
    averageDataQualityScore: Math.round(scoreTotal / Math.max(1, assessments.length)),
  };
}

export function applyFieldVerificationReview(
  dataset: PersistedVerificationDataset,
  review: VerificationReview,
  referenceDateIso: string = getTodayIsoDate()
):
  | { ok: true; dataset: PersistedVerificationDataset; historyEntry: VerificationHistory }
  | { ok: false; error: string } {
  const fields = dataset.venueFields[review.exchangeId];
  if (!fields) {
    return { ok: false, error: `Unknown exchange ID: ${review.exchangeId}` };
  }

  const targetIndex = fields.findIndex((f) => f.attributeKey === review.attributeKey);
  if (targetIndex === -1) {
    return { ok: false, error: `Unknown attribute key: ${review.attributeKey}` };
  }

  if (!review.reviewer.trim()) {
    return { ok: false, error: 'Reviewer identity is required to record a provenance change.' };
  }

  const linkedSource = review.sourceId
    ? dataset.sources.find((s) => s.sourceId === review.sourceId) ?? null
    : null;

  // Hard rule: Cannot mark Verified Official without an authoritative linked source and evidence note
  if (review.newStatus === 'Verified Official') {
    if (!linkedSource || !linkedSource.url.trim()) {
      return {
        ok: false,
        error:
          'Verified Official requires linking an authoritative Source Registry record with a valid source URL.',
      };
    }
    if (!AUTHORITATIVE_SOURCE_CATEGORIES.includes(linkedSource.category)) {
      return {
        ok: false,
        error: `Verified Official requires an official or regulatory primary source (selected source is "${linkedSource.category}"). Use "Verified Independent" for credible third-party sources.`,
      };
    }
    if (review.verificationNotes.trim().length < 10) {
      return {
        ok: false,
        error:
          'Verified Official requires an evidence note documenting what was confirmed in the primary source (min 10 characters).',
      };
    }
  }

  if (review.newStatus === 'Verified Independent') {
    if (!linkedSource || !linkedSource.url.trim() || review.verificationNotes.trim().length < 8) {
      return {
        ok: false,
        error:
          'Verified Independent requires a linked source URL and an evidence note describing the independent confirmation.',
      };
    }
  }

  if (review.newStatus === 'Conflicting Information' && !review.conflictingClaimNote?.trim() && review.verificationNotes.trim().length < 8) {
    return {
      ok: false,
      error:
        'Flagging Conflicting Information requires documenting the competing claim or conflicting source details.',
    };
  }

  const existing = fields[targetIndex];
  const intervalDays = getReviewIntervalForField(
    existing.scheduleCategory,
    dataset.reviewSchedule
  );

  const isVerifiedLike =
    review.newStatus === 'Verified Official' ||
    review.newStatus === 'Verified Independent' ||
    review.newStatus === 'Publicly Reported';

  const newDateLastVerified = isVerifiedLike
    ? referenceDateIso
    : review.newStatus === 'Outdated'
      ? existing.dateLastVerified
      : null;

  const newNextReviewDate =
    isVerifiedLike && newDateLastVerified
      ? addDaysToIsoDate(newDateLastVerified, intervalDays)
      : null;

  const defaultConfidence =
    review.newStatus === 'Verified Official'
      ? 'High'
      : review.newStatus === 'Verified Independent'
        ? 'Moderate'
        : review.newStatus === 'Publicly Reported'
          ? 'Limited'
          : 'Insufficient evidence';

  const updatedField: ExchangeFieldVerification = {
    ...existing,
    currentValue: review.newValue,
    verificationStatus: review.newStatus,
    sourceType: linkedSource ? linkedSource.category : 'None',
    sourceId: linkedSource ? linkedSource.sourceId : null,
    sourceName: linkedSource ? linkedSource.title : 'No source linked',
    sourceUrl: linkedSource ? linkedSource.url : null,
    dateLastVerified: newDateLastVerified,
    nextReviewDate: newNextReviewDate,
    verificationNotes: review.verificationNotes.trim() || existing.verificationNotes,
    conflictingClaimNote:
      review.newStatus === 'Conflicting Information'
        ? review.conflictingClaimNote?.trim() || review.verificationNotes.trim()
        : null,
    reviewer: review.reviewer.trim(),
    confidenceLevel: review.confidenceLevel ?? defaultConfidence,
  };

  const nextFields = [...fields];
  nextFields[targetIndex] = updatedField;

  // Keep source linkage metadata updated without losing existing links
  let nextSources = dataset.sources;
  if (linkedSource) {
    nextSources = dataset.sources.map((src) => {
      if (src.sourceId !== linkedSource.sourceId) return src;
      const relatedExchangeIds = src.relatedExchangeIds.includes(review.exchangeId)
        ? src.relatedExchangeIds
        : [...src.relatedExchangeIds, review.exchangeId];
      const relatedAttributeKeys = src.relatedAttributeKeys.includes(review.attributeKey)
        ? src.relatedAttributeKeys
        : [...src.relatedAttributeKeys, review.attributeKey];
      return {
        ...src,
        relatedExchangeIds,
        relatedAttributeKeys,
        status:
          review.newStatus === 'Verified Official' || review.newStatus === 'Verified Independent'
            ? 'Active'
            : src.status,
      };
    });
  }

  const historyEntry: VerificationHistory = {
    historyId: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    exchangeId: review.exchangeId,
    attributeKey: review.attributeKey,
    attributeLabel: existing.attributeLabel,
    previousValue: existing.currentValue,
    newValue: updatedField.currentValue,
    previousStatus: existing.verificationStatus,
    newStatus: updatedField.verificationStatus,
    sourceId: linkedSource?.sourceId ?? null,
    sourceTitle: linkedSource?.title ?? 'No source linked',
    timestamp: new Date().toISOString(),
    reviewer: review.reviewer.trim(),
    reason: review.reason.trim() || `Status updated to ${review.newStatus}`,
    storageNotice: LOCAL_STORAGE_AUDIT_NOTICE,
  };

  return {
    ok: true,
    historyEntry,
    dataset: {
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      venueFields: {
        ...dataset.venueFields,
        [review.exchangeId]: nextFields,
      },
      sources: nextSources,
      history: [historyEntry, ...dataset.history],
    },
  };
}

export function addCustomFieldToVenue(
  dataset: PersistedVerificationDataset,
  params: {
    exchangeId: string;
    attributeLabel: string;
    domainCategory: FieldDomainCategory;
    scheduleCategory: ReviewIntervalCategory;
    currentValue: string;
    reviewer: string;
    notes: string;
  }
): { ok: true; dataset: PersistedVerificationDataset } | { ok: false; error: string } {
  const fields = dataset.venueFields[params.exchangeId];
  if (!fields) return { ok: false, error: 'Unknown venue.' };
  if (!params.attributeLabel.trim()) {
    return { ok: false, error: 'Field label is required.' };
  }

  const keyBase = params.attributeLabel
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const attributeKey = fields.some((f) => f.attributeKey === keyBase)
    ? `${keyBase}_${Date.now().toString().slice(-4)}`
    : keyBase;

  const newField: ExchangeFieldVerification = {
    attributeKey,
    attributeLabel: params.attributeLabel.trim(),
    domainCategory: params.domainCategory,
    scheduleCategory: params.scheduleCategory,
    currentValue: params.currentValue.trim() || 'Not verified',
    verificationStatus: 'Not Verified',
    sourceType: 'None',
    sourceId: null,
    sourceName: 'No primary source linked',
    sourceUrl: null,
    dateCollected: getTodayIsoDate(),
    dateLastVerified: null,
    verificationNotes: params.notes.trim() || 'Custom field added by administrator; pending verification.',
    reviewer: params.reviewer.trim() || 'Internal Reviewer',
    confidenceLevel: 'Insufficient evidence',
    nextReviewDate: null,
    isCustomField: true,
  };

  const historyEntry: VerificationHistory = {
    historyId: `hist_add_${Date.now()}`,
    exchangeId: params.exchangeId,
    attributeKey,
    attributeLabel: newField.attributeLabel,
    previousValue: '(field did not exist)',
    newValue: newField.currentValue,
    previousStatus: 'Not Verified',
    newStatus: 'Not Verified',
    sourceId: null,
    sourceTitle: 'Administrator custom field addition',
    timestamp: new Date().toISOString(),
    reviewer: params.reviewer.trim() || 'Internal Reviewer',
    reason: 'Added new provenance-tracked attribute to venue record.',
    storageNotice: LOCAL_STORAGE_AUDIT_NOTICE,
  };

  return {
    ok: true,
    dataset: {
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      venueFields: {
        ...dataset.venueFields,
        [params.exchangeId]: [...fields, newField],
      },
      history: [historyEntry, ...dataset.history],
    },
  };
}

export function addSourceToRegistry(
  dataset: PersistedVerificationDataset,
  sourceInput: Omit<ExchangeSource, 'sourceId'>,
  supersedeSourceId?: string | null
): { ok: true; dataset: PersistedVerificationDataset; createdSource: ExchangeSource } | { ok: false; error: string } {
  if (!sourceInput.title.trim() || !sourceInput.publisher.trim() || !sourceInput.url.trim()) {
    return {
      ok: false,
      error: 'Source title, publisher, and URL are all required to preserve source integrity.',
    };
  }

  const createdSource: ExchangeSource = {
    ...sourceInput,
    sourceId: `src_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: sourceInput.title.trim(),
    publisher: sourceInput.publisher.trim(),
    url: sourceInput.url.trim(),
    dateAccessed: sourceInput.dateAccessed || BASELINE_COLLECTION_DATE,
    supersededBySourceId: null,
  };

  let nextSources = dataset.sources;
  if (supersedeSourceId) {
    nextSources = nextSources.map((s) =>
      s.sourceId === supersedeSourceId
        ? { ...s, status: 'Superseded', supersededBySourceId: createdSource.sourceId }
        : s
    );
  }

  const historyEntry: VerificationHistory = {
    historyId: `hist_src_${Date.now()}`,
    exchangeId: createdSource.relatedExchangeIds[0] ?? 'REGISTRY',
    attributeKey: 'source-registry',
    attributeLabel: 'Source Registry Entry',
    previousValue: supersedeSourceId ? `Superseded ${supersedeSourceId}` : 'New source added',
    newValue: `${createdSource.title} (${createdSource.category})`,
    previousStatus: 'Not Verified',
    newStatus: createdSource.status === 'Active' ? 'Verified Official' : 'Under Review',
    sourceId: createdSource.sourceId,
    sourceTitle: createdSource.title,
    timestamp: new Date().toISOString(),
    reviewer: createdSource.reviewer ?? 'Internal Reviewer',
    reason: supersedeSourceId
      ? 'Added replacement source while preserving prior source record.'
      : 'Manual entry into central Source Registry.',
    storageNotice: LOCAL_STORAGE_AUDIT_NOTICE,
  };

  return {
    ok: true,
    createdSource,
    dataset: {
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      sources: [createdSource, ...nextSources],
      history: [historyEntry, ...dataset.history],
    },
  };
}

export function exportVerificationAuditCsv(
  dataset: PersistedVerificationDataset,
  referenceDateIso: string = getTodayIsoDate()
): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headers = [
    'Exchange',
    'Venue Category',
    'Data Quality Score',
    'Domain',
    'Attribute',
    'Current Value',
    'Effective Status',
    'Raw Status',
    'Days Overdue',
    'Source Name',
    'Source URL',
    'Date Last Verified',
    'Next Review Due',
    'Reviewer',
    'Verification Notes',
  ];

  const rows: string[][] = [];
  for (const ex of EXCHANGES) {
    const quality = calculateVenueDataQuality(ex.id, dataset, referenceDateIso);
    const fields = dataset.venueFields[ex.id] ?? [];
    for (const f of fields) {
      const freshness = evaluateFieldFreshness(f, dataset.reviewSchedule, referenceDateIso);
      rows.push([
        ex.name,
        ex.category,
        String(quality.overallScore),
        f.domainCategory,
        f.attributeLabel,
        f.currentValue,
        freshness.effectiveStatus,
        f.verificationStatus,
        String(freshness.daysOverdue),
        f.sourceName,
        f.sourceUrl ?? '',
        f.dateLastVerified ?? 'Not yet verified',
        freshness.nextReviewDate ?? 'Unscheduled',
        f.reviewer ?? 'Unassigned',
        f.verificationNotes,
      ]);
    }
  }

  return [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
}

export function validateAndParseImportedDataset(
  jsonText: string
): { ok: true; dataset: PersistedVerificationDataset } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as PersistedVerificationDataset;
    if (
      !parsed ||
      parsed.schemaVersion !== '2.3' ||
      typeof parsed.venueFields !== 'object' ||
      !Array.isArray(parsed.sources) ||
      !Array.isArray(parsed.history) ||
      !parsed.reviewSchedule ||
      !Array.isArray(parsed.reviewSchedule.rules)
    ) {
      return {
        ok: false,
        error:
          'Invalid dataset structure. Expected ExchangeMatch Phase 2.3 JSON export (schemaVersion "2.3").',
      };
    }
    return { ok: true, dataset: parsed };
  } catch (err) {
    return {
      ok: false,
      error: `Failed to parse JSON dataset: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}
