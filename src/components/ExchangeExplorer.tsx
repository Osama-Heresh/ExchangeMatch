import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  GitCompare,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ALL_CHAINS,
  ALL_TOKEN_STANDARDS,
  EXCHANGES,
  getCategoryLabel,
} from '../data/exchanges';
import { useI18n } from '../engine/i18n/i18nContext';
import {
  ApiAccessType,
  AppView,
  CustodyModel,
  ExchangeRecord,
  ExplorerFilters,
  FiatSupportStatus,
  SortOption,
  VenueCategory,
} from '../types/exchange';
import { PersistedVerificationDataset } from '../types/verification';
import {
  calculateVenueDataQuality,
  getEffectiveField,
} from '../engine/verificationEngine';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';
import { AcademyContextualLink } from './AcademyContextualLink';

interface ExchangeExplorerProps {
  initialCategory?: 'ALL' | VenueCategory;
  initialSearch?: string;
  selectedCompareIds: string[];
  maxCompareLimit: number;
  compareWarning: string | null;
  verificationDataset: PersistedVerificationDataset;
  onNavigate: (view: AppView) => void;
  onToggleCompare: (exchangeId: string) => void;
}

const CUSTODY_OPTIONS: CustodyModel[] = [
  'Custodial Order Book',
  'Non-Custodial AMM',
  'Non-Custodial Order Book',
  'Non-Custodial Aggregator',
  'Non-Custodial Marketplace Protocol',
];

const API_OPTIONS: ApiAccessType[] = [
  'REST & WebSocket',
  'FIX Protocol',
  'Smart Contract / Subgraph',
  'GraphQL & REST',
  'SDK & RPC API',
];

const DEFAULT_FILTERS: ExplorerFilters = {
  search: '',
  category: 'ALL',
  chains: [],
  custodyModels: [],
  tokenStandards: [],
  fiatSupport: 'ALL',
  apiAccess: [],
  sortBy: 'name-asc',
};

export function ExchangeExplorer({
  initialCategory = 'ALL',
  initialSearch = '',
  selectedCompareIds,
  maxCompareLimit,
  compareWarning,
  verificationDataset,
  onNavigate,
  onToggleCompare,
}: ExchangeExplorerProps) {
  const { t, formatNumber, isRTL } = useI18n();
  const [filters, setFilters] = useState<ExplorerFilters>({
    ...DEFAULT_FILTERS,
    category: initialCategory,
    search: initialSearch,
  });
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      category: initialCategory,
      search: initialSearch,
    }));
  }, [initialCategory, initialSearch]);

  const categoryCounts = useMemo(() => {
    return {
      ALL: EXCHANGES.length,
      CEX: EXCHANGES.filter((e) => e.category === 'CEX').length,
      DEX: EXCHANGES.filter((e) => e.category === 'DEX').length,
      NFT: EXCHANGES.filter((e) => e.category === 'NFT').length,
    };
  }, []);

  const filteredExchanges = useMemo<ExchangeRecord[]>(() => {
    const q = filters.search.trim().toLowerCase();

    const list = EXCHANGES.filter((ex) => {
      if (filters.category !== 'ALL' && ex.category !== filters.category) {
        return false;
      }

      if (q) {
        const haystack = [
          ex.name,
          ex.category,
          getCategoryLabel(ex.category),
          ex.custodyModel,
          ex.hqLocation,
          ex.primaryFocus,
          ex.summary,
          ...ex.supportedChains,
          ...ex.tokenStandards,
          ...ex.orderMechanisms,
          ...ex.apiAccess,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filters.chains.length > 0) {
        const matchesChain = filters.chains.some((c) => ex.supportedChains.includes(c));
        if (!matchesChain) return false;
      }

      if (filters.custodyModels.length > 0) {
        if (!filters.custodyModels.includes(ex.custodyModel)) return false;
      }

      if (filters.tokenStandards.length > 0) {
        const matchesStd = filters.tokenStandards.some((s) => ex.tokenStandards.includes(s));
        if (!matchesStd) return false;
      }

      if (filters.fiatSupport !== 'ALL' && ex.fiatSupport !== filters.fiatSupport) {
        return false;
      }

      if (filters.apiAccess.length > 0) {
        const matchesApi = filters.apiAccess.some((a) => ex.apiAccess.includes(a));
        if (!matchesApi) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'founded-asc': {
          const yearA = typeof a.foundedYear === 'number' ? a.foundedYear : 9999;
          const yearB = typeof b.foundedYear === 'number' ? b.foundedYear : 9999;
          return yearA - yearB || a.name.localeCompare(b.name);
        }
        case 'chains-desc':
          return b.supportedChains.length - a.supportedChains.length || a.name.localeCompare(b.name);
      }
    });
  }, [filters]);

  const activeFilterCount =
    filters.chains.length +
    filters.custodyModels.length +
    filters.tokenStandards.length +
    filters.apiAccess.length +
    (filters.fiatSupport !== 'ALL' ? 1 : 0) +
    (filters.search.trim() ? 1 : 0);

  const toggleArrayValue = <T extends string>(
    key: 'chains' | 'custodyModels' | 'tokenStandards' | 'apiAccess',
    value: T
  ) => {
    setFilters((prev) => {
      const current = prev[key] as T[];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...prev, [key]: next };
    });
  };

  const resetAllFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
  };

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <span className="font-display font-semibold text-sm text-navy-900">
          Advanced Filters
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset ({activeFilterCount})</span>
          </button>
        )}
      </div>

      {/* Supported Chains */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-700">Supported Networks</h3>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {ALL_CHAINS.map((chain) => {
            const checked = filters.chains.includes(chain);
            return (
              <label
                key={chain}
                className="flex items-center gap-2.5 py-1 text-sm text-slate-700 hover:text-navy-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleArrayValue('chains', chain)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <span className="truncate">{chain}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Custody & Architecture */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-700">Custody &amp; Architecture</h3>
        <div className="space-y-1.5">
          {CUSTODY_OPTIONS.map((model) => {
            const checked = filters.custodyModels.includes(model);
            return (
              <label
                key={model}
                className="flex items-start gap-2.5 py-1 text-sm text-slate-700 hover:text-navy-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleArrayValue('custodyModels', model)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <span className="leading-snug">{model}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Token Standards */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-700">Token &amp; Asset Standards</h3>
        <div className="space-y-1.5">
          {ALL_TOKEN_STANDARDS.map((std) => {
            const checked = filters.tokenStandards.includes(std);
            return (
              <label
                key={std}
                className="flex items-center gap-2.5 py-1 text-sm text-slate-700 hover:text-navy-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleArrayValue('tokenStandards', std)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <span>{std}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Fiat On-Ramp Support */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-700">Fiat Settlement Rails</h3>
        <div className="space-y-1.5">
          {(['ALL', 'Supported', 'Not supported', 'Not verified'] as const).map((status) => (
            <label
              key={status}
              className="flex items-center gap-2.5 py-1 text-sm text-slate-700 hover:text-navy-900 cursor-pointer"
            >
              <input
                type="radio"
                name="fiat-support"
                checked={filters.fiatSupport === status}
                onChange={() =>
                  setFilters((prev) => ({ ...prev, fiatSupport: status as 'ALL' | FiatSupportStatus }))
                }
                className="w-4 h-4 border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
              />
              <span>{status === 'ALL' ? 'Any fiat status' : status}</span>
            </label>
          ))}
        </div>
      </div>

      {/* API Access */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-700">API &amp; Developer Access</h3>
        <div className="space-y-1.5">
          {API_OPTIONS.map((api) => {
            const checked = filters.apiAccess.includes(api);
            return (
              <label
                key={api}
                className="flex items-center gap-2.5 py-1 text-sm text-slate-700 hover:text-navy-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleArrayValue('apiAccess', api)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <span>{api}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-20">
      {/* Explorer Header Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-emerald-400">{t('explorer.title')}</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                {t('explorer.title')}
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                {t('explorer.subtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <AcademyContextualLink conceptId="cex" onNavigate={onNavigate} />
              <AcademyContextualLink conceptId="liquidity" onNavigate={onNavigate} />
              <AcademyContextualLink conceptId="exchange-vs-cmc" onNavigate={onNavigate} />
              <button
                type="button"
                onClick={() => onNavigate({ page: 'compare' })}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                <span>{selectedCompareIds.length > 0 ? t('nav.compareWithCount', { count: selectedCompareIds.length }) : t('nav.compare')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Workspace Controls Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Segmented Category Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(
                [
                  { id: 'ALL', label: `${t('explorer.allCategories')} (${formatNumber(categoryCounts.ALL)})` },
                  { id: 'CEX', label: `${t('explorer.categoryCex')} (${formatNumber(categoryCounts.CEX)})` },
                  { id: 'DEX', label: `${t('explorer.categoryDex')} (${formatNumber(categoryCounts.DEX)})` },
                  { id: 'NFT', label: `${t('explorer.categoryNft')} (${formatNumber(categoryCounts.NFT)})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, category: tab.id }))}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    filters.category === tab.id
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search, Sort & View Controls */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-1 lg:max-w-xl justify-end">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isRTL ? 'right-3' : 'left-3'
                  }`}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder={t('explorer.searchPlaceholder')}
                  aria-label="Filter exchanges by keyword"
                  className={`w-full h-10 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 ${
                    isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              <div className="inline-flex items-center gap-1.5 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-500 hidden sm:block" aria-hidden="true" />
                <select
                  aria-label="Sort exchanges"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOption }))
                  }
                  className="h-10 px-3 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="name-asc">{t('explorer.sortNameAsc')}</option>
                  <option value="name-desc">{t('explorer.sortNameDesc')}</option>
                  <option value="founded-asc">{t('explorer.sortFoundedAsc')}</option>
                  <option value="chains-desc">{t('explorer.networks')}</option>
                </select>
              </div>

              <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`h-10 px-3 inline-flex items-center justify-center cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`h-10 px-3 inline-flex items-center justify-center cursor-pointer transition-colors border-l border-slate-300 ${
                    viewMode === 'table'
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="lg:hidden h-10 px-3 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-navy-900 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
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
        </div>
      </div>

      {/* Main Content Layout: Filter Rail + Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5">
            {filterSidebarContent}
          </aside>

          {/* Mobile Collapsible Filter Panel */}
          {mobileFiltersOpen && (
            <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="font-display font-bold text-sm text-navy-900">Filter Venues</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-2 text-slate-500 hover:text-navy-900 cursor-pointer"
                  aria-label="Close filters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {filterSidebarContent}
            </div>
          )}

          {/* Results Column */}
          <div className="lg:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <p className="tabular-nums">
                {t('explorer.venuesFound', { count: formatNumber(filteredExchanges.length) })}
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  {t('explorer.clearAll')}
                </button>
              )}
            </div>

            {filteredExchanges.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
                <p className="font-display text-lg font-bold text-navy-900">
                  {t('explorer.noResults')}
                </p>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {t('explorer.resetToViewAll')}
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer"
                >
                  {t('explorer.resetFilters')}
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredExchanges.map((ex) => {
                  const isSelected = selectedCompareIds.includes(ex.id);
                  return (
                    <article
                      key={ex.id}
                      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5 hover:border-slate-300 transition-colors"
                    >
                      <div className="space-y-4">
                        {/* Card Header (Zero-pill metadata) */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <VenueMonogram shortCode={ex.shortCode} category={ex.category} size="md" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'profile', exchangeId: ex.id })}
                                className="font-display text-lg font-bold text-navy-900 hover:text-emerald-700 text-start truncate block max-w-full cursor-pointer"
                              >
                                <bdi>{ex.name}</bdi>
                              </button>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {getCategoryLabel(ex.category)} · {t('profile.founded')}{' '}
                                {typeof ex.foundedYear === 'number'
                                  ? formatNumber(ex.foundedYear, { useGrouping: false })
                                  : t('common.notDisclosed')}
                              </p>
                            </div>
                          </div>
                        </div>

                        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                          {ex.summary}
                        </p>

                        {/* Structured Attributes & Provenance */}
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-100 text-xs">
                          <div>
                            <dt className="text-slate-500">{t('explorer.custodyModel')}</dt>
                            <dd className="font-medium text-navy-900 mt-0.5 truncate" title={ex.custodyModel}>
                              {ex.custodyModel}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('explorer.networks')} ({formatNumber(ex.supportedChains.length)})</dt>
                            <dd className="font-medium text-navy-900 mt-0.5 truncate" title={ex.supportedChains.join(', ')}>
                              <bdi>
                                {ex.supportedChains.slice(0, 2).join(', ')}
                                {ex.supportedChains.length > 2 ? ` +${ex.supportedChains.length - 2}` : ''}
                              </bdi>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('explorer.listingFee')}</dt>
                            <dd className="font-mono text-slate-600 mt-0.5 truncate"><bdi>{ex.listingFee}</bdi></dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{t('explorer.dataConfidence')}</dt>
                            <dd
                              className="font-mono font-semibold text-navy-900 mt-0.5 tabular-nums"
                              title="Measures source authority, verification coverage, freshness, and traceability — not a venue safety rating."
                            >
                              {calculateVenueDataQuality(ex.id, verificationDataset).overallScore}/100
                            </dd>
                          </div>
                        </dl>

                        {/* Compact Public Verification Indicators */}
                        {(() => {
                          const chainsProv = getEffectiveField(
                            verificationDataset,
                            ex.id,
                            'supportedBlockchains'
                          );
                          const feeProv = getEffectiveField(
                            verificationDataset,
                            ex.id,
                            'listingFees'
                          );
                          const regProv = getEffectiveField(
                            verificationDataset,
                            ex.id,
                            'regulatoryRegistrations'
                          );
                          return (
                            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                              {chainsProv && (
                                <VerificationIndicator
                                  label="Chains"
                                  field={chainsProv.field}
                                  freshness={chainsProv.freshness}
                                  compact
                                />
                              )}
                              {feeProv && (
                                <VerificationIndicator
                                  label="Fee"
                                  field={feeProv.field}
                                  freshness={feeProv.freshness}
                                  compact
                                />
                              )}
                              {regProv && (
                                <VerificationIndicator
                                  label="Reg"
                                  field={regProv.field}
                                  freshness={regProv.freshness}
                                  compact
                                />
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(ex.id)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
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
                          className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {t('profile.title')}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* Table View */
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-3.5 px-5 text-start">{t('explorer.venues')}</th>
                        <th className="py-3.5 px-4 text-start">{t('common.category')}</th>
                        <th className="py-3.5 px-4 text-start">{t('explorer.custodyModel')}</th>
                        <th className="py-3.5 px-4 text-start">{t('explorer.networks')}</th>
                        <th className="py-3.5 px-4 text-start">{t('explorer.listingFee')}</th>
                        <th className="py-3.5 px-4 text-start">{t('explorer.dataConfidence')}</th>
                        <th className="py-3.5 px-5 text-end">{t('common.actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredExchanges.map((ex) => {
                        const isSelected = selectedCompareIds.includes(ex.id);
                        const quality = calculateVenueDataQuality(ex.id, verificationDataset);
                        const feeProv = getEffectiveField(verificationDataset, ex.id, 'listingFees');
                        return (
                          <tr key={ex.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3.5 px-5">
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
                                  <div className="text-xs text-slate-500 tabular-nums">
                                    {t('profile.founded')}{' '}
                                    {typeof ex.foundedYear === 'number'
                                      ? formatNumber(ex.foundedYear, { useGrouping: false })
                                      : t('common.notDisclosed')}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold text-navy-900 whitespace-nowrap">
                              {ex.category}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                              {ex.custodyModel}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                              {ex.supportedChains.length} networks
                            </td>
                            <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                              {feeProv ? (
                                <VerificationIndicator
                                  field={feeProv.field}
                                  freshness={feeProv.freshness}
                                  compact
                                />
                              ) : (
                                <span className="font-mono text-slate-500">{ex.listingFee}</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-mono font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                              {quality.overallScore}/100
                            </td>
                            <td className="py-3.5 px-5 text-end">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleCompare(ex.id)}
                                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                                      : 'bg-white border-slate-300 text-slate-700 hover:border-navy-900'
                                  }`}
                                >
                                  {isSelected ? t('compare.selected') : t('nav.compare')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onNavigate({ page: 'profile', exchangeId: ex.id })}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
