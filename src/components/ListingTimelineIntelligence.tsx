import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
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
    timelineInput.displayUnit === 'calendar-days' ? 'calendar days' : 'business days';

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-emerald-400">
              Phase 2.2 · Listing Timeline Intelligence
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {hasCompletedAssessment && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'find-exchange' })}
                  className="text-xs font-semibold text-emerald-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Return to Matching Results</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetTimeline}
                className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Timeline</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Listing Timeline Intelligence
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Model critical-path durations across all 9 onboarding stages with parallel overlap handling, ownership splits, and 2–5 venue comparison.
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
                Open Cost Calculator
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'profile', exchangeId: exchange.id })
                }
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
              >
                Open Venue Profile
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
              Timeline Controls
            </h2>

            {/* Category Filter */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">Venue Type</span>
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
                Selected Exchange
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
                Display Time Unit
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'calendar-days', label: 'Calendar days' },
                    { id: 'business-days', label: 'Business days' },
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
                      Use Project Preparation Stage ({assessment.projectName})
                    </span>
                    <span className="text-slate-600">
                      Calibrates Stage 01 preparation from your project stage and audit readiness.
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
                    Load Illustrative Planning Scenario
                  </span>
                  <span className="text-amber-900 leading-relaxed block mt-0.5">
                    Populates clearly marked industry-informed estimates for undisclosed stages so you can visualize critical-path overlaps. Never represents an official SLA.
                  </span>
                </div>
              </label>
            </div>

            {/* Ownership Summary */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs">
              <h3 className="font-semibold text-navy-900">Time Control Ownership</h3>
              <div className="space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-600">Exchange-controlled stages:</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.exchange.unknownCount > 0
                      ? `${result.ownershipBreakdown.exchange.unknownCount} undisclosed`
                      : formatDurationLabel(
                          result.ownershipBreakdown.exchange.min,
                          result.ownershipBreakdown.exchange.max,
                          timelineInput.displayUnit
                        )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Project-controlled stages:</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.project.unknownCount > 0
                      ? `${result.ownershipBreakdown.project.unknownCount} undisclosed`
                      : formatDurationLabel(
                          result.ownershipBreakdown.project.min,
                          result.ownershipBreakdown.project.max,
                          timelineInput.displayUnit
                        )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">External-party stages:</span>
                  <span className="font-mono font-semibold text-navy-900">
                    {result.ownershipBreakdown.external.unknownCount > 0
                      ? `${result.ownershipBreakdown.external.unknownCount} undisclosed`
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
                      {exchange.name}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {getCategoryLabel(exchange.category)} · {result.availabilityLabel}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right text-xs text-slate-500 space-y-1.5">
                  <p>
                    Confidence: <strong className="text-navy-900">{result.confidence}</strong>
                  </p>
                  {timelineProvenance && (
                    <div className="flex sm:justify-end">
                      <VerificationIndicator
                        label="Timeline Provenance"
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
                  <p className="text-xs text-slate-500">Earliest Possible Launch</p>
                  <p className="font-display text-lg font-bold text-emerald-700 mt-1">
                    {result.earliestLaunchDays !== null
                      ? `${result.earliestLaunchDays} ${unitLabel}`
                      : 'Undisclosed'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Critical-path minimum</p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Expected Planning Range</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.expectedRangeMinDays !== null &&
                    result.expectedRangeMaxDays !== null
                      ? `${result.expectedRangeMinDays}–${result.expectedRangeMaxDays} ${unitLabel}`
                      : 'Insufficient data'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Non-guaranteed estimate</p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Potential Delayed Launch</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.potentialDelayedDays !== null
                      ? `${result.potentialDelayedDays} ${unitLabel}`
                      : 'Undisclosed'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Critical-path maximum</p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Overlap Time Saved</p>
                  <p className="font-display text-lg font-bold text-navy-900 mt-1">
                    {result.overlapSavedMaxDays !== null
                      ? `${result.overlapSavedMaxDays} ${unitLabel}`
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Parallel stages not double-counted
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
                    <strong>Illustrative Planning Mode Active:</strong> Because {exchange.name} does not publish official application timelines, these durations are industry-informed planning estimates and not a guaranteed service level.
                  </span>
                </div>
              )}
            </div>

            {/* Critical Path Gantt & 9-Stage Schedule */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-navy-900">
                    9-Stage Onboarding Schedule &amp; Critical Path
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Stages 04, 05, and 06 run in parallel where applicable. Enter custom {unitLabel} below to model your own schedule.
                  </p>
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
                            Runs in parallel with: {stage.overlapsWith.join(', ')}
                          </p>
                        )}
                        <p className="text-[11px] font-mono text-slate-400">
                          Status: {stage.effectiveStatus} · Confidence: {stage.confidence}
                        </p>
                      </div>

                      {/* Visual Schedule Bar */}
                      <div className="md:col-span-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="font-mono font-semibold text-navy-900">
                            {!stage.isApplicable
                              ? 'Not applicable'
                              : formatDurationLabel(
                                  stage.effectiveMinDays,
                                  stage.effectiveMaxDays,
                                  timelineInput.displayUnit
                                )}
                          </span>
                          {stage.isCriticalPath && stage.isApplicable && (
                            <span className="text-[11px] font-semibold text-navy-900">
                              Critical path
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
                                marginLeft: `${barLeftPct}%`,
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
                          <span className="text-xs text-slate-400">Skipped for protocol type</span>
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
                  Critical Dependencies
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  {result.criticalDependencies.map((dep) => (
                    <li key={dep}>• {dep}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Main Potential Causes of Delay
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
                Multi-Venue Timeline Comparison ({comparison.results.length} venues)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Compare earliest launch, expected range, undisclosed timelines, and preparation requirements. Shortest estimated duration never implies higher approval probability.
              </p>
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
                  <option value="">+ Add venue to compare</option>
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
                <span>Export Timeline CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3.5 px-6">Exchange</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Timeline Availability</th>
                  <th className="py-3.5 px-4">Earliest Launch</th>
                  <th className="py-3.5 px-4">Potential Delayed</th>
                  <th className="py-3.5 px-4">Route Highlights</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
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
                        {item.exchangeName}
                      </td>
                      <td className="py-3.5 px-4 font-mono">{item.category}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {item.result.availabilityLabel}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-emerald-700">
                        {item.result.earliestLaunchDays !== null
                          ? `${item.result.earliestLaunchDays} ${unitLabel}`
                          : 'Unknown / not disclosed'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-navy-900">
                        {item.result.potentialDelayedDays !== null
                          ? `${item.result.potentialDelayedDays} ${unitLabel}`
                          : 'Unknown / not disclosed'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {highlights.length > 0 ? highlights.join(' · ') : 'Standard'}
                      </td>
                      <td className="py-3.5 px-6 text-right">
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
                          Inspect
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
