import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  Info,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { getListingCostRecord } from '../data/costTimelineRecords';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import { getBudgetRangeLabel, getStageLabel } from '../data/assessmentOptions';
import {
  buildCostComparisonCsv,
  calculateListingCosts,
  formatUsd,
  formatUsdRange,
} from '../engine/costCalculator';
import { ProjectAssessment } from '../types/assessment';
import { AppView, VenueCategory } from '../types/exchange';
import {
  CostCalculationInput,
  CostCategoryId,
  CostClassificationGroup,
} from '../types/intelligence';
import { PersistedVerificationDataset } from '../types/verification';
import { getEffectiveField } from '../engine/verificationEngine';
import { useI18n } from '../engine/i18n/i18nContext';
import { AiCostTimelinePanel } from './AiCostTimelinePanel';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';
import { AcademyContextualLink } from './AcademyContextualLink';

interface ListingCostCalculatorProps {
  costInput: CostCalculationInput;
  assessment: ProjectAssessment | null;
  hasCompletedAssessment: boolean;
  compareVenueIds: string[];
  verificationDataset: PersistedVerificationDataset;
  onUpdateInput: (next: CostCalculationInput) => void;
  onUpdateCompareIds: (ids: string[]) => void;
  onResetCalculator: () => void;
  onNavigate: (view: AppView) => void;
}

export function ListingCostCalculator({
  costInput,
  assessment,
  hasCompletedAssessment,
  compareVenueIds,
  verificationDataset,
  onUpdateInput,
  onUpdateCompareIds,
  onResetCalculator,
  onNavigate,
}: ListingCostCalculatorProps) {
  const { t, isRTL } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | VenueCategory>('ALL');
  const [addCompareId, setAddCompareId] = useState('');

  const groupMeta = useMemo<
    Record<CostClassificationGroup, { title: string; subtitle: string }>
  >(
    () => ({
      mandatory: {
        title: t('intelligence.costGroupMandatory'),
        subtitle: t('intelligence.costGroupMandatorySub'),
      },
      recommended: {
        title: t('intelligence.costGroupRecommended'),
        subtitle: t('intelligence.costGroupRecommendedSub'),
      },
      optional: {
        title: t('intelligence.costGroupOptional'),
        subtitle: t('intelligence.costGroupOptionalSub'),
      },
      capital: {
        title: t('intelligence.costGroupCapital'),
        subtitle: t('intelligence.costGroupCapitalSub'),
      },
    }),
    [t]
  );

  const filteredExchanges = useMemo(() => {
    if (categoryFilter === 'ALL') return EXCHANGES;
    return EXCHANGES.filter((e) => e.category === categoryFilter);
  }, [categoryFilter]);

  const exchange = useMemo(
    () => getExchangeById(costInput.exchangeId) ?? EXCHANGES[0],
    [costInput.exchangeId]
  );

  const costRecord = useMemo(
    () => getListingCostRecord(exchange.id),
    [exchange.id]
  );

  const result = useMemo(
    () => calculateListingCosts(costInput, assessment, verificationDataset),
    [costInput, assessment, verificationDataset]
  );

  const feeProvenance = useMemo(
    () => getEffectiveField(verificationDataset, exchange.id, 'listingFees'),
    [verificationDataset, exchange.id]
  );

  // Multi-venue comparison results (2-5 venues)
  const comparisonRows = useMemo(() => {
    const activeIds = compareVenueIds.includes(exchange.id)
      ? compareVenueIds.slice(0, 5)
      : [exchange.id, ...compareVenueIds].slice(0, 5);

    return activeIds
      .map((id) => {
        const ex = getExchangeById(id);
        if (!ex) return null;
        const calc = calculateListingCosts(
          {
            ...costInput,
            exchangeId: id,
          },
          assessment,
          verificationDataset
        );
        return {
          exchangeId: id,
          exchangeName: ex.name,
          category: ex.category,
          result: calc,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [compareVenueIds, exchange.id, costInput, assessment]);

  const handleOverrideChange = (
    categoryId: CostCategoryId,
    field: 'minAmount' | 'maxAmount',
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    const numeric = trimmed === '' ? null : Math.max(0, Number(trimmed));
    const current = costInput.userOverrides[categoryId] ?? {
      minAmount: null,
      maxAmount: null,
    };
    const nextOverride = {
      ...current,
      [field]: Number.isNaN(numeric) ? null : numeric,
    };
    const nextOverrides = { ...costInput.userOverrides };
    if (nextOverride.minAmount === null && nextOverride.maxAmount === null) {
      delete nextOverrides[categoryId];
    } else {
      nextOverrides[categoryId] = nextOverride;
    }
    onUpdateInput({ ...costInput, userOverrides: nextOverrides });
  };

  const handleExportCsv = () => {
    if (comparisonRows.length === 0) return;
    const csv = buildCostComparisonCsv(comparisonRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exchangematch-cost-comparison-${comparisonRows.length}-venues.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const groupedComponents = useMemo(() => {
    const order: CostClassificationGroup[] = [
      'mandatory',
      'recommended',
      'optional',
      'capital',
    ];
    return order.map((grp) => ({
      group: grp,
      meta: groupMeta[grp],
      items: result.components.filter((c) => c.group === grp),
    }));
  }, [result.components, groupMeta]);

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-emerald-400">
              {t('intelligence.costBannerTag')}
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
                onClick={onResetCalculator}
                className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('intelligence.resetCalculatorBtn')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {t('intelligence.costCalculatorTitle')}
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                {t('intelligence.costSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <AcademyContextualLink conceptId="undisclosed-fees" onNavigate={onNavigate} />
              <AcademyContextualLink conceptId="listing" onNavigate={onNavigate} />
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'timeline-intelligence', exchangeId: exchange.id })
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {t('intelligence.viewTimelineForVenue', { name: exchange.name })}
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
        {/* Controls & Configuration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-base font-bold text-navy-900">
                {t('intelligence.scenarioConfigTitle')}
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {t('intelligence.currencyUsdLabel')}
              </span>
            </div>

            {/* Venue Type Filter */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">
                {t('intelligence.filterVenueTypeLabel')}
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
              <label htmlFor="cost-exchange-select" className="block text-xs font-semibold text-navy-900">
                {t('intelligence.selectedExchangeLabel')}
              </label>
              <select
                id="cost-exchange-select"
                value={exchange.id}
                onChange={(e) =>
                  onUpdateInput({ ...costInput, exchangeId: e.target.value })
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

            {/* Assessment Integration */}
            {assessment && assessment.projectName.trim() ? (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={costInput.useProjectAssessment}
                    onChange={(e) =>
                      onUpdateInput({
                        ...costInput,
                        useProjectAssessment: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-navy-900 block">
                      {t('intelligence.useAssessmentLabel', { name: assessment.projectName })}
                    </span>
                    <span className="text-slate-600">
                      {getStageLabel(assessment.developmentStage)} ·{' '}
                      <bdi>{getBudgetRangeLabel(assessment.budgetRange)}</bdi>
                    </span>
                  </div>
                </label>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                <p>{t('intelligence.noAssessmentFound')}</p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'find-exchange' })}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  {t('intelligence.runAssessmentLink')} {isRTL ? '←' : '→'}
                </button>
              </div>
            )}

            {/* Custom Budget USD */}
            <div className="space-y-1.5">
              <label htmlFor="custom-budget-usd" className="block text-xs font-semibold text-navy-900">
                {t('intelligence.customBudgetLabel')}
              </label>
              <input
                id="custom-budget-usd"
                type="number"
                min={0}
                step={1000}
                value={costInput.customBudgetUsd ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onUpdateInput({
                    ...costInput,
                    customBudgetUsd: val === '' ? null : Math.max(0, Number(val)),
                  });
                }}
                placeholder={
                  result.budgetAvailableUsd !== null
                    ? formatUsd(result.budgetAvailableUsd)
                    : 'USD'
                }
                className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
              />
            </div>

            {/* Illustrative Third-Party Prep Toggle */}
            <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={costInput.includeIllustrativePrep}
                  onChange={(e) =>
                    onUpdateInput({
                      ...costInput,
                      includeIllustrativePrep: e.target.checked,
                    })
                  }
                  className="w-4 h-4 mt-0.5 rounded border-amber-400 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <div className="text-xs">
                  <span className="font-semibold text-navy-900 block">
                    {t('intelligence.includePrepLabel')}
                  </span>
                  <span className="text-amber-900 leading-relaxed block mt-0.5">
                    {t('intelligence.includePrepSub')}
                  </span>
                </div>
              </label>
            </div>

            {/* Launch Requirements Checklist */}
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-navy-900">
                {t('intelligence.launchScopeHeading')}
              </h3>
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                {(
                  [
                    { key: 'includeIntegration', label: 'Blockchain integration work' },
                    { key: 'includeAudits', label: 'Smart contract security audits' },
                    { key: 'includeLegal', label: 'Legal & regulatory preparation' },
                    { key: 'includeDocs', label: 'Tokenomics & technical docs' },
                    { key: 'includeLiquidity', label: 'Initial liquidity capital' },
                    { key: 'includeMarketMaking', label: 'Market-making services' },
                    { key: 'includeMarketing', label: 'Marketing & launch campaigns' },
                    { key: 'includeOperational', label: 'Other operational expenses' },
                  ] as const
                ).map((req) => (
                  <label
                    key={req.key}
                    className="flex items-center gap-2 py-1 text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={costInput.launchRequirements[req.key]}
                      onChange={(e) =>
                        onUpdateInput({
                          ...costInput,
                          launchRequirements: {
                            ...costInput.launchRequirements,
                            [req.key]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                    />
                    <span>{req.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Output & Breakdown Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Active Venue Summary Card */}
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
                      {getCategoryLabel(exchange.category)} · {exchange.custodyModel} · {t('intelligence.dataStatusLabel')}{' '}
                      <span className="font-semibold text-navy-900">
                        {result.dataAvailabilityLabel}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="text-start sm:text-end text-xs text-slate-500 space-y-1.5">
                  <p>
                    {t('intelligence.confidenceLabel')}{' '}
                    <strong className="text-navy-900">{result.confidence}</strong>
                  </p>
                  {feeProvenance && (
                    <div className="flex sm:justify-end">
                      <VerificationIndicator
                        label={t('compare.listingFeeProvenance')}
                        field={feeProvenance.field}
                        freshness={feeProvenance.freshness}
                        compact
                      />
                    </div>
                  )}
                </div>
              </div>

              {costRecord && (
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {costRecord.summaryNote}
                </p>
              )}

              {/* Primary Output KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.estimatedExpensesKpi')}</p>
                  <p className="font-display text-lg font-bold text-navy-900 tabular-nums mt-1">
                    <bdi>
                      {result.hasSufficientExpenseData
                        ? formatUsdRange(result.minEstimatedExpense, result.maxEstimatedExpense)
                        : t('intelligence.insufficientData')}
                    </bdi>
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.expectedBudgetKpi')}</p>
                  <p className="font-display text-lg font-bold text-navy-900 tabular-nums mt-1">
                    <bdi>
                      {result.expectedPlanningExpense !== null
                        ? formatUsd(result.expectedPlanningExpense)
                        : t('intelligence.incompleteData')}
                    </bdi>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {result.unknownExpenseCount} {t('intelligence.undisclosedItemsLabel')}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.capitalRequiredKpi')}</p>
                  <p className="font-display text-lg font-bold text-emerald-700 tabular-nums mt-1">
                    <bdi>
                      {result.capitalRequirements.minCapital !== null
                        ? formatUsdRange(
                            result.capitalRequirements.minCapital,
                            result.capitalRequirements.maxCapital
                          )
                        : t('intelligence.undisclosedNa')}
                    </bdi>
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t('intelligence.budgetRemainingKpi')}</p>
                  <p
                    className={`font-display text-lg font-bold tabular-nums mt-1 ${
                      result.budgetRemainingMin !== null && result.budgetRemainingMin < 0
                        ? 'text-red-700'
                        : 'text-navy-900'
                    }`}
                  >
                    <bdi>
                      {result.budgetRemainingMin !== null && result.budgetRemainingMax !== null
                        ? formatUsdRange(result.budgetRemainingMin, result.budgetRemainingMax)
                        : t('common.notAvailable')}
                    </bdi>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate" title={result.budgetComparisonLabel}>
                    {result.budgetComparisonLabel}
                  </p>
                </div>
              </div>

              {/* Subtotal Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 block">{t('intelligence.verifiedSubtotalLabel')}</span>
                  <span className="font-mono font-semibold text-navy-900">
                    <bdi>{formatUsdRange(result.verifiedSubtotal.min, result.verifiedSubtotal.max)}</bdi>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t('intelligence.estimatedSubtotalLabel')}</span>
                  <span className="font-mono font-semibold text-navy-900">
                    <bdi>{formatUsdRange(result.estimatedSubtotal.min, result.estimatedSubtotal.max)}</bdi>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t('intelligence.userEnteredSubtotalLabel')}</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    <bdi>{formatUsdRange(result.userEnteredSubtotal.min, result.userEnteredSubtotal.max)}</bdi>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t('intelligence.undisclosedItemsLabel')}</span>
                  <span className="font-mono font-semibold text-amber-800">
                    {result.unknownExpenseCount}
                  </span>
                </div>
              </div>

              {result.insufficientDataReason && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{result.insufficientDataReason}</span>
                </div>
              )}
            </div>

            {/* Liquidity Capital vs Expense Notice */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
              <Info className="w-4 h-4 text-navy-900 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>{t('intelligence.capitalVsFeeTitle')}</strong>{' '}
                {t('intelligence.capitalVsFeeBody')}
              </p>
            </div>

            {/* Detailed Category Breakdown */}
            <div className="space-y-5">
              {groupedComponents.map((grp) => (
                <section
                  key={grp.group}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="font-display text-sm font-bold text-navy-900">
                      {grp.meta.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{grp.meta.subtitle}</p>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {grp.items.map((item) => {
                      const override = costInput.userOverrides[item.id];
                      return (
                        <div
                          key={item.id}
                          className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                        >
                          <div className="md:col-span-6 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-semibold text-sm text-navy-900">
                                {item.label}
                              </span>
                              <span className="text-xs text-slate-500">
                                · {item.effectiveStatus}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.notes}
                            </p>
                            <p className="text-[11px] font-mono text-slate-400">
                              <bdi>{item.source.sourceName}</bdi> · {item.confidence}
                            </p>
                          </div>

                          <div className="md:col-span-3 text-xs tabular-nums">
                            <span className="text-slate-500 block">{t('intelligence.calculatedRange')}</span>
                            {!item.isApplicable ? (
                              <span className="font-mono text-slate-500">
                                {t('intelligence.notApplicable')}
                              </span>
                            ) : item.effectiveMin !== null && item.effectiveMax !== null ? (
                              <span className="font-mono font-semibold text-navy-900">
                                <bdi>{formatUsdRange(item.effectiveMin, item.effectiveMax)}</bdi>
                              </span>
                            ) : (
                              <span className="font-mono text-amber-800">
                                {item.effectiveStatus}
                              </span>
                            )}
                          </div>

                          <div className="md:col-span-3">
                            {item.isApplicable && !item.isCoveredSeparately ? (
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label
                                    htmlFor={`min-${item.id}`}
                                    className="block text-[10px] font-medium text-slate-500 mb-0.5"
                                  >
                                    {t('intelligence.yourMin')}
                                  </label>
                                  <input
                                    id={`min-${item.id}`}
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={override?.minAmount ?? ''}
                                    onChange={(e) =>
                                      handleOverrideChange(item.id, 'minAmount', e.target.value)
                                    }
                                    placeholder="Est."
                                    className="w-full h-9 px-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`max-${item.id}`}
                                    className="block text-[10px] font-medium text-slate-500 mb-0.5"
                                  >
                                    {t('intelligence.yourMax')}
                                  </label>
                                  <input
                                    id={`max-${item.id}`}
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={override?.maxAmount ?? ''}
                                    onChange={(e) =>
                                      handleOverrideChange(item.id, 'maxAmount', e.target.value)
                                    }
                                    placeholder="Est."
                                    className="w-full h-9 px-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                                  />
                                </div>
                              </div>
                            ) : item.isCoveredSeparately ? (
                              <span className="text-xs font-semibold text-emerald-700">
                                {t('intelligence.coveredSeparately')}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {t('intelligence.excludedFromScope')}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        {/* AI Cost Structure Explanation */}
        <AiCostTimelinePanel
          focus="cost"
          exchangeId={exchange.id}
          exchangeName={exchange.name}
          verificationDataset={verificationDataset}
          assessment={assessment}
          costInput={costInput}
          costResult={result}
        />

        {/* Multi-Exchange Cost Comparison Table (2-5 Venues) */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                {t('intelligence.multiCostTitle', { count: comparisonRows.length })}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {comparisonRows.length < 5 && (
                <select
                  aria-label="Add venue to cost comparison"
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
                    (ex) => !comparisonRows.some((r) => r.exchangeId === ex.id)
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
                <span>{t('intelligence.exportCostCsvBtn')}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3.5 px-6">{t('intelligence.thExchange')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thType')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thCostAvailability')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thKnownExpenses')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thUndisclosedItems')}</th>
                  <th className="py-3.5 px-4">{t('intelligence.thLiquidityCapital')}</th>
                  <th className="py-3.5 px-6 text-end">{t('intelligence.thAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {comparisonRows.map((row) => (
                  <tr key={row.exchangeId} className="hover:bg-slate-50">
                    <td className="py-3.5 px-6 font-display font-semibold text-navy-900">
                      <bdi>{row.exchangeName}</bdi>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{row.category}</td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {row.result.dataAvailabilityLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-navy-900">
                      <bdi>
                        {row.result.hasSufficientExpenseData
                          ? formatUsdRange(
                              row.result.minEstimatedExpense,
                              row.result.maxEstimatedExpense
                            )
                          : t('intelligence.insufficientData')}
                      </bdi>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-800">
                      {row.result.unknownExpenseCount}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700">
                      <bdi>
                        {row.result.capitalRequirements.minCapital !== null
                          ? formatUsdRange(
                              row.result.capitalRequirements.minCapital,
                              row.result.capitalRequirements.maxCapital
                            )
                          : t('intelligence.undisclosedNa')}
                      </bdi>
                    </td>
                    <td className="py-3.5 px-6 text-end">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInput({ ...costInput, exchangeId: row.exchangeId })
                        }
                        className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        {t('intelligence.inspectBtn')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
            <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{t('intelligence.nonRefundableNotice')}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
