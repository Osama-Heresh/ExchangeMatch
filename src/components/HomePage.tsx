import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Check, GitCompare, Search, ShieldCheck } from 'lucide-react';
import {
  ALL_CHAINS,
  COMPARISON_PRESETS,
  EXCHANGES,
  getCategoryLabel,
} from '../data/exchanges';
import { useI18n } from '../engine/i18n/i18nContext';
import { AppView, ExchangeRecord, VenueCategory } from '../types/exchange';
import { VenueMonogram } from './VenueMonogram';

interface HomePageProps {
  selectedCompareIds: string[];
  onNavigate: (view: AppView) => void;
  onToggleCompare: (exchangeId: string) => void;
  onLoadPresetCompare: (exchangeIds: string[]) => void;
}

export function HomePage({
  selectedCompareIds,
  onNavigate,
  onToggleCompare,
  onLoadPresetCompare,
}: HomePageProps) {
  const { t, formatNumber, isRTL } = useI18n();
  const [heroQuery, setHeroQuery] = useState('');
  const [previewTab, setPreviewTab] = useState<VenueCategory>('CEX');
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const counts = useMemo(() => {
    const cex = EXCHANGES.filter((e) => e.category === 'CEX').length;
    const dex = EXCHANGES.filter((e) => e.category === 'DEX').length;
    const nft = EXCHANGES.filter((e) => e.category === 'NFT').length;
    return {
      total: EXCHANGES.length,
      cex,
      dex,
      nft,
      chains: ALL_CHAINS.length,
    };
  }, []);

  const previewExchanges = useMemo<ExchangeRecord[]>(() => {
    return EXCHANGES.filter((e) => e.category === previewTab).slice(0, 5);
  }, [previewTab]);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    onNavigate({
      page: 'explorer',
      initialCategory: 'ALL',
      initialSearch: heroQuery.trim(),
    });
  };

  return (
    <div className="bg-slate-50">
      {/* HERO SECTION */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Content Column */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-sm font-semibold text-emerald-700 tracking-wide">
                  {t('home.heroTag')}
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-navy-900 leading-[1.08]"
                  style={{
                    fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)',
                    textWrap: 'balance',
                  }}
                >
                  {t('home.heroTitle')}
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  {t('home.heroSubtitle')}
                </p>
              </div>

              {/* Interactive Search & Primary CTA */}
              <div className="space-y-4">
                <form
                  onSubmit={handleHeroSearch}
                  className="flex flex-col sm:flex-row gap-3 max-w-xl"
                >
                  <div className="relative flex-1">
                    <Search
                      className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                        isRTL ? 'right-3.5' : 'left-3.5'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder={t('home.searchPlaceholder')}
                      aria-label="Search exchanges and marketplaces"
                      className={`w-full h-12 text-sm text-navy-900 bg-slate-50 border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 ${
                        isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900"
                  >
                    <span>{t('home.searchButton')}</span>
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </form>

                {/* Quick Category Jumps */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-medium text-slate-500 mr-1">{t('home.browseDirectly')}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'explorer', initialCategory: 'CEX' })}
                    className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('explorer.categoryCex')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'explorer', initialCategory: 'DEX' })}
                    className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('explorer.categoryDex')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'explorer', initialCategory: 'NFT' })}
                    className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('explorer.categoryNft')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'compare' })}
                    className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('nav.compare')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'find-exchange' })}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('nav.findMyExchange')}
                  </button>
                </div>
              </div>
            </div>


            {/* Right Visual Anchor */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-navy-900">
                {!heroImageFailed ? (
                  <img
                    src="/src/assets/images/exchangematch_hero_atrium_1797187655223.jpg"
                    alt="Minimalist institutional exchange atrium in navy steel, white stone, and emerald glass"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-navy-950 via-navy-900 to-emerald-950 flex flex-col items-center justify-center p-8 text-center">
                    <ShieldCheck className="w-12 h-12 text-emerald-400 mb-3" aria-hidden="true" />
                    <p className="font-display font-semibold text-white text-lg">ExchangeMatch™ Architecture</p>
                    <p className="text-sm text-slate-300 mt-1">Structured CEX, DEX &amp; NFT Venue Directory</p>
                  </div>
                )}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-transparent flex flex-col justify-end p-6"
                >
                  <p className="text-xs font-medium text-emerald-300">Phase 1 Demonstration Directory</p>
                  <p className="font-display text-lg font-semibold text-white mt-1">
                    {formatNumber(counts.total)} {t('home.profiledVenues', { chains: formatNumber(counts.chains) })}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Coverage Strip below Hero Split */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500">{t('home.cexStat')}</p>
              <p className="font-display text-2xl font-bold text-navy-900 tabular-nums mt-1">
                {formatNumber(counts.cex)} {t('common.venues')}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">Order book custody &amp; fiat rails</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{t('home.dexStat')}</p>
              <p className="font-display text-2xl font-bold text-navy-900 tabular-nums mt-1">
                {formatNumber(counts.dex)} {t('common.protocols')}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">AMMs, aggregators &amp; on-chain CLOBs</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{t('home.nftStat')}</p>
              <p className="font-display text-2xl font-bold text-navy-900 tabular-nums mt-1">
                {formatNumber(counts.nft)} {t('common.platforms')}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">ERC-721, ERC-1155, SPL &amp; Ordinals</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{t('home.comparisonCapacity')}</p>
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {t('home.compareSideBySide')}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">Strict non-fabrication disclosures</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01: VENUE ARCHITECTURE CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">{t('home.taxonomyTag')}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              {t('home.taxonomyTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'explorer', initialCategory: 'ALL' })}
            className="text-sm font-semibold text-navy-900 hover:text-emerald-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t('home.viewAllVenues', { count: formatNumber(counts.total) })}</span>
            <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* CEX Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-navy-900">CEX · {counts.cex} Profiled</span>
                <span>Custodial Order Books</span>
              </div>
              <h3 className="font-display text-xl font-bold text-navy-900">
                Centralized Exchanges
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Custodial trading venues operating off-chain matching engines, fiat deposit gateways, institutional FIX connectivity, and KYC-verified accounts.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-500">Coinbase · Kraken · Binance · OKX</span>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'explorer', initialCategory: 'CEX' })}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore CEX</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* DEX Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-emerald-700">DEX · {counts.dex} Profiled</span>
                <span>Non-Custodial Protocols</span>
              </div>
              <h3 className="font-display text-xl font-bold text-navy-900">
                Decentralized Exchanges
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Smart-contract AMMs, cross-DEX routers, and app-chain order books enabling self-custodied execution directly from user wallets.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-500">Uniswap · Curve · dYdX · Jupiter</span>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'explorer', initialCategory: 'DEX' })}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore DEX</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* NFT Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-800">NFT · {counts.nft} Profiled</span>
                <span>Digital Asset Marketplaces</span>
              </div>
              <h3 className="font-display text-xl font-bold text-navy-900">
                NFT Marketplaces
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Non-custodial marketplaces and AMM terminals supporting ERC-721, ERC-1155, Solana cNFTs, and Bitcoin Ordinals settlement protocols.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-500">OpenSea · Blur · Magic Eden</span>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'explorer', initialCategory: 'NFT' })}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore NFT</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: LIVE PREVIEW TABLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                {t('home.previewTitle')}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Inspect structured venue attributes or queue exchanges directly for side-by-side comparison.
              </p>
            </div>

            {/* Interactive Category Switcher */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto">
              {(['CEX', 'DEX', 'NFT'] as VenueCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPreviewTab(cat)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === cat
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {cat === 'CEX' ? t('explorer.categoryCex') : cat === 'DEX' ? t('explorer.categoryDex') : t('explorer.categoryNft')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-6 text-start">{t('explorer.venues')}</th>
                  <th className="py-3.5 px-4 text-start">{t('explorer.custodyModel')}</th>
                  <th className="py-3.5 px-4 text-start">{t('explorer.networks')}</th>
                  <th className="py-3.5 px-4 text-start">{t('explorer.listingFee')}</th>
                  <th className="py-3.5 px-4 text-start">{t('explorer.regulatoryStatus')}</th>
                  <th className="py-3.5 px-6 text-end">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {previewExchanges.map((ex) => {
                  const isSelected = selectedCompareIds.includes(ex.id);
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <VenueMonogram shortCode={ex.shortCode} category={ex.category} size="sm" />
                          <div>
                            <button
                              type="button"
                              onClick={() => onNavigate({ page: 'profile', exchangeId: ex.id })}
                              className="font-display font-semibold text-navy-900 hover:text-emerald-700 text-start cursor-pointer"
                            >
                              <bdi>{ex.name}</bdi>
                            </button>
                            <div className="text-xs text-slate-500">
                              {getCategoryLabel(ex.category)} · {t('profile.founded')}{' '}
                              {typeof ex.foundedYear === 'number'
                                ? formatNumber(ex.foundedYear, { useGrouping: false })
                                : t('common.notDisclosed')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-700 whitespace-nowrap">{ex.custodyModel}</td>
                      <td className="py-4 px-4 text-slate-700 tabular-nums">
                        <bdi>
                          {ex.supportedChains.slice(0, 3).join(', ')}
                          {ex.supportedChains.length > 3 ? ` +${ex.supportedChains.length - 3}` : ''}
                        </bdi>
                      </td>
                      <td className="py-4 px-4 text-slate-500 font-mono text-xs whitespace-nowrap">
                        <bdi>{ex.listingFee}</bdi>
                      </td>
                      <td className="py-4 px-4 text-slate-500 font-mono text-xs whitespace-nowrap">
                        <bdi>{ex.regulatoryStatus}</bdi>
                      </td>
                      <td className="py-4 px-6 text-end">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleCompare(ex.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-navy-900 hover:text-navy-900'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('compare.selected')}</span>
                              </>
                            ) : (
                              <>
                                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('nav.compare')}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'profile', exchangeId: ex.id })}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t('profile.title')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Showing 5 of {formatNumber(EXCHANGES.filter((e) => e.category === previewTab).length)} {previewTab} demonstration entries.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'explorer', initialCategory: previewTab })}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t('home.viewAllVenues', { count: formatNumber(EXCHANGES.filter((e) => e.category === previewTab).length) })}</span>
              <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 03: INSTANT COMPARISON LAUNCHER & METHODOLOGY */}
      <section className="bg-navy-900 text-white border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Comparison Presets */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-400">Side-by-Side Comparison</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Compare 2 to 5 venues across 16 architectural fields
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                  Launch a pre-configured benchmark matrix immediately, or select your own combination of CEX, DEX, and NFT venues in the Explorer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COMPARISON_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadPresetCompare(preset.exchangeIds)}
                    className="text-start p-4 rounded-lg bg-navy-800/80 hover:bg-navy-800 border border-navy-700 hover:border-emerald-500/60 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-sm text-white group-hover:text-emerald-300 transition-colors">
                        {preset.label}
                      </span>
                      <ArrowRight className={`w-4 h-4 text-emerald-400 shrink-0 ${isRTL ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5">{preset.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Non-Fabrication Principles */}
            <div className="lg:col-span-6 bg-navy-950/60 border border-navy-800 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  Phase 1 Data Integrity Standard
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'methodology' })}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  Read Methodology
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div className="pb-4 border-b border-navy-800">
                  <p className="font-semibold text-white">01. Zero Invented Listing Fees</p>
                  <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                    Private commercial terms and listing fee agreements are explicitly marked &ldquo;Not publicly disclosed&rdquo; rather than estimated.
                  </p>
                </div>
                <div className="pb-4 border-b border-navy-800">
                  <p className="font-semibold text-white">02. Unverified Acceptance &amp; Timelines</p>
                  <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                    Acceptance odds, review queues, and onboarding SLAs are marked &ldquo;Not verified&rdquo; or &ldquo;Not publicly disclosed&rdquo; until verified integrations are connected.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-white">03. Explicit Regulatory Neutrality</p>
                  <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                    Jurisdictional licenses and compliance approvals are never inferred or synthesized; every venue carries an explicit &ldquo;Not verified&rdquo; status in Phase 1.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
