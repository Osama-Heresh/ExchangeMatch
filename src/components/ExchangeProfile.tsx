import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  GitCompare,
  Info,
} from 'lucide-react';
import {
  getListingCostRecord,
  getListingTimelineRecord,
} from '../data/costTimelineRecords';
import {
  EXCHANGES,
  getCategoryLabel,
  getCategoryPluralLabel,
  getExchangeById,
} from '../data/exchanges';
import { useI18n } from '../engine/i18n/i18nContext';
import {
  calculateVenueDataQuality,
  evaluateFieldFreshness,
  getEffectiveField,
} from '../engine/verificationEngine';
import { AppView } from '../types/exchange';
import { PersistedVerificationDataset } from '../types/verification';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';
import { AcademyContextualLink } from './AcademyContextualLink';

interface ExchangeProfileProps {
  exchangeId: string;
  selectedCompareIds: string[];
  compareWarning: string | null;
  verificationDataset: PersistedVerificationDataset;
  onNavigate: (view: AppView) => void;
  onToggleCompare: (exchangeId: string) => void;
  onLoadPresetCompare: (exchangeIds: string[]) => void;
}

export function ExchangeProfile({
  exchangeId,
  selectedCompareIds,
  compareWarning,
  verificationDataset,
  onNavigate,
  onToggleCompare,
  onLoadPresetCompare,
}: ExchangeProfileProps) {
  const { t, isRTL } = useI18n();
  const [showFullLedger, setShowFullLedger] = useState(false);
  const exchange = useMemo(() => getExchangeById(exchangeId), [exchangeId]);

  const peerExchanges = useMemo(() => {
    if (!exchange) return [];
    return EXCHANGES.filter(
      (ex) => ex.category === exchange.category && ex.id !== exchange.id
    ).slice(0, 3);
  }, [exchange]);

  const costRecord = useMemo(
    () => (exchange ? getListingCostRecord(exchange.id) : undefined),
    [exchange]
  );

  const timelineRecord = useMemo(
    () => (exchange ? getListingTimelineRecord(exchange.id) : undefined),
    [exchange]
  );

  const qualityAssessment = useMemo(
    () => (exchange ? calculateVenueDataQuality(exchange.id, verificationDataset) : null),
    [exchange, verificationDataset]
  );

  const venueFields = useMemo(
    () => (exchange ? verificationDataset.venueFields[exchange.id] ?? [] : []),
    [exchange, verificationDataset.venueFields]
  );

  if (!exchange) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {t('profile.notFoundTitle')}
        </h1>
        <p className="text-sm text-slate-600">
          {t('profile.notFoundBody')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'explorer' })}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
        >
          {t('profile.returnToExplorer')}
        </button>
      </div>
    );
  }

  const isSelected = selectedCompareIds.includes(exchange.id);
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-20">
      {/* Top Breadcrumb & Profile Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
          {/* Breadcrumb Trail */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'explorer' })}
                className="hover:text-emerald-300 transition-colors cursor-pointer"
              >
                {t('profile.explorerBreadcrumb')}
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'explorer', initialCategory: exchange.category })
                }
                className="hover:text-emerald-300 transition-colors cursor-pointer"
              >
                {getCategoryPluralLabel(exchange.category)}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-white font-medium"><bdi>{exchange.name}</bdi></span>
            </nav>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'explorer', initialCategory: exchange.category })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('profile.backToExplorer')}</span>
            </button>
          </div>

          {/* Main Venue Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <VenueMonogram shortCode={exchange.shortCode} category={exchange.category} size="lg" />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  <bdi>{exchange.name}</bdi>
                </h1>
                <p className="text-sm text-slate-300 mt-1">
                  {getCategoryLabel(exchange.category)} · {t('profile.foundedPrefix', { year: exchange.foundedYear })} ·{' '}
                  <bdi>{exchange.hqLocation}</bdi>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleCompare(exchange.id)}
                className={`px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
                    : 'bg-navy-800 border-navy-700 text-white hover:border-emerald-400'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{t('profile.addedToCompare')}</span>
                  </>
                ) : (
                  <>
                    <GitCompare className="w-4 h-4" aria-hidden="true" />
                    <span>{t('profile.addToCompare')}</span>
                  </>
                )}
              </button>

              <a
                href={`https://${exchange.officialDomain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 text-sm font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <bdi dir="ltr">{exchange.officialDomain}</bdi>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {compareWarning && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-amber-50 text-amber-900 text-xs font-medium"
            >
              {compareWarning}
            </div>
          )}
        </div>
      </div>

      {/* Main Profile Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Non-Fabrication Disclosure Notice */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
          <Info className="w-5 h-5 text-navy-900 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-slate-700 space-y-2">
            <p className="font-semibold text-navy-900">{t('profile.disclosureHeader')}</p>
            <p className="text-slate-600 leading-relaxed">{exchange.disclosureNote}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <AcademyContextualLink conceptId="listing" onNavigate={onNavigate} variant="subtle" />
              <span className="text-slate-300">·</span>
              <AcademyContextualLink conceptId="undisclosed-fees" onNavigate={onNavigate} variant="subtle" />
              <span className="text-slate-300">·</span>
              <AcademyContextualLink conceptId="cex" onNavigate={onNavigate} variant="subtle" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Architectural Details (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {t('profile.overviewHeading')}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {exchange.summary}
              </p>
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-500">
                  {t('profile.primaryFocusLabel')}
                </p>
                <p className="text-sm font-medium text-navy-900 mt-1">{exchange.primaryFocus}</p>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {t('profile.techHeading')}
              </h2>
              <ul className="space-y-3">
                {exchange.technicalHighlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm text-slate-700 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <span className="font-mono text-xs font-semibold text-emerald-700 mt-0.5 shrink-0">
                      —
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    {t('profile.orderMechanismsLabel')}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-navy-900 font-medium">
                    {exchange.orderMechanisms.map((mech) => (
                      <li key={mech}><bdi>{mech}</bdi></li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">
                    {t('profile.apiInterfacesLabel')}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-navy-900 font-medium">
                    {exchange.apiAccess.map((api) => (
                      <li key={api}><bdi>{api}</bdi></li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-navy-900">
                  {t('profile.networksHeading')}
                </h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {t('profile.supportedNetworksCount', { count: exchange.supportedChains.length })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
                    {t('profile.supportedBlockchainsLabel')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {exchange.supportedChains.map((chain) => (
                      <div
                        key={chain}
                        className="px-3 py-2 text-xs font-medium text-navy-900 bg-slate-50 border border-slate-200 rounded-md truncate"
                      >
                        <bdi>{chain}</bdi>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
                    {t('profile.assetStandardsLabel')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {exchange.tokenStandards.map((std) => (
                      <div
                        key={std}
                        className="px-3 py-2 text-xs font-mono font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md truncate"
                      >
                        <bdi>{std}</bdi>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Phase 2.2: Listing Cost Overview */}
            {costRecord && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {t('profile.costIntelligenceTag')}
                    </p>
                    <h2 className="font-display text-xl font-bold text-navy-900 mt-0.5">
                      {t('profile.costOverviewHeading')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'cost-calculator', exchangeId: exchange.id })
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('profile.openCostCalc')}</span>
                  </button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500">{t('profile.publishedListingFee')}</dt>
                    <dd className="font-mono font-semibold text-navy-900 mt-1">
                      {costRecord.components.find((c) => c.id === 'exchange-listing-fee')
                        ?.status === 'Not publicly disclosed'
                        ? t('profile.notPubliclyDisclosedContact')
                        : costRecord.components.find((c) => c.id === 'exchange-listing-fee')
                            ?.status ?? costRecord.overallStatus}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500">{t('profile.verificationAndConfidence')}</dt>
                    <dd className="font-semibold text-navy-900 mt-1">
                      {costRecord.overallStatus} · {costRecord.overallConfidence} {t('profile.confidenceSuffix')}
                    </dd>
                  </div>
                </dl>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {costRecord.summaryNote}
                </p>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    {t('profile.sourcePrefix')}{' '}
                    <strong className="text-navy-900">{costRecord.source.sourceName}</strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    {t('profile.lastVerifiedPrefix')} {costRecord.lastVerifiedDate}
                  </span>
                </div>
              </section>
            )}

            {/* Phase 2.2: Listing Timeline Overview */}
            {timelineRecord && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {t('profile.scheduleIntelligenceTag')}
                    </p>
                    <h2 className="font-display text-xl font-bold text-navy-900 mt-0.5">
                      {t('profile.timelineOverviewHeading')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'timeline-intelligence', exchangeId: exchange.id })
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('profile.openTimelineIntelligence')}</span>
                  </button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500">{t('profile.publishedAppTimeline')}</dt>
                    <dd className="font-mono font-semibold text-navy-900 mt-1">
                      {timelineRecord.stages.some((s) => s.owner === 'exchange' && s.isApplicable)
                        ? exchange.processingTime
                        : t('profile.noCentralReview')}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500">{t('profile.overallDisclosureConfidence')}</dt>
                    <dd className="font-semibold text-navy-900 mt-1">
                      {timelineRecord.overallStatus} · {timelineRecord.overallConfidence} {t('profile.confidenceSuffix')}
                    </dd>
                  </div>
                </dl>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="text-slate-500">{t('profile.reviewDurationLabel')}</p>
                    <p className="font-mono text-navy-900 font-medium mt-1">
                      {timelineRecord.stages.find((s) => s.id === 'due-diligence')?.isApplicable
                        ? timelineRecord.stages.find((s) => s.id === 'due-diligence')
                            ?.verificationStatus ?? t('profile.unknownNotDisclosed')
                        : t('profile.notApplicablePermissionless')}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="text-slate-500">{t('profile.techIntegrationLabel')}</p>
                    <p className="font-mono text-navy-900 font-medium mt-1">
                      {timelineRecord.stages.find((s) => s.id === 'technical-integration')
                        ?.verificationStatus ?? t('profile.unknownNotDisclosed')}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="text-slate-500">{t('profile.appToTradingLabel')}</p>
                    <p className="font-mono text-navy-900 font-medium mt-1">
                      {timelineRecord.stages.some((s) => s.owner === 'exchange' && s.isApplicable)
                        ? t('profile.dependsOnReview')
                        : t('profile.controlledByProject')}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {timelineRecord.summaryNote}
                </p>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    {t('profile.sourcePrefix')}{' '}
                    <strong className="text-navy-900">{timelineRecord.source.sourceName}</strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    {t('profile.lastVerifiedPrefix')} {timelineRecord.lastVerifiedDate}
                  </span>
                </div>
              </section>
            )}

            {/* Phase 2.3: Field-Level Data Provenance & Category Coverage */}
            {qualityAssessment && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {t('profile.provenanceTag')}
                    </p>
                    <h2 className="font-display text-xl font-bold text-navy-900 mt-0.5 tabular-nums">
                      {t('profile.dataQualityScoreHeading', { score: qualityAssessment.overallScore })}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullLedger((p) => !p)}
                    className="px-4 py-2 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      {showFullLedger
                        ? t('profile.hideFullLedger')
                        : t('profile.inspectAllFields', { count: venueFields.length })}
                    </span>
                    {showFullLedger ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <strong>{qualityAssessment.disclaimer}</strong> {qualityAssessment.explanation}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t('profile.sourceAuthorityPct')}</span>
                    <span className="font-mono font-bold text-navy-900 mt-0.5 block">
                      {qualityAssessment.sourceAuthorityScore}%
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t('profile.coveragePct')}</span>
                    <span className="font-mono font-bold text-navy-900 mt-0.5 block">
                      {qualityAssessment.verificationCoverageScore}%
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t('profile.freshnessPct')}</span>
                    <span className="font-mono font-bold text-navy-900 mt-0.5 block">
                      {qualityAssessment.freshnessScore}%
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">{t('profile.traceabilityPct')}</span>
                    <span className="font-mono font-bold text-navy-900 mt-0.5 block">
                      {qualityAssessment.completenessTraceabilityScore}%
                    </span>
                  </div>
                </div>

                {/* Per-Category Verification Coverage */}
                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xs font-semibold text-slate-600">
                    {t('profile.coverageByCategory')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs tabular-nums">
                    {qualityAssessment.categoryBreakdown.map((cat) => (
                      <div
                        key={cat.category}
                        className="p-3 rounded-lg border border-slate-200 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-navy-900">{cat.category}</span>
                          <span className="font-mono text-slate-600">
                            {t('profile.provenanceCountSummary', {
                              verified: cat.verifiedCount,
                              reported: cat.publiclyReportedCount,
                              applicable: cat.applicableFields,
                            })}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${cat.coveragePercent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {showFullLedger && (
                  <div className="pt-4 border-t border-slate-200 space-y-2.5">
                    {venueFields.map((field) => {
                      const freshness = evaluateFieldFreshness(
                        field,
                        verificationDataset.reviewSchedule
                      );
                      return (
                        <div
                          key={field.attributeKey}
                          className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono text-slate-500">
                              {field.domainCategory}
                            </span>
                            <p className="font-semibold text-navy-900">{field.attributeLabel}</p>
                            <p className="text-slate-700 truncate">{field.currentValue}</p>
                          </div>
                          <VerificationIndicator
                            field={field}
                            freshness={freshness}
                            compact
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Specification Ledger (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-navy-900 pb-3 border-b border-slate-200">
                {t('profile.disclosuresSidebarTitle')}
              </h2>
              <dl className="divide-y divide-slate-100 text-sm">
                {(
                  [
                    {
                      label: t('compare.attrListingFee'),
                      val: exchange.listingFee,
                      key: 'listingFees',
                    },
                    {
                      label: t('profile.applicationStatusLabel'),
                      val: exchange.acceptanceStatus,
                      key: 'applicationAvailability',
                    },
                    {
                      label: t('compare.attrProcessingTime'),
                      val: exchange.processingTime,
                      key: 'publishedProcessingTime',
                    },
                    {
                      label: t('compare.attrRegulatoryStatus'),
                      val: exchange.regulatoryStatus,
                      key: 'regulatoryRegistrations',
                    },
                  ] as const
                ).map((item) => {
                  const prov = getEffectiveField(
                    verificationDataset,
                    exchange.id,
                    item.key
                  );
                  return (
                    <div key={item.key} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-slate-500">{item.label}</dt>
                        {prov ? (
                          <VerificationIndicator
                            field={prov.field}
                            freshness={prov.freshness}
                            compact
                          />
                        ) : (
                          <dd className="font-mono text-xs font-medium text-slate-700 text-end">
                            {item.val}
                          </dd>
                        )}
                      </div>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-navy-900 pb-3 border-b border-slate-200">
                {t('profile.operationalSpecsTitle')}
              </h2>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-3 first:pt-0">
                  <dt className="text-xs text-slate-500">{t('profile.custodyArchLabel')}</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">{exchange.custodyModel}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-slate-500">{t('profile.settlementLayerLabel')}</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">{exchange.settlementLayer}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-slate-500">{t('profile.fiatSupportLabel')}</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">{exchange.fiatSupport}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-slate-500">{t('profile.kycAccessLabel')}</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">{exchange.kycModel}</dd>
                </div>
                <div className="py-3 last:pb-0">
                  <dt className="text-xs text-slate-500">{t('profile.hqOriginLabel')}</dt>
                  <dd className="font-medium text-navy-900 mt-0.5"><bdi>{exchange.hqLocation}</bdi></dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Peer Comparison Launcher */}
        {peerExchanges.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                {t('profile.peerCompareHeading', {
                  name: exchange.name,
                  category: exchange.category,
                })}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {t('profile.peerCompareDesc', {
                  peers: peerExchanges.map((p) => p.name).join(', '),
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onLoadPresetCompare([exchange.id, ...peerExchanges.map((p) => p.id)])
              }
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GitCompare className="w-4 h-4" aria-hidden="true" />
              <span>{t('profile.compareCountVenues', { count: 1 + peerExchanges.length })}</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
