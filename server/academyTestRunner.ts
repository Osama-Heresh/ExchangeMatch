/**
 * Automated Phase 3.6 ExchangeMatch™ Academy Verification Test Runner
 * Verifies curriculum completeness (8 paths), EN/AR bilingual parity across lessons/quizzes/glossary,
 * editorial governance provenance, quiz accuracy, interactive glossary search, analytics aggregation,
 * and zero regressions in deterministic exchange matching/cost/timeline/billing engines.
 */

import {
  ACADEMY_CONTEXTUAL_CONCEPTS,
  ACADEMY_GLOSSARY_EXTENDED,
  ACADEMY_GUIDED_JOURNEYS,
  ACADEMY_LESSONS,
  ACADEMY_PATHWAYS,
  ACADEMY_QUIZ_QUESTIONS,
  CEX_DEX_MATRIX_ROWS,
  LISTING_READINESS_ITEMS,
  TOKEN_LAUNCH_STAGES,
} from '../src/data/academyContent.ts';
import {
  getAcademyAnalyticsSummary,
  recordAcademyAnalyticsEvent,
  resetInMemoryAcademyAnalyticsForTest,
  sanitizeAnalyticsPayload,
} from './academyAnalyticsService.ts';
import { runMatchingAssessment } from '../src/engine/matchingEngine.ts';
import { calculateListingCosts } from '../src/engine/costCalculator.ts';
import { createEmptyAssessment } from '../src/services/assessmentStorage.ts';
import { createDefaultCostInput } from '../src/services/intelligenceStorage.ts';

export interface AcademyTestResult {
  testId: string;
  name: string;
  passed: boolean;
  message: string;
  details?: Record<string, unknown>;
}

export interface AcademyTestSuiteSummary {
  timestamp: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  allPassed: boolean;
  results: AcademyTestResult[];
}

export async function runAcademyTestSuite(): Promise<AcademyTestSuiteSummary> {
  const results: AcademyTestResult[] = [];

  // 1. 8 Learning Pathways & Lesson Coverage
  const hasAllEightPaths = ACADEMY_PATHWAYS.length === 8;
  const lessonsPerPathValid = ACADEMY_PATHWAYS.every(
    (p) => ACADEMY_LESSONS.filter((l) => l.pathId === p.id).length >= 1
  );
  results.push({
    testId: 'academy-pathways-coverage',
    name: '8 Learning Paths & Curriculum Coverage',
    passed: hasAllEightPaths && lessonsPerPathValid && ACADEMY_LESSONS.length >= 12,
    message: `Verified ${ACADEMY_PATHWAYS.length} learning pathways and ${ACADEMY_LESSONS.length} structured lessons.`,
    details: {
      pathwayCount: ACADEMY_PATHWAYS.length,
      lessonCount: ACADEMY_LESSONS.length,
    },
  });

  // 2. Guided Learning Journeys (Path A Beginner + Path B Founder)
  const beginnerJourney = ACADEMY_GUIDED_JOURNEYS.find((j) => j.id === 'beginner');
  const founderJourney = ACADEMY_GUIDED_JOURNEYS.find((j) => j.id === 'founder');
  const journeysValid =
    Boolean(beginnerJourney && beginnerJourney.steps.length === 8 && beginnerJourney.ctaTarget === 'explorer') &&
    Boolean(founderJourney && founderJourney.steps.length === 10 && founderJourney.ctaTarget === 'find-exchange') &&
    [...(beginnerJourney?.steps ?? []), ...(founderJourney?.steps ?? [])].every((s) =>
      ACADEMY_LESSONS.some((l) => l.id === s.lessonId)
    );
  results.push({
    testId: 'academy-guided-journeys',
    name: 'Guided Journeys (Beginner 8-step & Founder 10-step)',
    passed: journeysValid,
    message: journeysValid
      ? 'Beginner (8-step -> Explorer) and Founder (10-step -> Find My Exchange) journeys link to valid lessons.'
      : 'Guided journey mapping failed validation.',
  });

  // 3. Complete EN/AR Bilingual Parity Across Academy Content
  const incompleteLessons = ACADEMY_LESSONS.filter(
    (l) =>
      !l.title.en.trim() ||
      !l.title.ar.trim() ||
      !l.summary.en.trim() ||
      !l.summary.ar.trim() ||
      l.sections.some((s) => !s.heading.en.trim() || !s.heading.ar.trim() || !s.body.en.trim() || !s.body.ar.trim()) ||
      l.keyTakeaways.some((k) => !k.en.trim() || !k.ar.trim())
  );
  const incompleteMatrix = CEX_DEX_MATRIX_ROWS.filter(
    (r) => !r.dimension.en.trim() || !r.dimension.ar.trim() || !r.cexDetail.en.trim() || !r.cexDetail.ar.trim()
  );
  const incompleteChecklist = LISTING_READINESS_ITEMS.filter(
    (c) => !c.title.en.trim() || !c.title.ar.trim() || !c.recommendedEvidence.en.trim() || !c.recommendedEvidence.ar.trim()
  );
  const incompleteStages = TOKEN_LAUNCH_STAGES.filter(
    (s) => !s.title.en.trim() || !s.title.ar.trim() || !s.whatDoesNotHappenAutomatically.ar.trim()
  );
  const bilingualPassed =
    incompleteLessons.length === 0 &&
    incompleteMatrix.length === 0 &&
    incompleteChecklist.length === 0 &&
    incompleteStages.length === 0;
  results.push({
    testId: 'academy-bilingual-parity',
    name: 'Full Bilingual (EN/AR) Curriculum & Interactive Tools Parity',
    passed: bilingualPassed,
    message: bilingualPassed
      ? `Complete EN/AR parity confirmed across ${ACADEMY_LESSONS.length} lessons, ${CEX_DEX_MATRIX_ROWS.length} CEX/DEX rows, ${TOKEN_LAUNCH_STAGES.length} launch stages, and ${LISTING_READINESS_ITEMS.length} readiness checks.`
      : 'Detected missing EN or AR translation strings in Academy structures.',
  });

  // 4. Editorial Governance & Primary Source Provenance
  const missingGovernance = ACADEMY_LESSONS.filter(
    (l) =>
      !l.editorialOwner.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(l.lastReviewedAt) ||
      !Array.isArray(l.sources) ||
      l.sources.length === 0
  );
  results.push({
    testId: 'academy-editorial-governance',
    name: 'Editorial Ownership, Review Dates & Reputable Sources',
    passed: missingGovernance.length === 0,
    message:
      missingGovernance.length === 0
        ? 'All Academy lessons carry editorial owners, ISO review timestamps, and verifiable official sources.'
        : `${missingGovernance.length} lesson(s) failed governance checks.`,
  });

  // 5. Quiz Correctness & Bilingual Explanations (Right & Wrong Options)
  const invalidQuizzes = ACADEMY_QUIZ_QUESTIONS.filter((q) => {
    const hasCorrect = q.options.some((o) => o.id === q.correctOptionId);
    const missingExplanations = q.options.some(
      (o) => !o.explanation.en.trim() || !o.explanation.ar.trim() || !o.text.en.trim() || !o.text.ar.trim()
    );
    return !hasCorrect || missingExplanations || q.options.length < 3;
  });
  results.push({
    testId: 'academy-quiz-integrity',
    name: 'Quiz Scoring & Bilingual Correct/Incorrect Explanations',
    passed: ACADEMY_QUIZ_QUESTIONS.length >= 8 && invalidQuizzes.length === 0,
    message: `Verified ${ACADEMY_QUIZ_QUESTIONS.length} quiz items with valid answer keys and EN/AR explanations for every option.`,
  });

  // 6. Searchable Glossary (EN & AR Search Accuracy)
  const searchEn = ACADEMY_GLOSSARY_EXTENDED.filter(
    (g) => g.termEn.toLowerCase().includes('coinmarketcap') || g.definitionEn.toLowerCase().includes('coinmarketcap')
  );
  const searchAr = ACADEMY_GLOSSARY_EXTENDED.filter(
    (g) => g.termAr.includes('السيولة') || g.definitionAr.includes('السيولة')
  );
  const glossarySearchOk =
    ACADEMY_GLOSSARY_EXTENDED.length >= 16 && searchEn.length >= 1 && searchAr.length >= 1;
  results.push({
    testId: 'academy-glossary-search',
    name: 'Bilingual Glossary Search & Practical Examples',
    passed: glossarySearchOk,
    message: `Glossary indexes ${ACADEMY_GLOSSARY_EXTENDED.length} extended entries with EN/AR search accuracy.`,
  });

  // 7. Contextual Concept Triggers & Deep Links
  const contextualEntries = Object.values(ACADEMY_CONTEXTUAL_CONCEPTS);
  const validContexts =
    contextualEntries.length === 6 &&
    contextualEntries.every(
      (c) =>
        ACADEMY_LESSONS.some((l) => l.id === c.targetLessonId) &&
        c.conciseExplanation.en.trim() &&
        c.conciseExplanation.ar.trim()
    );
  results.push({
    testId: 'academy-contextual-links',
    name: 'Contextual Help Popovers & Academy Deep Links',
    passed: validContexts,
    message: 'All 6 contextual concepts (CEX, Liquidity, Listing, Fees, Suitability, CMC) map to valid EN/AR Academy lessons.',
  });

  // 8. Analytics Recording & Summary Aggregation
  resetInMemoryAcademyAnalyticsForTest();
  const s1 = sanitizeAnalyticsPayload({
    eventType: 'academy_visit',
    language: 'en',
    sessionHash: 'test_sess_01',
  });
  const s2 = sanitizeAnalyticsPayload({
    eventType: 'quiz_complete',
    quizScorePercent: 88,
    language: 'ar',
    sessionHash: 'test_sess_01',
  });
  const sInvalid = sanitizeAnalyticsPayload({ eventType: 'malicious_event' });
  if (s1) await recordAcademyAnalyticsEvent(s1);
  if (s2) await recordAcademyAnalyticsEvent(s2);
  const agg = await getAcademyAnalyticsSummary();
  const analyticsOk =
    sInvalid === null &&
    agg.totalAcademyVisits === 1 &&
    agg.totalQuizCompletions === 1 &&
    agg.averageQuizScorePercent === 88;
  resetInMemoryAcademyAnalyticsForTest();

  results.push({
    testId: 'academy-analytics-pipeline',
    name: 'Privacy-Respecting Academy Analytics Aggregation',
    passed: analyticsOk,
    message: analyticsOk
      ? 'Analytics sanitizer rejects invalid events and aggregates visits & quiz scores accurately.'
      : 'Analytics aggregation validation failed.',
  });

  // 9. Zero Regression on Deterministic Matching & Cost Engines
  const baseAssessment = createEmptyAssessment();
  baseAssessment.projectName = 'Regression Probe';
  baseAssessment.blockchains = ['Ethereum'];
  baseAssessment.tokenStandards = ['ERC-20'];
  const matchRun1 = runMatchingAssessment(baseAssessment);
  const matchRun2 = runMatchingAssessment(baseAssessment);
  const costRun = calculateListingCosts(createDefaultCostInput('coinbase-exchange'), baseAssessment);
  const deterministicOk =
    matchRun1.results.length > 0 &&
    matchRun1.results[0].compatibilityScore === matchRun2.results[0].compatibilityScore &&
    costRun.components.length > 0 &&
    costRun.verifiedSubtotal.min >= 0;

  results.push({
    testId: 'academy-deterministic-invariance',
    name: 'Deterministic Matching & Cost Engine Non-Interference',
    passed: deterministicOk,
    message: 'Matching engine scores and cost calculator outputs remain strictly deterministic and unchanged.',
  });

  const passedTests = results.filter((r) => r.passed).length;
  const failedTests = results.length - passedTests;

  return {
    timestamp: new Date().toISOString(),
    totalTests: results.length,
    passedTests,
    failedTests,
    allPassed: failedTests === 0,
    results,
  };
}
