import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Download,
  Info,
  RotateCcw,
} from 'lucide-react';
import { getListingTimelineRecord } from '../data/costTimelineRecords';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import {
  buildTimelineComparisonCsv,
  calculateListingTimeline,
  compareExchangeTimelines,
  formatDurationLabel,
} from '../engine/timelineCalculator';
import { ProjectAssessment } from '../types/assessment';
import { AppView, VenueCategory } from '../types/exchange';
import { TimelineCalculationInput, TimelineStageId } from '../types/intelligence';
import { PersistedVerificationDataset } from '../types/verification';
import { getEffectiveField } from '../engine/verificationEngine';
import { useI18n } from '../engine/i18n/i18nContext';
import { AiCostTimelinePanel } from './AiCostTimelinePanel';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';

interface ListingTimelineIntelligenceProps {
  timelineInput: TimelineCalculationInput;
  assessment: ProjectAssessment | null;
  hasCompletedAssessment: boolean;
  compareVenueIds: string[];
  verificationDataset: PersistedVerificationDataset;
  onUpdateInput: (next: TimelineCalculationInput) => void;
  onUpdateCompareIds: (ids: string[]) => void;
  onResetTimeline: () => void;
  onNavigate: (view: AppView) => void;
}

export function ListingTimelineIntelligence({
  timelineInput,
  assessment,
  hasCompletedAssessment,
  compareVenueIds,
  verificationDataset,
  onUpdateInput,
  onUpdateCompareIds,
  onResetTimeline,
  onNavigate,
}: ListingTimelineIntelligenceProps) {
  const { t, isRTL } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | VenueCategory>('ALL');
  const [addCompareId, setAddCompareId] = useState('');

  const filteredExchanges = useMemo(() => {
    if (categoryFilter === 'ALL') return EXCHANGES;
    return EXCHANGES.filter((e) => e.category === categoryFilter);
  }, [categoryFilter]);

  const exchange = useMemo(
    () => getExchangeById(timelineInput.exchangeId) ?? EXCHANGES[0],
    [timelineInput.exchangeId]
  );

  const timelineRecord = useMemo(
    () => getListingTimelineRecord(exchange.id),
    [exchange.id]
  );

  const result = useMemo(
    () => calculateListingTimeline(timelineInput, assessment, verificationDataset),
    [timelineInput, assessment, verificationDataset]
  );

  const timelineProvenance = useMemo(
    () => getEffectiveField(verificationDataset, exchange.id, 'publishedProcessingTime'),
    [verificationDataset, exchange.id]
  );

  const activeCompareIds = useMemo(() => {
    const base = compareVenueIds.includes(exchange.id)
      ? compareVenueIds
      : [exchange.id, ...compareVenueIds];
    return base.slice(0, 5);
  }, [compareVenueIds, exchange.id]);

  const comparison = useMemo(
    () =>
      compareExchangeTimelines(
        activeCompareIds,
        timelineInput.displayUnit,
        timelineInput.useProjectAssessment,
        timelineInput.useIllustrativeEstimates,
        assessment
      ),
    [
      activeCompareIds,
      timelineInput.displayUnit,
      timelineInput.useProjectAssessment,
      timelineInput.useIllustrativeEstimates,
      assessment,
    ]
  );

  const handleStageOverride = (
    stageId: TimelineStageId,
    field: 'minDays' | 'maxDays',
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    const numeric = trimmed === '' ? null : Math.max(0, Number(trimmed));
    const current = timelineInput.stageOverrides[stageId] ?? {
      minDays: null,
      maxDays: null,
    };
    const nextOverride = {
      ...current,
      [field]: Number.isNaN(numeric) ? null : numeric,
    };
    const nextOverrides = { ...timelineInput.stageOverrides };
    if (nextOverride.minDays === null && nextOverride.maxDays === null) {
      delete nextOverrides[stageId];
    } else {
      nextOverrides[stageId] = nextOverride;
    }
    onUpdateInput({ ...timelineInput, stageOverrides: nextOverrides });
  };

  const handleExportCsv = () => {
    const csv = buildTimelineComparisonCsv(comparison);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exchangematch-timeline-comparison-${comparison.results.length}-venues.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const unitLabel =
    timelineInput.displayUnit === 'calendar-days'
      ? t('intelligence.calendarDays')
      : t('intelligence.businessDays');

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-emerald-400">
              {t('intelligence.timelineBannerTag')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {hasCompletedAssessment && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'find-exchange' })}
                  className="text-xs font-semibold text-emerald-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  {isRTL ? (
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{t('intelligence.returnToMatchingBtn')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetTimeline}
                className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('intelligence.resetTimelineBtn')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {t('intelligence.timelineTitle')}
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                {t('intelligence.timelineSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'cost-calculator', exchangeId: exchange.id })
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {t('intelligence.openCostCalcBtn')}
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'profile', exchangeId: exchange.id })
                }
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {t('intelligence.openVenueProfileBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-3">
              {t('intelligence.timelineControlsTitle')}
            </h2>

            {/* Category Filter */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">
                {t('intelligence.venueTypeLabel')}
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['ALL', 'CEX', 'DEX', 'NFT'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? 'bg-navy-900 text-white'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Exchange Selector */}
            <div className="space-y-1.5">
              <label htmlFor="timeline-exchange-select" className="block text-xs font-semibold text-navy-900">
                {t('intelligence.selectedExchangeSimple')}
              </label>
              <select
                id="timeline-exchange-select"
                value={exchange.id}
                onChange={(e) =>
                  onUpdateInput({ ...timelineInput, exchangeId: e.target.value })
                }
                className="w-full h-11 px-3 text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600 cursor-pointer"
              >
                {filteredExchanges.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Calendar vs Business Days Switch */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-navy-900 block">
                {t('intelligence.displayTimeUnitLabel')}
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'calendar-days', label: t('intelligence.calendarDays') },
                    { id: 'business-days', label: t('intelligence.businessDays') },
                  ] as const
                ).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() =>
                      onUpdateInput({ ...timelineInput, displayUnit: u.id })
                    }
                    className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      timelineInput.displayUnit === u.id
                        ? 'bg-navy-900 text-white'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Project Assessment Sync */}
            {assessment && assessment.projectName.trim() && (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={timelineInput.useProjectAssessment}
                    onChange={(e) =>
                      onUpdateInput({
                        ...timelineInput,
                        useProjectAssessment: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                  />
                  <div>
                    <span className="font-semibold text-navy-900 block">
                      {t('intelligence.usePrepStageLabel', { name: assessment.projectName })}
                    </span>
                    <span className="text-slate-600">
                      {t('intelligence.usePrepStageSub')}
                    </span>
                  </div>
                </label>
              </div>
            )}

            {/* Illustrative Planning Scenario Toggle */}
            <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={timelineInput.useIllustrativeEstimates}
                  onChange={(e) =>
                    onUpdateInput({
                      ...timelineInput,
                      useIllustrativeEstimates: e.target.checked,
                    })
                  }
                  className="w-4 h-4 mt-0.5 rounded border-amber-400 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-navy-900 block">
                    {t('intelligence.loadIllustrativeLabel')}
                  </span>
                  <span className="text-amber-900 leading-relaxed block mt-0.5">
                    {t('intelligence.loadIllustrativeSub')}
                  </span>
                </div>
              </label>
            </div>

            {/* Ownership Summary */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs">
              <h3 className="font-semibold text-navy-900">{t('intelligence.timeControlOwnership')}</h3>
              <div className="space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-600">{t('intelligence.exchangeControlled')}</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.exchange.unknownCount > 0
                      ? `${result.ownershipBreakdown.exchange.unknownCount} ${t('common.undisclosedBadge')}`
                      : formatDurationLabel(
                          result.ownershipBreakdown.exchange.min,
                          result.ownershipBreakdown.exchange.max,
                          timelineInput.displayUnit
                        )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{t('intelligence.projectControlled')}</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.project.unknownCount > 0
                      ? `${result.ownershipBreakdown.project.unknownCount} ${t('common.undisclosedBadge')}`
                      : formatDurationLabel(
                          result.ownershipBreakdown.project.min,
                          result.ownershipBreakdown.project.max,
                          timelineInput.displayUnit
                        )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{t('intelligence.externalControlled')}</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.external.unknownCount > 0
                      ? `${result.ownershipBreakdown.external.unknownCount} ${t('common.undisclosedBadge')}`
                      : formatDurationLabel(
                          result.ownershipBreakdown.external.min,
                          result.ownershipBreakdown.external.max,
                          timelineInput.displayUnit
                        )}
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Timeline Breakdown Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Summary KPI Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3.5">
                  <VenueMonogram
                    shortCode={exchange.shortCode}
                    category={exchange.category}
                    size="md"
                  />
                  <div>
                    <h2 className="font-display text-xl font-bold text-navy-900">
                      <bdi>{exchange.name}</bdi>
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {getCategoryLabel(exchange.category)} · {result.availabilityLabel}
                    </p>
                  </div>
                </div>
                <div className="text-start sm:text-end text-xs text-slate-500 space-y-1.5">
                  <p>
                    {t('intelligence.confidenceLabel')}{' '}
                    <strong className="text-navy-900">{result.confidence}</strong>
                  </p>
                  {timelineProvenance && (
                    <div className="flex sm:justify-end">
                      <VerificationIndicator
                        label={t('compare.processingTimeProvenance')}
                        field={timelineProvenance.field}
                        freshness={timelineProvenance.freshness}
                        compact
                      />
                    </div>
                  )}
                </div>
              </div>

              {timelineRecord && (
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {timelineRecord.summaryNote}
                </p>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.earliestLaunchKpi')}</p>
                  <p className="font-display text-lg font-bold text-emerald-700 mt-1">
                    {result.earliestLaunchDays !== null
                      ? `${result.earliestLaunchDays} ${unitLabel}`
                      : t('common.undisclosedBadge')}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.expectedRangeKpi')}</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.expectedRangeMinDays !== null &&
                    result.expectedRangeMaxDays !== null
                      ? `${result.expectedRangeMinDays}–${result.expectedRangeMaxDays} ${unitLabel}`
                      : t('intelligence.insufficientData')}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.potentialDelayedKpi')}</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.potentialDelayedDays !== null
                      ? `${result.potentialDelayedDays} ${unitLabel}`
                      : t('common.undisclosedBadge')}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.overlapSavedKpi')}</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.overlapSavedMaxDays !== null
                      ? `${result.overlapSavedMaxDays} ${unitLabel}`
                      : t('common.notAvailable')}
                  </p>
                </div>
              </div>

              {result.insufficientDataReason && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{result.insufficientDataReason}</span>
                </div>
              )}

              {result.isIllustrativeOnly && (
                <div className="p-4 rounded-lg bg-slate-100 border border-slate-300 text-xs text-navy-900 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-navy-900 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>{t('intelligence.illustrativeNoticeTitle')}</strong>{' '}
                    {t('intelligence.illustrativeNoticeBody', { name: exchange.name })}
                  </span>
                </div>
              )}
            </div>

            {/* Critical Path Gantt & 9-Stage Schedule */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-navy-900">
                    {t('intelligence.scheduleHeading')}
                  </h3>
                </div>
                <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </div>

              <div className="divide-y divide-slate-200">
                {result.stages.map((stage) => {
                  const override = timelineInput.stageOverrides[stage.id];
                  const totalMax = Math.max(1, result.potentialDelayedDays ?? 1);
                  const barLeftPct =
                    stage.earliestStartMax !== null
                      ? Math.round((stage.earliestStartMax / totalMax) * 100)
                      : 0;
                  const barWidthPct =
                    stage.earliestFinishMax !== null && stage.earliestStartMax !== null
                      ? Math.max(
                          4,
                          Math.round(
                            ((stage.earliestFinishMax - stage.earliestStartMax) / totalMax) *
                              100
                          )
                        )
                      : 0;

                  return (
                    <div
                      key={stage.id}
                      className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                    >
                      <div className="md:col-span-5 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-emerald-700">
                            0{stage.order}.
                          </span>
                          <span className="font-display font-semibold text-sm text-navy-900">
                            {stage.label}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            · {stage.owner === 'exchange' ? 'Exchange' : stage.owner === 'project' ? 'Project' : 'External'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{stage.notes}</p>
                        {stage.overlapsWith.length > 0 && stage.isApplicable && (
                          <p className="text-[11px] text-emerald-700 font-medium">
                            {t('intelligence.runsInParallelWith')} {stage.overlapsWith.join(', ')}
                          </p>
                        )}
                        <p className="text-[11px] font-mono text-slate-400">
                          {stage.effectiveStatus} · {stage.confidence}
                        </p>
                      </div>

                      {/* Visual Schedule Bar */}
                      <div className="md:col-span-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="font-mono font-semibold text-navy-900">
                            {!stage.isApplicable
                              ? t('intelligence.notApplicable')
                              : formatDurationLabel(
                                  stage.effectiveMinDays,
                                  stage.effectiveMaxDays,
                                  timelineInput.displayUnit
                                )}
                          </span>
                          {stage.isCriticalPath && stage.isApplicable && (
                            <span className="text-[11px] font-semibold text-navy-900">
                              {t('intelligence.criticalPathLabel')}
                            </span>
                          )}
                        </div>
                        {stage.isApplicable &&
                        result.hasSufficientTimelineData &&
                        stage.effectiveMaxDays !== null ? (
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                            <div
                              className={`h-full rounded-full ${
                                stage.isCriticalPath ? 'bg-navy-900' : 'bg-emerald-500'
                              }`}
                              style={{
                                marginInlineStart: `${barLeftPct}%`,
                                width: `${Math.min(100 - barLeftPct, barWidthPct)}%`,
                              }}
                            />
                          </div>
                        ) : (
                          <div className="h-2.5 w-full bg-slate-100 rounded-full" />
                        )}
                      </div>

                      {/* Custom Override Inputs */}
                      <div className="md:col-span-3">
                        {stage.isApplicable ? (
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor={`tl-min-${stage.id}`}
                                className="block text-[10px] font-medium text-slate-500 mb-0.5"
                              >
                                Min ({timelineInput.displayUnit === 'calendar-days' ? 'cal' : 'bus'} d)
                              </label>
                              <input
                                id={`tl-min-${stage.id}`}
                                type="number"
                                min={0}
                                value={override?.minDays ?? ''}
                                onChange={(e) =>
                                  handleStageOverride(stage.id, 'minDays', e.target.value)
                                }
                                placeholder="Est."
                                className="w-full h-9 px-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`tl-max-${stage.id}`}
                                className="block text-[10px] font-medium text-slate-500 mb-0.5"
                              >
                                Max ({timelineInput.displayUnit === 'calendar-days' ? 'cal' : 'bus'} d)
                              </label>
                              <input
                                id={`tl-max-${stage.id}`}
                                type="number"
                                min={0}
                                value={override?.maxDays ?? ''}
                                onChange={(e) =>
                                  handleStageOverride(stage.id, 'maxDays', e.target.value)
                                }
                                placeholder="Est."
                                className="w-full h-9 px-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {t('intelligence.skippedForProtocol')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Dependencies & Delay Drivers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-navy-900">
                  {t('intelligence.criticalDependenciesTitle')}
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  {result.criticalDependencies.map((dep) => (
                    <li key={dep}>• {dep}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-navy-900">
                  {t('intelligence.mainDelayCausesTitle')}
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  {result.mainDelayCauses.map((cause) => (
                    <li key={cause}>• {cause}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* AI Critical-Path Timeline Explanation */}
        <AiCostTimelinePanel
          focus="timeline"
          exchangeId={exchange.id}
          exchangeName={exchange.name}
          verificationDataset={verificationDataset}
          assessment={assessment}
          timelineInput={timelineInput}
          timelineResult={result}
        />

        {/* 2-5 Venue Timeline Comparison */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                {t('intelligence.multiTimelineTitle', { count: comparison.results.length })}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {comparison.results.length < 5 && (
                <select
                  aria-label="Add exchange to timeline comparison"
                  value={addCompareId}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    const next = Array.from(new Set([...compareVenueIds, id])).slice(0, 5);
                    onUpdateCompareIds(next);
                    setAddCompareId('');
                  }}
                  className="h-9 px-3 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-navy-900 cursor-pointer"
                >
                  <option value="">{t('compare.addVenuePlaceholder')}</option>
                  {EXCHANGES.filter(
                    (ex) => !comparison.results.some((r) => r.exchangeId === ex.id)
                  ).map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} ({ex.category})
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                className="h-9 px-4 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('intelligence.exportTimelineCsvBtn')}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3.5 px-6">{t('intelligence.thExchange')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thType')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thTimelineAvailability')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thEarliestLaunch')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thPotentialDelayed')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thRouteHighlights')}</th>
                  <th className="py-3.5 px-6 text-end">{t('intelligence.thAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {comparison.results.map((item) => {
                  const isShortest =
                    comparison.shortestRouteExchangeId === item.exchangeId;
                  const isPredictable =
                    comparison.mostPredictableExchangeId === item.exchangeId;
                  const isUndisclosed = comparison.undisclosedExchangeIds.includes(
                    item.exchangeId
                  );
                  const needsPrep = comparison.extraPrepExchangeIds.includes(
                    item.exchangeId
                  );

                  const highlights: string[] = [];
                  if (isShortest) highlights.push('Shortest estimated route');
                  if (isPredictable) highlights.push('Most predictable range');
                  if (isUndisclosed) highlights.push('Undisclosed exchange timeline');
                  if (needsPrep) highlights.push('Requires extra preparation');

                  return (
                    <tr key={item.exchangeId} className="hover:bg-slate-50">
                      <td className="py-3.5 px-6 font-display font-semibold text-navy-900">
                        <bdi>{item.exchangeName}</bdi>
                      </td>
                      <td className="py-3.5 px-4 font-mono">{item.category}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {item.result.availabilityLabel}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-emerald-700">
                        {item.result.earliestLaunchDays !== null
                          ? `${item.result.earliestLaunchDays} ${unitLabel}`
                          : t('profile.unknownNotDisclosed')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-navy-900">
                        {item.result.potentialDelayedDays !== null
                          ? `${item.result.potentialDelayedDays} ${unitLabel}`
                          : t('profile.unknownNotDisclosed')}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {highlights.length > 0 ? highlights.join(' · ') : '—'}
                      </td>
                      <td className="py-3.5 px-6 text-end">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateInput({
                              ...timelineInput,
                              exchangeId: item.exchangeId,
                            })
                          }
                          className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          {t('intelligence.inspectBtn')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
