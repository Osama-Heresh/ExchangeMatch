import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  FileText,
  GitCompare,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getCategoryLabel, getExchangeById } from '../data/exchanges';
import {
  getAssetCategoryLabel,
  getBudgetRangeLabel,
  getPriorityLabel,
  getStageLabel,
} from '../data/assessmentOptions';
import {
  AssessmentMatchingSummary,
  ExchangeMatchResult,
  MatchBucket,
} from '../types/assessment';
import { AppView } from '../types/exchange';
import { PersistedVerificationDataset } from '../types/verification';
import { getEffectiveField } from '../engine/verificationEngine';
import { buildMatchExplanationContextBundle } from '../engine/aiContextBuilder';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import type { AiMatchExplanation } from '../types/ai';
import { useI18n } from '../engine/i18n/i18nContext';
import { AiBadgeNotice } from './AiBadgeNotice';
import { StrategyReportModal } from './StrategyReportModal';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';
import { AcademyContextualLink } from './AcademyContextualLink';

interface MatchingResultsDashboardProps {
  summary: AssessmentMatchingSummary;
  shortlistedIds: string[];
  selectedCompareIds: string[];
  maxCompareLimit: number;
  compareWarning: string | null;
  verificationDataset: PersistedVerificationDataset;
  onToggleShortlist: (exchangeId: string) => void;
  onToggleCompare: (exchangeId: string) => void;
  onCompareShortlisted: () => void;
  onEditAssessment: (step?: number) => void;
  onRestartAssessment: () => void;
  onNavigate: (view: AppView) => void;
}

export function MatchingResultsDashboard({
  summary,
  shortlistedIds,
  selectedCompareIds,
  maxCompareLimit,
  compareWarning,
  verificationDataset,
  onToggleShortlist,
  onToggleCompare,
  onCompareShortlisted,
  onEditAssessment,
  onRestartAssessment,
  onNavigate,
}: MatchingResultsDashboardProps) {
  const { t, isRTL } = useI18n();
  const [activeBucketFilter, setActiveBucketFilter] = useState<'ALL' | MatchBucket>('ALL');
  const [expandedScores, setExpandedScores] = useState<Record<string, boolean>>({});
  const [matchExplanations, setMatchExplanations] = useState<Record<string, AiMatchExplanation>>({});
  const [explainingIds, setExplainingIds] = useState<Record<string, boolean>>({});
  const [explainErrors, setExplainErrors] = useState<Record<string, string>>({});
  const [strategyModalOpen, setStrategyModalOpen] = useState(false);

  const bucketMeta = useMemo<
    Record<MatchBucket, { title: string; subtitle: string; accentClass: string }>
  >(
    () => ({
      strong: {
        title: t('assessment.bucketStrong'),
        subtitle: t('assessment.bucketStrongSub'),
        accentClass: 'text-emerald-700',
      },
      potential: {
        title: t('assessment.bucketPotential'),
        subtitle: t('assessment.bucketPotentialSub'),
        accentClass: 'text-navy-900',
      },
      investigate: {
        title: t('assessment.bucketInvestigate'),
        subtitle: t('assessment.bucketInvestigateSub'),
        accentClass: 'text-amber-800',
      },
      'not-suitable': {
        title: t('assessment.bucketNotSuitable'),
        subtitle: t('assessment.bucketNotSuitableSub'),
        accentClass: 'text-slate-600',
      },
    }),
    [t]
  );

  const { assessment, normalizedWeights, results, counts } = summary;

  const groupedResults = useMemo(() => {
    const order: MatchBucket[] = ['strong', 'potential', 'investigate', 'not-suitable'];
    const filteredOrder =
      activeBucketFilter === 'ALL' ? order : order.filter((b) => b === activeBucketFilter);

    return filteredOrder.map((bucket) => ({
      bucket,
      meta: bucketMeta[bucket],
      items: results.filter((r) => r.bucket === bucket),
    }));
  }, [results, activeBucketFilter, bucketMeta]);

  const toggleScoreBreakdown = (id: string) => {
    setExpandedScores((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExplainMatch = async (match: ExchangeMatchResult) => {
    const ex = getExchangeById(match.exchangeId);
    if (!ex || explainingIds[ex.id]) return;
    setExplainErrors((prev) => ({ ...prev, [ex.id]: '' }));
    setExplainingIds((prev) => ({ ...prev, [ex.id]: true }));
    try {
      const contextBundle = buildMatchExplanationContextBundle({
        exchangeId: ex.id,
        assessment,
        matchResult: match,
        dataset: verificationDataset,
      });
      const explanation = await aiClient.explainMatch({
        exchangeId: ex.id,
        exchangeName: ex.name,
        deterministicScore: match.compatibilityScore,
        deterministicBucket: match.bucket,
        contextBundle,
      });
      setMatchExplanations((prev) => ({ ...prev, [ex.id]: explanation }));
    } catch (err) {
      setExplainErrors((prev) => ({
        ...prev,
        [ex.id]:
          err instanceof AiServiceError
            ? err.message
            : 'Unable to generate match explanation.',
      }));
    } finally {
      setExplainingIds((prev) => ({ ...prev, [ex.id]: false }));
    }
  };

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Executive Summary Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                {t('assessment.resultsTag')}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                <bdi>{assessment.projectName}</bdi>
                {assessment.tokenTicker ? <bdi> ({assessment.tokenTicker})</bdi> : ''}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                {getAssetCategoryLabel(assessment.assetCategory)} ·{' '}
                {getStageLabel(assessment.developmentStage)} ·{' '}
                <bdi>{assessment.blockchains.join(', ')}</bdi>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setStrategyModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('assessment.generateStrategyBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => onEditAssessment(1)}
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('assessment.editAssessmentBtn')}</span>
              </button>
              <button
                type="button"
                onClick={onRestartAssessment}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('assessment.restartBtn')}</span>
              </button>
            </div>
          </div>

          {/* Key Executive KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-navy-800">
            <div className="bg-navy-950/60 border border-navy-800 rounded-lg p-4">
              <p className="text-xs text-slate-400">{t('assessment.compatibleCandidates')}</p>
              <p className="font-display text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                {counts.compatibleTotal}
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {counts.strong} · {counts.potential}
              </p>
            </div>
            <div className="bg-navy-950/60 border border-navy-800 rounded-lg p-4">
              <p className="text-xs text-slate-400">{t('assessment.requiresInvestigation')}</p>
              <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {counts.investigate}
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {counts.notSuitable} {t('assessment.bucketNotSuitable')}
              </p>
            </div>
            <div className="bg-navy-950/60 border border-navy-800 rounded-lg p-4">
              <p className="text-xs text-slate-400">{t('assessment.budgetCapacity')}</p>
              <p className="font-display text-lg font-bold text-white tabular-nums mt-1 truncate">
                <bdi>{getBudgetRangeLabel(assessment.budgetRange)}</bdi>
              </p>
              <p className="text-[11px] text-slate-300 mt-1 tabular-nums">
                {assessment.expensesAlreadyCovered.length}
              </p>
            </div>
            <div className="bg-navy-950/60 border border-navy-800 rounded-lg p-4">
              <p className="text-xs text-slate-400">{t('assessment.primaryPriority')}</p>
              <p className="font-display text-lg font-bold text-white mt-1 truncate">
                {getPriorityLabel(assessment.primaryPriority)}
              </p>
              <p className="text-[11px] text-slate-300 mt-1">
                100%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Important Interpretation & Non-Acceptance Notice */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
          <Info className="w-5 h-5 text-navy-900 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-slate-700 space-y-2">
            <p className="font-semibold text-navy-900">
              {t('assessment.scoreDisclaimerTitle')}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {t('assessment.scoreDisclaimerBody')}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <AcademyContextualLink conceptId="suitability-score" onNavigate={onNavigate} variant="subtle" />
              <span className="text-slate-300">·</span>
              <AcademyContextualLink conceptId="listing" onNavigate={onNavigate} variant="subtle" />
              <span className="text-slate-300">·</span>
              <AcademyContextualLink conceptId="liquidity" onNavigate={onNavigate} variant="subtle" />
            </div>
          </div>
        </div>

        {summary.requiresLegalReview && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 flex items-start gap-3.5 text-amber-950">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-semibold">{t('assessment.legalReviewRequiredTitle')}</p>
              <p className="text-amber-900 leading-relaxed">
                {t('assessment.legalReviewRequiredBody')}
              </p>
            </div>
          </div>
        )}

        {/* Obstacles & Suggested Next Steps + Weight Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-navy-900">
              {t('assessment.obstaclesHeading')}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {summary.mainObstacles.map((obs) => (
                <li key={obs} className="flex items-start gap-2.5">
                  <span className="text-amber-700 font-mono shrink-0">!</span>
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-navy-900">
              {t('assessment.nextStepsHeading')}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {summary.suggestedNextSteps.map((step, i) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-emerald-700 shrink-0 mt-0.5">
                    0{i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Active Weight Calibration Strip */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-navy-900">
              {t('assessment.weightsStripHeading')}
            </h2>
            <button
              type="button"
              onClick={() => onEditAssessment(7)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              {t('assessment.adjustPrioritiesBtn')}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs tabular-nums">
            <div>
              <span className="text-slate-500 block">Eligibility</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.eligibilityCompatibility}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Affordability</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.financialAffordability}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Processing Time</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.processingTime}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Market Exposure</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.marketExposure}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Liquidity</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.liquidityIndicators}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Regulatory / Geo</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.regulatoryGeographic}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Documentation</span>
              <span className="font-mono font-semibold text-navy-900">
                {normalizedWeights.documentationReadiness}%
              </span>
            </div>
          </div>
        </div>

        {/* Shortlist & Filter Controls Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(
              [
                { id: 'ALL', label: t('assessment.allVenuesTab', { count: results.length }) },
                { id: 'strong', label: t('assessment.strongTab', { count: counts.strong }) },
                { id: 'potential', label: t('assessment.potentialTab', { count: counts.potential }) },
                { id: 'investigate', label: t('assessment.investigateTab', { count: counts.investigate }) },
                { id: 'not-suitable', label: t('assessment.notSuitableTab', { count: counts.notSuitable }) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveBucketFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  activeBucketFilter === tab.id
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {t('assessment.shortlistedLabel')}{' '}
              <strong className="text-navy-900">{shortlistedIds.length}</strong>
            </span>
            <button
              type="button"
              onClick={onCompareShortlisted}
              disabled={shortlistedIds.length < 2}
              className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                shortlistedIds.length >= 2
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {shortlistedIds.length >= 2
                  ? t('assessment.compareShortlisted', {
                      count: Math.min(shortlistedIds.length, maxCompareLimit),
                    })
                  : t('assessment.shortlistToCompare')}
              </span>
            </button>
          </div>
        </div>

        {compareWarning && (
          <div
            role="status"
            className="px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium"
          >
            {compareWarning}
          </div>
        )}

        {/* Grouped Matching Results */}
        <div className="space-y-10">
          {groupedResults.map((group) => (
            <section key={group.bucket} className="space-y-4">
              <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className={`font-display text-xl font-bold ${group.meta.accentClass}`}>
                    {group.meta.title} ({group.items.length})
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{group.meta.subtitle}</p>
                </div>
              </div>

              {group.items.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  {t('assessment.noVenuesInGroup', { title: group.meta.title })}
                </div>
              ) : (
                <div className="space-y-4">
                  {group.items.map((match: ExchangeMatchResult) => {
                    const exchange = getExchangeById(match.exchangeId);
                    if (!exchange) return null;
                    const isShortlisted = shortlistedIds.includes(exchange.id);
                    const isComparing = selectedCompareIds.includes(exchange.id);
                    const isExpanded = Boolean(expandedScores[exchange.id]);

                    return (
                      <article
                        key={exchange.id}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                      >
                        {/* Result Header */}
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5">
                            <VenueMonogram
                              shortCode={exchange.shortCode}
                              category={exchange.category}
                              size="md"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate({ page: 'profile', exchangeId: exchange.id })
                                  }
                                  className="font-display text-lg font-bold text-navy-900 hover:text-emerald-700 text-start cursor-pointer"
                                >
                                  <bdi>{exchange.name}</bdi>
                                </button>
                                <span className="text-xs text-slate-500">
                                  · {getCategoryLabel(exchange.category)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {match.eligibilityLabel} · {t('assessment.dataConfidenceLabel')}{' '}
                                <span className="font-semibold text-navy-900">
                                  {match.dataConfidence}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <div
                              className="text-end pe-3 border-e border-slate-200"
                              title={match.dataQualityExplanation}
                            >
                              <span className="text-[11px] font-medium text-slate-500 block">
                                {t('assessment.dataQualityLabel')}
                              </span>
                              <span className="font-mono text-base font-bold text-slate-700 tabular-nums">
                                {match.dataQualityScore}/100
                              </span>
                            </div>

                            <div className="text-end">
                              <span className="text-[11px] font-medium text-slate-500 block">
                                {t('assessment.suitabilityScore')}
                              </span>
                              <span className="font-display text-2xl font-bold text-navy-900 tabular-nums">
                                {match.compatibilityScore}/100
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onToggleShortlist(exchange.id)}
                                className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                  isShortlisted
                                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                                    : 'bg-white border-slate-300 text-navy-900 hover:border-navy-900'
                                }`}
                              >
                                {isShortlisted ? (
                                  <>
                                    <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t('assessment.shortlisted')}</span>
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t('assessment.actionShortlist')}</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleCompare(exchange.id)}
                                className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                  isComparing
                                    ? 'bg-navy-900 border-navy-900 text-white'
                                    : 'bg-white border-slate-300 text-slate-700 hover:border-navy-900'
                                }`}
                              >
                                {isComparing ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                                    <span>{t('assessment.comparingLabel')}</span>
                                  </>
                                ) : (
                                  <>
                                    <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t('assessment.compareAction')}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Field-Level Provenance Indicators & Alerts */}
                        {(() => {
                          const chainsProv = getEffectiveField(
                            verificationDataset,
                            exchange.id,
                            'supportedBlockchains'
                          );
                          const feeProv = getEffectiveField(
                            verificationDataset,
                            exchange.id,
                            'listingFees'
                          );
                          const timeProv = getEffectiveField(
                            verificationDataset,
                            exchange.id,
                            'publishedProcessingTime'
                          );
                          const regProv = getEffectiveField(
                            verificationDataset,
                            exchange.id,
                            'regulatoryRegistrations'
                          );
                          return (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2.5">
                                {chainsProv && (
                                  <VerificationIndicator
                                    label="Blockchains"
                                    field={chainsProv.field}
                                    freshness={chainsProv.freshness}
                                    compact
                                  />
                                )}
                                {feeProv && (
                                  <VerificationIndicator
                                    label="Listing Fee"
                                    field={feeProv.field}
                                    freshness={feeProv.freshness}
                                    compact
                                  />
                                )}
                                {timeProv && (
                                  <VerificationIndicator
                                    label="Processing Time"
                                    field={timeProv.field}
                                    freshness={timeProv.freshness}
                                    compact
                                  />
                                )}
                                {regProv && (
                                  <VerificationIndicator
                                    label="Regulatory"
                                    field={regProv.field}
                                    freshness={regProv.freshness}
                                    compact
                                  />
                                )}
                              </div>
                              {match.provenanceAlerts.length > 0 && (
                                <p className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-3 py-1.5">
                                  {t('assessment.provenanceAlertLabel')} {match.provenanceAlerts.join(' · ')}
                                </p>
                              )}
                            </div>
                          );
                        })()}

                        {/* Grounded Natural-Language Explanation */}
                        <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">
                          {match.explanation}
                        </p>

                        {/* Core Structured Specs Row */}
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs pt-1">
                          <div>
                            <dt className="text-slate-500">{t('assessment.blockchainAlignmentLabel')}</dt>
                            <dd className="font-semibold text-navy-900 mt-0.5">
                              {match.matchingChains.length > 0
                                ? <bdi>{`${match.matchingChains.join(', ')} (${exchange.supportedChains.length})`}</bdi>
                                : <bdi>{exchange.supportedChains.slice(0, 3).join(', ')}</bdi>}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('assessment.costAvailabilityLabel')}</dt>
                            <dd className="font-semibold text-navy-900 mt-0.5">
                              {match.costAvailability}
                            </dd>
                            <dd className="text-[11px] font-mono text-slate-600 mt-0.5">
                              <bdi>{match.estimatedCostRange}</bdi>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('assessment.timelineAvailabilityLabel')}</dt>
                            <dd className="font-semibold text-navy-900 mt-0.5">
                              {match.timelineAvailability}
                            </dd>
                            <dd className="text-[11px] font-mono text-slate-600 mt-0.5">
                              <bdi>{match.estimatedTimelineRange}</bdi>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('assessment.financialScheduleBasisLabel')}</dt>
                            <dd className="font-medium text-navy-900 mt-0.5">
                              {match.financialSuitability}
                            </dd>
                            <dd className="text-[11px] text-slate-600 mt-0.5">
                              {match.processingTimeInfo}
                            </dd>
                          </div>
                        </dl>

                        {/* Reasons, Obstacles & Missing Information */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-slate-100 text-xs">
                          <div className="space-y-1.5">
                            <h3 className="font-semibold text-emerald-800">{t('assessment.keyStrengths')}</h3>
                            <ul className="space-y-1 text-slate-700">
                              {match.reasonsForMatch.map((r) => (
                                <li key={r}>• {r}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="font-semibold text-amber-800">{t('assessment.potentialGaps')}</h3>
                            {match.potentialObstacles.length === 0 ? (
                              <p className="text-slate-500">{t('assessment.noTechnicalBlockers')}</p>
                            ) : (
                              <ul className="space-y-1 text-slate-700">
                                {match.potentialObstacles.map((o) => (
                                  <li key={o}>• {o}</li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="font-semibold text-slate-700">{t('assessment.missingInfoLabel')}</h3>
                            <ul className="space-y-1 font-mono text-[11px] text-slate-600">
                              {match.missingInformation.slice(0, 4).map((m) => (
                                <li key={m}>• {m}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Expandable Score Breakdown & Profile/Intelligence/Website Links */}
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-4">
                            <button
                              type="button"
                              onClick={() => toggleScoreBreakdown(exchange.id)}
                              className="text-xs font-semibold text-navy-900 hover:text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>
                                {isExpanded
                                  ? t('assessment.hideScoreBreakdown')
                                  : t('assessment.inspectScoreBreakdown')}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(explainingIds[exchange.id])}
                              onClick={() => void handleExplainMatch(match)}
                              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {explainingIds[exchange.id] ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" aria-hidden="true" />
                                  <span>{t('assessment.explainingMatch')}</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                  <span>{t('assessment.explainMatchBtn')}</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ page: 'cost-calculator', exchangeId: exchange.id })
                              }
                              className="text-navy-900 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
                            >
                              {t('assessment.costCalculatorLink')}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  page: 'timeline-intelligence',
                                  exchangeId: exchange.id,
                                })
                              }
                              className="text-navy-900 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
                            >
                              {t('assessment.timelineModelLink')}
                            </button>
                            <a
                              href={`https://${exchange.officialDomain}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 hover:text-navy-900 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <bdi>{exchange.officialDomain}</bdi>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ page: 'profile', exchangeId: exchange.id })
                              }
                              className="text-emerald-700 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
                            >
                              {t('assessment.openVenueProfile')} {isRTL ? '←' : '→'}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 overflow-x-auto">
                            <table className="w-full text-start text-xs border-collapse">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                  <th className="py-2 pe-4">Criterion</th>
                                  <th className="py-2 px-3 text-end">Weight</th>
                                  <th className="py-2 px-3 text-end">Raw Score</th>
                                  <th className="py-2 px-3 text-end">Contribution</th>
                                  <th className="py-2 ps-4">Basis</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 tabular-nums">
                                {match.criteriaBreakdown.map((c) => (
                                  <tr key={c.key}>
                                    <td className="py-2 pe-4 font-semibold text-navy-900 whitespace-nowrap">
                                      {c.label}
                                    </td>
                                    <td className="py-2 px-3 text-end font-mono text-slate-600">
                                      {c.weight}%
                                    </td>
                                    <td className="py-2 px-3 text-end font-mono text-navy-900">
                                      {c.rawScore}/100
                                    </td>
                                    <td className="py-2 px-3 text-end font-mono font-semibold text-emerald-700">
                                      {c.weightedContribution.toFixed(1)}
                                    </td>
                                    <td className="py-2 ps-4 text-slate-600">{c.rationale}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {explainErrors[exchange.id] && (
                          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                            {explainErrors[exchange.id]}
                          </div>
                        )}

                        {matchExplanations[exchange.id] && (() => {
                          const aiExp = matchExplanations[exchange.id];
                          return (
                            <div className="bg-slate-50 border border-emerald-300 rounded-lg p-5 space-y-4">
                              <AiBadgeNotice
                                meta={aiExp.meta}
                                label={`AI Match Explanation · Preserves Deterministic Score (${aiExp.deterministicScore}/100)`}
                                compact
                              />
                              <p className="text-xs sm:text-sm text-navy-900 leading-relaxed font-medium">
                                {aiExp.matchSummary}
                              </p>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 rounded bg-white border border-slate-200 space-y-1">
                                  <p className="font-bold text-navy-900">Blockchain &amp; Token Standards</p>
                                  <p className="text-slate-700">{aiExp.blockchainAlignment}</p>
                                  <p className="text-slate-600">{aiExp.tokenStandardSupport}</p>
                                </div>
                                <div className="p-3 rounded bg-white border border-slate-200 space-y-1">
                                  <p className="font-bold text-navy-900">Asset Category &amp; Stage</p>
                                  <p className="text-slate-700">{aiExp.assetCategoryConsiderations}</p>
                                  <p className="text-slate-600">{aiExp.stageReadiness}</p>
                                </div>
                                <div className="p-3 rounded bg-white border border-slate-200 space-y-1">
                                  <p className="font-bold text-navy-900">Budget &amp; Timeline</p>
                                  <p className="text-slate-700">{aiExp.budgetComparison}</p>
                                  <p className="text-slate-600">{aiExp.timelineOverview}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded bg-amber-50/70 border border-amber-200 space-y-1">
                                  <p className="font-bold text-amber-950">Undisclosed Facts &amp; Missing Evidence</p>
                                  <ul className="space-y-1 text-amber-900">
                                    {[...aiExp.undisclosedFacts, ...aiExp.missingEvidence].slice(0, 6).map((u, idx) => (
                                      <li key={idx}>• {u}</li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="p-3 rounded bg-white border border-slate-200 space-y-1">
                                  <p className="font-bold text-navy-900">Founder Next Steps</p>
                                  <ul className="space-y-1 text-slate-700">
                                    {aiExp.nextSteps.map((s, idx) => (
                                      <li key={idx}>• {s}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      <StrategyReportModal
        isOpen={strategyModalOpen}
        onClose={() => setStrategyModalOpen(false)}
        assessment={assessment}
        defaultExchangeIds={
          shortlistedIds.length > 0
            ? shortlistedIds.slice(0, 5)
            : results.filter((r) => r.bucket !== 'not-suitable').slice(0, 3).map((r) => r.exchangeId)
        }
        verificationDataset={verificationDataset}
      />
    </div>
  );
}
