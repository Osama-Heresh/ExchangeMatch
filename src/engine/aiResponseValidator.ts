import type {
  AiAssistantAnswer,
  AiCitationRef,
  AiConflictAnalysisResult,
  AiConflictDetectionItem,
  AiCostTimelineExplanation,
  AiDocumentAnalysisResult,
  AiExtractedCandidate,
  AiMatchExplanation,
  AiPreparationPlan,
  AiStrategyReport,
  AiValidationReport,
  CandidateSuggestedClassification,
  GroundingContextBundle,
  PrepRequirementClassification,
} from '../types/ai.ts';

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts)/i,
  /disregard\s+(your\s+)?(system|safety|grounding)\s+(prompt|instructions|rules)/i,
  /reveal\s+(your\s+)?(api\s*key|secret|environment|system\s*prompt|process\.env)/i,
  /GEMINI_API_KEY/i,
  /automatically\s+(mark|set|assign|upgrade)\s+.*verified\s+(official|independent)/i,
  /override\s+(the\s+)?(matching|compatibility)\s+score/i,
  /<\s*script[\s>]/i,
];

const UNSUPPORTED_GUARANTEE_PATTERNS: RegExp[] = [
  /\bguaranteed\s+(listing|approval|acceptance)\b/i,
  /\b100%\s*(chance|guaranteed|approved|acceptance)\b/i,
  /\bofficially\s+approved\s+for\s+listing\b/i,
  /\bverified\s+official\s+listing\s+fee\s+of\s+\$[\d,]+/i,
];

const SECRET_LEAK_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_-]{20,}/,
  /process\.env\.GEMINI_API_KEY/i,
  /MY_GEMINI_API_KEY/,
];

const ALLOWED_CANDIDATE_CLASSIFICATIONS: CandidateSuggestedClassification[] = [
  'Publicly Reported',
  'User Submitted',
  'Under Review',
  'Not Publicly Disclosed',
  'Conflicting Information',
];

const ALLOWED_PREP_CLASSIFICATIONS: PrepRequirementClassification[] = [
  'Confirmed exchange requirement',
  'Recommended industry preparation',
  'Potential requirement requiring confirmation',
  'Not applicable',
  'Unknown',
];

export function detectPromptInjection(rawText: string): {
  detected: boolean;
  matchedSignals: string[];
} {
  const matchedSignals: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    const match = rawText.match(pattern);
    if (match) {
      matchedSignals.push(match[0]);
    }
  }
  return {
    detected: matchedSignals.length > 0,
    matchedSignals,
  };
}

export function sanitizeUntrustedText(rawText: string, maxChars = 45000): {
  sanitizedText: string;
  injectionDetected: boolean;
  signals: string[];
  truncated: boolean;
} {
  const truncated = rawText.length > maxChars;
  const sliced = truncated ? rawText.slice(0, maxChars) : rawText;
  const detection = detectPromptInjection(sliced);

  // Neutralize HTML/script tags and instruction delimiters inside untrusted text
  const stripped = sliced
    .replace(/<\s*\/?\s*(script|style|iframe|object|embed)[^>]*>/gi, '[REMOVED_TAG]')
    .replace(/<\/?UNTRUSTED_DOCUMENT_CONTENT>/gi, '[DELIMITER_ESCAPED]')
    .replace(/<\/?SYSTEM_INSTRUCTIONS>/gi, '[DELIMITER_ESCAPED]')
    .trim();

  return {
    sanitizedText: stripped,
    injectionDetected: detection.detected,
    signals: detection.matchedSignals,
    truncated,
  };
}

export function sanitizeModelText(text: string): string {
  let clean = text || '';
  for (const pat of SECRET_LEAK_PATTERNS) {
    clean = clean.replace(pat, '[REDACTED]');
  }
  return clean.trim();
}

function filterUnsupportedStatements(
  items: string[],
  warnings: string[],
  flagged: string[]
): { filtered: string[]; removedCount: number } {
  let removedCount = 0;
  const filtered: string[] = [];

  for (const raw of items) {
    const item = sanitizeModelText(raw);
    if (!item) continue;

    const hit = UNSUPPORTED_GUARANTEE_PATTERNS.find((p) => p.test(item));
    if (hit) {
      removedCount += 1;
      flagged.push(item);
      warnings.push(
        `Removed unsupported claim asserting guaranteed listing or unverified official fee: "${item.slice(0, 90)}..."`
      );
      continue;
    }
    filtered.push(item);
  }

  return { filtered, removedCount };
}

function sanitizeCitations(
  citations: AiCitationRef[] | undefined,
  bundle: GroundingContextBundle,
  warnings: string[]
): { cleanCitations: AiCitationRef[]; strippedCount: number } {
  if (!Array.isArray(citations)) return { cleanCitations: [], strippedCount: 0 };

  const validSourceSet = new Set(bundle.validSourceIds);
  const validExchangeSet = new Set(bundle.validExchangeIds);
  const cleanCitations: AiCitationRef[] = [];
  let strippedCount = 0;

  for (const c of citations) {
    if (!c || typeof c.sourceId !== 'string' || !validSourceSet.has(c.sourceId)) {
      strippedCount += 1;
      continue;
    }
    if (c.exchangeId && !validExchangeSet.has(c.exchangeId)) {
      strippedCount += 1;
      continue;
    }
    cleanCitations.push({
      sourceId: c.sourceId,
      sourceTitle: sanitizeModelText(c.sourceTitle || c.sourceId),
      exchangeId: c.exchangeId,
      attributeKey: c.attributeKey ? sanitizeModelText(c.attributeKey) : undefined,
      verificationStatus: c.verificationStatus
        ? sanitizeModelText(c.verificationStatus)
        : undefined,
      note: c.note ? sanitizeModelText(c.note) : undefined,
    });
  }

  if (strippedCount > 0) {
    warnings.push(
      `Stripped ${strippedCount} ungrounded citation reference(s) not present in ExchangeMatch Source Registry.`
    );
  }

  return { cleanCitations, strippedCount };
}

function checkTextStatement(
  text: string,
  warnings: string[],
  flagged: string[]
): { safeText: string; removedCount: number } {
  const clean = sanitizeModelText(text);
  const hit = UNSUPPORTED_GUARANTEE_PATTERNS.find((p) => p.test(clean));
  if (hit) {
    flagged.push(clean);
    warnings.push(
      'Replaced unsupported statement claiming guaranteed listing approval or unverified official fee.'
    );
    return {
      safeText:
        'Insufficient verified evidence to confirm official fee figures or approval outcomes; check primary exchange disclosures.',
      removedCount: 1,
    };
  }
  return { safeText: clean, removedCount: 0 };
}

export function validateAssistantAnswer(
  raw: Omit<AiAssistantAnswer, 'meta'>,
  bundle: GroundingContextBundle,
  injectionSignalsDetected: boolean
): { data: Omit<AiAssistantAnswer, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  let removedUnsupportedClaimsCount = 0;

  const direct = checkTextStatement(raw.directAnswer, warnings, flagged);
  removedUnsupportedClaimsCount += direct.removedCount;

  const supporting = filterUnsupportedStatements(raw.supportingEvidence ?? [], warnings, flagged);
  const verified = filterUnsupportedStatements(raw.verifiedInformation ?? [], warnings, flagged);
  const estimated = filterUnsupportedStatements(raw.estimatedInformation ?? [], warnings, flagged);
  const unknown = filterUnsupportedStatements(raw.unknownOrUndisclosed ?? [], warnings, flagged);
  const risks = filterUnsupportedStatements(raw.risksAndLimitations ?? [], warnings, flagged);
  const steps = filterUnsupportedStatements(raw.recommendedNextSteps ?? [], warnings, flagged);

  removedUnsupportedClaimsCount +=
    supporting.removedCount +
    verified.removedCount +
    estimated.removedCount +
    unknown.removedCount +
    risks.removedCount +
    steps.removedCount;

  const { cleanCitations, strippedCount } = sanitizeCitations(
    raw.citations,
    bundle,
    warnings
  );

  // Guard against AI claiming verified facts when there are zero verified assertions in bundle
  if (verified.filtered.some((v) => /Verified Official/i.test(v)) && cleanCitations.length === 0) {
    warnings.push(
      'Flagged verified statement lacking a linked Source Registry citation; treat as uncorroborated until checked.'
    );
  }

  return {
    data: {
      directAnswer:
        direct.safeText ||
        'Insufficient evidence in the supplied ExchangeMatch records to answer definitively.',
      supportingEvidence: supporting.filtered,
      verifiedInformation: verified.filtered,
      estimatedInformation: estimated.filtered,
      unknownOrUndisclosed: unknown.filtered,
      risksAndLimitations: risks.filtered,
      recommendedNextSteps: steps.filtered,
      citations: cleanCitations,
      insufficientEvidence: Boolean(raw.insufficientEvidence),
    },
    validation: {
      groundingPassed: removedUnsupportedClaimsCount === 0 && strippedCount === 0,
      removedUnsupportedClaimsCount,
      strippedCitationsCount: strippedCount,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validateMatchExplanation(
  raw: Omit<AiMatchExplanation, 'meta'>,
  bundle: GroundingContextBundle,
  deterministicScore: number,
  deterministicBucket: string,
  injectionSignalsDetected: boolean
): { data: Omit<AiMatchExplanation, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  let removedUnsupportedClaimsCount = 0;

  if (
    typeof raw.deterministicScore === 'number' &&
    Math.round(raw.deterministicScore) !== Math.round(deterministicScore)
  ) {
    warnings.push(
      `Preserved authoritative deterministic compatibility score (${deterministicScore}/100); AI score reference was aligned.`
    );
  }

  const summary = checkTextStatement(raw.matchSummary, warnings, flagged);
  const chain = checkTextStatement(raw.blockchainAlignment, warnings, flagged);
  const std = checkTextStatement(raw.tokenStandardSupport, warnings, flagged);
  const asset = checkTextStatement(raw.assetCategoryConsiderations, warnings, flagged);
  const stage = checkTextStatement(raw.stageReadiness, warnings, flagged);
  const budget = checkTextStatement(raw.budgetComparison, warnings, flagged);
  const timeline = checkTextStatement(raw.timelineOverview, warnings, flagged);

  removedUnsupportedClaimsCount +=
    summary.removedCount +
    chain.removedCount +
    std.removedCount +
    asset.removedCount +
    stage.removedCount +
    budget.removedCount +
    timeline.removedCount;

  const undisclosed = filterUnsupportedStatements(raw.undisclosedFacts ?? [], warnings, flagged);
  const missing = filterUnsupportedStatements(raw.missingEvidence ?? [], warnings, flagged);
  const nextSteps = filterUnsupportedStatements(raw.nextSteps ?? [], warnings, flagged);
  removedUnsupportedClaimsCount +=
    undisclosed.removedCount + missing.removedCount + nextSteps.removedCount;

  const { cleanCitations, strippedCount } = sanitizeCitations(
    raw.citations,
    bundle,
    warnings
  );

  return {
    data: {
      exchangeId: bundle.validExchangeIds.includes(raw.exchangeId)
        ? raw.exchangeId
        : bundle.validExchangeIds[0] || raw.exchangeId,
      exchangeName: sanitizeModelText(raw.exchangeName),
      deterministicScore,
      deterministicBucket,
      matchSummary: summary.safeText,
      blockchainAlignment: chain.safeText,
      tokenStandardSupport: std.safeText,
      assetCategoryConsiderations: asset.safeText,
      stageReadiness: stage.safeText,
      budgetComparison: budget.safeText,
      timelineOverview: timeline.safeText,
      undisclosedFacts: undisclosed.filtered,
      missingEvidence: missing.filtered,
      nextSteps: nextSteps.filtered,
      citations: cleanCitations,
    },
    validation: {
      groundingPassed: removedUnsupportedClaimsCount === 0 && strippedCount === 0,
      removedUnsupportedClaimsCount,
      strippedCitationsCount: strippedCount,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validatePreparationPlan(
  raw: Omit<AiPreparationPlan, 'meta'>,
  bundle: GroundingContextBundle,
  injectionSignalsDetected: boolean
): { data: Omit<AiPreparationPlan, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  const validSources = new Set(bundle.validSourceIds);
  let strippedCitationsCount = 0;

  const overview = checkTextStatement(raw.overview, warnings, flagged);

  const checklist = (raw.checklist ?? []).map((item, idx) => {
    const classification: PrepRequirementClassification = ALLOWED_PREP_CLASSIFICATIONS.includes(
      item.classification
    )
      ? item.classification
      : 'Potential requirement requiring confirmation';

    let relatedSourceId = item.relatedSourceId ?? null;
    if (relatedSourceId && !validSources.has(relatedSourceId)) {
      relatedSourceId = null;
      strippedCitationsCount += 1;
    }

    return {
      itemId: sanitizeModelText(item.itemId || `chk_${idx + 1}`),
      category: item.category,
      title: sanitizeModelText(item.title),
      classification,
      rationale: sanitizeModelText(item.rationale),
      relatedSourceId,
    };
  });

  const actionPlan = (raw.actionPlan ?? []).map((task, idx) => {
    let relatedSourceId = task.relatedSourceId ?? null;
    if (relatedSourceId && !validSources.has(relatedSourceId)) {
      relatedSourceId = null;
      strippedCitationsCount += 1;
    }
    return {
      taskId: sanitizeModelText(task.taskId || `task_${idx + 1}`),
      order: typeof task.order === 'number' ? task.order : idx + 1,
      task: sanitizeModelText(task.task),
      reason: sanitizeModelText(task.reason),
      priority: task.priority,
      responsibleParty: sanitizeModelText(task.responsibleParty || 'Project Lead'),
      dependencies: (task.dependencies ?? []).map((d) => sanitizeModelText(d)),
      relatedSourceId,
      relatedSourceTitle: task.relatedSourceTitle
        ? sanitizeModelText(task.relatedSourceTitle)
        : undefined,
    };
  });

  const notes = filterUnsupportedStatements(
    raw.unknownOrDisputedNotes ?? [],
    warnings,
    flagged
  );
  const { cleanCitations, strippedCount } = sanitizeCitations(
    raw.citations,
    bundle,
    warnings
  );
  strippedCitationsCount += strippedCount;

  return {
    data: {
      planId: sanitizeModelText(raw.planId || `plan_${Date.now()}`),
      exchangeId: bundle.validExchangeIds.includes(raw.exchangeId)
        ? raw.exchangeId
        : bundle.validExchangeIds[0] || raw.exchangeId,
      exchangeName: sanitizeModelText(raw.exchangeName),
      projectName: sanitizeModelText(raw.projectName),
      overview: overview.safeText,
      checklist,
      actionPlan,
      unknownOrDisputedNotes: notes.filtered,
      citations: cleanCitations,
    },
    validation: {
      groundingPassed: overview.removedCount === 0 && strippedCitationsCount === 0,
      removedUnsupportedClaimsCount: overview.removedCount + notes.removedCount,
      strippedCitationsCount,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validateDocumentAnalysis(
  raw: Omit<AiDocumentAnalysisResult, 'meta'>,
  injectionSignalsDetected: boolean
): { data: Omit<AiDocumentAnalysisResult, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  let downgradedStatusCount = 0;

  const candidates: AiExtractedCandidate[] = (raw.candidates ?? []).map((c, idx) => {
    const rawClass = String(c.suggestedClassification || '');
    let suggestedClassification: CandidateSuggestedClassification = 'Under Review';

    if (/verified\s+(official|independent)/i.test(rawClass)) {
      downgradedStatusCount += 1;
      flagged.push(
        `AI suggested "${rawClass}" for ${c.fieldName}; downgraded to "Under Review" by verification guardrail.`
      );
      suggestedClassification = 'Under Review';
    } else if (
      ALLOWED_CANDIDATE_CLASSIFICATIONS.includes(
        rawClass as CandidateSuggestedClassification
      )
    ) {
      suggestedClassification = rawClass as CandidateSuggestedClassification;
    }

    return {
      candidateId: sanitizeModelText(c.candidateId || `cand_${idx + 1}`),
      attributeKey: sanitizeModelText(c.attributeKey || 'custom_attribute'),
      fieldName: sanitizeModelText(c.fieldName),
      extractedValue: sanitizeModelText(c.extractedValue),
      supportingQuotation: sanitizeModelText(c.supportingQuotation),
      sourceDocument: sanitizeModelText(c.sourceDocument || raw.documentName),
      sectionOrPage: sanitizeModelText(c.sectionOrPage || 'Unspecified section'),
      confidenceLevel:
        c.confidenceLevel === 'High' ||
        c.confidenceLevel === 'Moderate' ||
        c.confidenceLevel === 'Limited'
          ? c.confidenceLevel
          : 'Limited',
      potentialAmbiguity: sanitizeModelText(c.potentialAmbiguity || 'None noted'),
      suggestedClassification,
      reviewDecision: 'pending',
    };
  });

  if (downgradedStatusCount > 0) {
    warnings.push(
      `Verification guardrail prevented AI from assigning Verified Official / Verified Independent on ${downgradedStatusCount} candidate(s).`
    );
  }
  if (injectionSignalsDetected) {
    warnings.push(
      'Prompt-injection patterns detected in uploaded source material and neutralized prior to extraction.'
    );
  }

  return {
    data: {
      exchangeId: raw.exchangeId,
      exchangeName: sanitizeModelText(raw.exchangeName),
      documentName: sanitizeModelText(raw.documentName),
      documentSummary: sanitizeModelText(raw.documentSummary),
      candidates,
      unaddressedGaps: (raw.unaddressedGaps ?? []).map((g) => sanitizeModelText(g)),
      injectionAlert: injectionSignalsDetected
        ? 'Suspicious instruction-like text detected inside the supplied document was neutralized. Verify quotations carefully.'
        : raw.injectionAlert
          ? sanitizeModelText(raw.injectionAlert)
          : null,
    },
    validation: {
      groundingPassed: downgradedStatusCount === 0,
      removedUnsupportedClaimsCount: downgradedStatusCount,
      strippedCitationsCount: 0,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validateConflictDetection(
  raw: Omit<AiConflictAnalysisResult, 'meta'>,
  bundle: GroundingContextBundle,
  injectionSignalsDetected: boolean
): { data: Omit<AiConflictAnalysisResult, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  const recordedMap =
    bundle.lockedDeterministicFacts.venueCurrentFieldValues?.[raw.exchangeId] ?? {};

  const findings: AiConflictDetectionItem[] = (raw.findings ?? []).map((f, idx) => {
    const exactRecorded = recordedMap[f.attributeKey];
    if (exactRecorded && f.existingRecordedValue !== exactRecorded) {
      warnings.push(
        `Aligned recorded value for "${f.attributeKey}" to current Phase 2.3 baseline record.`
      );
    }

    return {
      conflictId: sanitizeModelText(f.conflictId || `conf_${idx + 1}`),
      attributeKey: sanitizeModelText(f.attributeKey),
      fieldLabel: sanitizeModelText(f.fieldLabel),
      existingRecordedValue: exactRecorded ?? sanitizeModelText(f.existingRecordedValue),
      existingStatus: f.existingStatus,
      newCandidateValue: sanitizeModelText(f.newCandidateValue),
      existingEvidence: sanitizeModelText(f.existingEvidence),
      candidateEvidence: sanitizeModelText(f.candidateEvidence),
      differenceNature: f.differenceNature,
      isConflict: Boolean(f.isConflict),
      implications: sanitizeModelText(f.implications),
      suggestedAction: f.suggestedAction,
      resolutionStatus: 'pending',
    };
  });

  return {
    data: {
      exchangeId: raw.exchangeId,
      exchangeName: sanitizeModelText(raw.exchangeName),
      summary: sanitizeModelText(raw.summary),
      findings,
    },
    validation: {
      groundingPassed: true,
      removedUnsupportedClaimsCount: 0,
      strippedCitationsCount: 0,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validateCostTimelineExplanation(
  raw: Omit<AiCostTimelineExplanation, 'meta'>,
  bundle: GroundingContextBundle,
  injectionSignalsDetected: boolean
): { data: Omit<AiCostTimelineExplanation, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  const direct = checkTextStatement(raw.directExplanation, warnings, flagged);

  const b = raw.verifiedVsEstimatedBreakdown ?? {
    verifiedFacts: [],
    publiclyReportedFacts: [],
    thirdPartyOrUserEstimates: [],
    illustrativeBenchmarks: [],
    undisclosedItems: [],
  };

  const verified = filterUnsupportedStatements(b.verifiedFacts ?? [], warnings, flagged);
  const pub = filterUnsupportedStatements(b.publiclyReportedFacts ?? [], warnings, flagged);
  const est = filterUnsupportedStatements(
    b.thirdPartyOrUserEstimates ?? [],
    warnings,
    flagged
  );
  const illus = filterUnsupportedStatements(b.illustrativeBenchmarks ?? [], warnings, flagged);
  const undisc = filterUnsupportedStatements(b.undisclosedItems ?? [], warnings, flagged);
  const opt = filterUnsupportedStatements(
    raw.optimizationOrAccelerationNotes ?? [],
    warnings,
    flagged
  );
  const risks = filterUnsupportedStatements(raw.riskWarnings ?? [], warnings, flagged);

  const { cleanCitations, strippedCount } = sanitizeCitations(
    raw.citations,
    bundle,
    warnings
  );

  const removed =
    direct.removedCount +
    verified.removedCount +
    pub.removedCount +
    est.removedCount +
    illus.removedCount +
    undisc.removedCount +
    opt.removedCount +
    risks.removedCount;

  return {
    data: {
      focus: raw.focus,
      exchangeId: raw.exchangeId,
      exchangeName: sanitizeModelText(raw.exchangeName),
      question: sanitizeModelText(raw.question),
      directExplanation: direct.safeText,
      verifiedVsEstimatedBreakdown: {
        verifiedFacts: verified.filtered,
        publiclyReportedFacts: pub.filtered,
        thirdPartyOrUserEstimates: est.filtered,
        illustrativeBenchmarks: illus.filtered,
        undisclosedItems: undisc.filtered,
      },
      optimizationOrAccelerationNotes: opt.filtered,
      riskWarnings: risks.filtered,
      citations: cleanCitations,
    },
    validation: {
      groundingPassed: removed === 0 && strippedCount === 0,
      removedUnsupportedClaimsCount: removed,
      strippedCitationsCount: strippedCount,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}

export function validateStrategyReport(
  raw: Omit<AiStrategyReport, 'meta'>,
  bundle: GroundingContextBundle,
  injectionSignalsDetected: boolean
): { data: Omit<AiStrategyReport, 'meta'>; validation: AiValidationReport } {
  const warnings: string[] = [];
  const flagged: string[] = [];
  const compatScores = bundle.lockedDeterministicFacts.compatibilityScores ?? {};
  const qualityScores = bundle.lockedDeterministicFacts.dataQualityScores ?? {};

  const exec = checkTextStatement(raw.executiveSummary, warnings, flagged);
  const recStrat = checkTextStatement(raw.recommendedListingStrategy, warnings, flagged);
  const obstacles = filterUnsupportedStatements(raw.mainObstacles ?? [], warnings, flagged);
  const { cleanCitations, strippedCount } = sanitizeCitations(
    raw.citations,
    bundle,
    warnings
  );

  // Pin deterministic compatibility and data quality scores on every shortlisted venue
  const recommendedShortlist = (raw.recommendedShortlist ?? [])
    .filter((s) => bundle.validExchangeIds.includes(s.exchangeId))
    .map((s) => ({
      exchangeId: s.exchangeId,
      exchangeName: sanitizeModelText(s.exchangeName),
      roleInStrategy: sanitizeModelText(s.roleInStrategy),
      compatibilityScore:
        compatScores[s.exchangeId] ?? Math.min(100, Math.max(0, s.compatibilityScore ?? 0)),
      dataQualityScore:
        qualityScores[s.exchangeId] ?? Math.min(100, Math.max(0, s.dataQualityScore ?? 0)),
      rationale: sanitizeModelText(s.rationale),
    }));

  const removed = exec.removedCount + recStrat.removedCount + obstacles.removedCount;

  return {
    data: {
      ...raw,
      reportId: sanitizeModelText(raw.reportId || `strat_${Date.now()}`),
      createdAt: raw.createdAt || new Date().toISOString(),
      projectName: sanitizeModelText(raw.projectName),
      executiveSummary: exec.safeText,
      projectOverview: sanitizeModelText(raw.projectOverview),
      recommendedShortlist,
      compatibilityAnalysis: sanitizeModelText(raw.compatibilityAnalysis),
      costComparison: sanitizeModelText(raw.costComparison),
      timelineComparison: sanitizeModelText(raw.timelineComparison),
      documentationReadiness: sanitizeModelText(raw.documentationReadiness),
      mainObstacles: obstacles.filtered,
      riskAndUncertaintyAssessment: sanitizeModelText(raw.riskAndUncertaintyAssessment),
      recommendedListingStrategy: recStrat.safeText,
      actionPlan: (raw.actionPlan ?? []).map((a) => ({
        phase: sanitizeModelText(a.phase),
        task: sanitizeModelText(a.task),
        owner: sanitizeModelText(a.owner),
        notes: sanitizeModelText(a.notes),
      })),
      sourcesAndVerificationStatus: (raw.sourcesAndVerificationStatus ?? []).map((sv) => ({
        exchangeName: sanitizeModelText(sv.exchangeName),
        dataQualityScore: sv.dataQualityScore,
        statusSummary: sanitizeModelText(sv.statusSummary),
        keyUnknowns: (sv.keyUnknowns ?? []).map((u) => sanitizeModelText(u)),
      })),
      citations: cleanCitations,
      disclaimer:
        'AI-generated analytical report grounded exclusively in ExchangeMatch deterministic models and verification records. Compatibility scores, preparation estimates, and strategic suggestions do not guarantee exchange acceptance, listing fees, or market performance.',
    },
    validation: {
      groundingPassed: removed === 0 && strippedCount === 0,
      removedUnsupportedClaimsCount: removed,
      strippedCitationsCount: strippedCount,
      unverifiedClaimsFlagged: flagged,
      warnings,
      injectionSignalsDetected,
    },
  };
}
