import { Fragment, useMemo, useState } from 'react';
import { Download, Plus, RotateCcw, X } from 'lucide-react';
import {
  COMPARISON_PRESETS,
  EXCHANGES,
  getCategoryLabel,
} from '../data/exchanges';
import {
  calculateVenueDataQuality,
  getEffectiveField,
} from '../engine/verificationEngine';
import { AppView, ExchangeRecord } from '../types/exchange';
import { PersistedVerificationDataset } from '../types/verification';
import { VenueMonogram } from './VenueMonogram';
import { VerificationIndicator } from './VerificationIndicator';

interface ExchangeCompareProps {
  selectedCompareIds: string[];
  maxCompareLimit: number;
  verificationDataset: PersistedVerificationDataset;
  onNavigate: (view: AppView) => void;
  onRemoveCompare: (exchangeId: string) => void;
  onAddCompare: (exchangeId: string) => void;
  onClearCompare: () => void;
  onLoadPresetCompare: (exchangeIds: string[]) => void;
}

interface ComparisonRowDef {
  key: string;
  label: string;
  section: string;
  getValue: (ex: ExchangeRecord) => string;
  isDisclosure?: boolean;
}

const COMPARISON_ROWS: ComparisonRowDef[] = [
  // Section 1: Identity & Governance
  {
    key: 'category',
    label: 'Venue Type',
    section: 'Identity & Custody',
    getValue: (ex) => getCategoryLabel(ex.category),
  },
  {
    key: 'foundedYear',
    label: 'Founded Year',
    section: 'Identity & Custody',
    getValue: (ex) => String(ex.foundedYear),
  },
  {
    key: 'hqLocation',
    label: 'HQ / Origin',
    section: 'Identity & Custody',
    getValue: (ex) => ex.hqLocation,
  },
  {
    key: 'custodyModel',
    label: 'Custody Model',
    section: 'Identity & Custody',
    getValue: (ex) => ex.custodyModel,
  },
  {
    key: 'kycModel',
    label: 'KYC / Access',
    section: 'Identity & Custody',
    getValue: (ex) => ex.kycModel,
  },

  // Section 2: Commercial & Regulatory Disclosures
  {
    key: 'listingFee',
    label: 'Listing Fee',
    section: 'Listing & Regulatory Disclosures',
    getValue: (ex) => ex.listingFee,
    isDisclosure: true,
  },
  {
    key: 'acceptanceStatus',
    label: 'Acceptance Status',
    section: 'Listing & Regulatory Disclosures',
    getValue: (ex) => ex.acceptanceStatus,
    isDisclosure: true,
  },
  {
    key: 'processingTime',
    label: 'Processing Time',
    section: 'Listing & Regulatory Disclosures',
    getValue: (ex) => ex.processingTime,
    isDisclosure: true,
  },
  {
    key: 'regulatoryStatus',
    label: 'Regulatory Status',
    section: 'Listing & Regulatory Disclosures',
    getValue: (ex) => ex.regulatoryStatus,
    isDisclosure: true,
  },

  // Section 3: Networks & Asset Standards
  {
    key: 'chainCount',
    label: 'Network Count',
    section: 'Networks & Asset Standards',
    getValue: (ex) => `${ex.supportedChains.length} networks`,
  },
  {
    key: 'supportedChains',
    label: 'Supported Chains',
    section: 'Networks & Asset Standards',
    getValue: (ex) => ex.supportedChains.join(', '),
  },
  {
    key: 'tokenStandards',
    label: 'Token Standards',
    section: 'Networks & Asset Standards',
    getValue: (ex) => ex.tokenStandards.join(', '),
  },
  {
    key: 'settlementLayer',
    label: 'Settlement Layer',
    section: 'Networks & Asset Standards',
    getValue: (ex) => ex.settlementLayer,
  },

  // Section 4: Execution & Connectivity
  {
    key: 'orderMechanisms',
    label: 'Execution Mechanics',
    section: 'Execution & Connectivity',
    getValue: (ex) => ex.orderMechanisms.join(' · '),
  },
  {
    key: 'fiatSupport',
    label: 'Fiat Support',
    section: 'Execution & Connectivity',
    getValue: (ex) => ex.fiatSupport,
  },
  {
    key: 'apiAccess',
    label: 'API & SDK Interfaces',
    section: 'Execution & Connectivity',
    getValue: (ex) => ex.apiAccess.join(', '),
  },
  {
    key: 'primaryFocus',
    label: 'Primary Focus',
    section: 'Execution & Connectivity',
    getValue: (ex) => ex.primaryFocus,
  },
];

export function ExchangeCompare({
  selectedCompareIds,
  maxCompareLimit,
  verificationDataset,
  onNavigate,
  onRemoveCompare,
  onAddCompare,
  onClearCompare,
  onLoadPresetCompare,
}: ExchangeCompareProps) {
  const [highlightDifferences, setHighlightDifferences] = useState(true);
  const [addSelectionId, setAddSelectionId] = useState('');

  const selectedExchanges = useMemo<ExchangeRecord[]>(() => {
    return selectedCompareIds
      .map((id) => EXCHANGES.find((ex) => ex.id === id))
      .filter((ex): ex is ExchangeRecord => Boolean(ex));
  }, [selectedCompareIds]);

  const availableToAdd = useMemo(() => {
    return EXCHANGES.filter((ex) => !selectedCompareIds.includes(ex.id)).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [selectedCompareIds]);

  const groupedSections = useMemo(() => {
    const sections: { title: string; rows: ComparisonRowDef[] }[] = [];
    for (const row of COMPARISON_ROWS) {
      let existing = sections.find((s) => s.title === row.section);
      if (!existing) {
        existing = { title: row.section, rows: [] };
        sections.push(existing);
      }
      existing.rows.push(row);
    }
    return sections;
  }, []);

  const handleAddFromDropdown = (id: string) => {
    if (!id) return;
    onAddCompare(id);
    setAddSelectionId('');
  };

  const handleExportCsv = () => {
    if (selectedExchanges.length < 2) return;
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = ['Attribute', ...selectedExchanges.map((ex) => ex.name)].map(escapeCsv).join(',');
    const lines = COMPARISON_ROWS.map((row) => {
      const cells = [row.label, ...selectedExchanges.map((ex) => row.getValue(ex))];
      return cells.map(escapeCsv).join(',');
    });
    const csvContent = [header, ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exchangematch-comparison-${selectedExchanges.length}-venues.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const canCompare = selectedExchanges.length >= 2 && selectedExchanges.length <= maxCompareLimit;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-16">
      {/* Header */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                Exchange Comparison Matrix · 2 to {maxCompareLimit} Venues
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                Side-by-side venue evaluation
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Compare centralized exchanges, decentralized protocols, and NFT marketplaces across architecture, network coverage, and disclosure status.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {canCompare && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'cost-calculator',
                        exchangeId: selectedExchanges[0]?.id,
                      })
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Cost Comparison</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'timeline-intelligence',
                        exchangeId: selectedExchanges[0]?.id,
                      })
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Timeline Comparison</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                </>
              )}
              {selectedExchanges.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCompare}
                  className="px-4 py-2 text-xs font-semibold text-slate-200 bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Selection</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Controls & Venue Slots Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 mr-1 tabular-nums">
                Selected ({selectedExchanges.length}/{maxCompareLimit}):
              </span>
              {selectedExchanges.map((ex) => (
                <div
                  key={ex.id}
                  className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-navy-900"
                >
                  <span>{ex.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(ex.id)}
                    aria-label={`Remove ${ex.name} from comparison`}
                    className="p-0.5 text-slate-500 hover:text-navy-900 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {selectedExchanges.length < maxCompareLimit && (
                <div className="inline-flex items-center gap-1.5">
                  <select
                    aria-label="Add exchange to comparison"
                    value={addSelectionId}
                    onChange={(e) => handleAddFromDropdown(e.target.value)}
                    className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="">+ Add venue ({availableToAdd.length} available)</option>
                    {availableToAdd.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.category})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {canCompare && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={highlightDifferences}
                  onChange={(e) => setHighlightDifferences(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                />
                <span>Highlight differences</span>
              </label>
            )}
          </div>

          {/* Preset Quick-Load Strip */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Quick benchmarks:</span>
            {COMPARISON_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onLoadPresetCompare(preset.exchangeIds)}
                className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Matrix or Minimum Selection State */}
        {!canCompare ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-5">
            <h2 className="font-display text-xl font-bold text-navy-900">
              {selectedExchanges.length === 0
                ? 'Select 2 to 5 venues to begin comparing'
                : `Add at least 1 more venue to compare alongside ${selectedExchanges[0].name}`}
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Use the venue selector above, load one of the preset benchmarks, or browse the Exchange Explorer to pick between 2 and {maxCompareLimit} venues.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'explorer' })}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Browse Exchange Explorer</span>
              </button>
              <button
                type="button"
                onClick={() => onLoadPresetCompare(COMPARISON_PRESETS[0].exchangeIds)}
                className="px-4 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
              >
                Load Major CEX Benchmark (4)
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="py-5 px-6 min-w-[210px] w-[220px] align-bottom sticky left-0 z-10 bg-slate-50 border-r border-slate-200 text-xs font-semibold text-slate-500">
                      Comparison Attribute
                    </th>
                    {selectedExchanges.map((ex) => (
                      <th key={ex.id} className="py-5 px-5 min-w-[220px] align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <VenueMonogram shortCode={ex.shortCode} category={ex.category} size="sm" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'profile', exchangeId: ex.id })}
                                className="font-display font-bold text-sm text-navy-900 hover:text-emerald-700 text-left truncate block cursor-pointer"
                              >
                                {ex.name}
                              </button>
                              <span className="text-xs font-normal text-slate-500">
                                {ex.category} · {ex.foundedYear}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCompare(ex.id)}
                            aria-label={`Remove ${ex.name}`}
                            className="p-1 text-slate-400 hover:text-navy-900 rounded cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groupedSections.map((section) => (
                    <Fragment key={`section-${section.title}`}>
                      <tr className="bg-navy-900/5 border-y border-slate-200">
                        <td
                          colSpan={1 + selectedExchanges.length}
                          className="py-2.5 px-6 text-xs font-display font-bold text-navy-900"
                        >
                          {section.title}
                        </td>
                      </tr>
                      {section.rows.map((row) => {
                        const values = selectedExchanges.map((ex) => row.getValue(ex));
                        const allEqual = values.every((v) => v === values[0]);
                        const showDiff = highlightDifferences && !allEqual;

                        return (
                          <tr
                            key={row.key}
                            className={`border-b border-slate-200 last:border-b-0 ${
                              showDiff ? 'bg-emerald-50/35' : 'bg-white'
                            }`}
                          >
                            <th
                              scope="row"
                              className={`py-3.5 px-6 text-xs font-semibold text-slate-700 sticky left-0 z-10 border-r border-slate-200 align-top ${
                                showDiff ? 'bg-emerald-50/70' : 'bg-white'
                              }`}
                            >
                              {row.label}
                            </th>
                            {selectedExchanges.map((ex, idx) => {
                              const val = values[idx];
                              return (
                                <td
                                  key={`${row.key}-${ex.id}`}
                                  className={`py-3.5 px-5 text-xs leading-relaxed align-top tabular-nums ${
                                    row.isDisclosure
                                      ? 'font-mono text-slate-500'
                                      : 'text-navy-900 font-medium'
                                  }`}
                                >
                                  {val}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </Fragment>
                  ))}

                  {/* Phase 2.3: Field-Level Verification & Data Quality Section */}
                  <tr className="bg-navy-900/5 border-y border-slate-200">
                    <td
                      colSpan={1 + selectedExchanges.length}
                      className="py-2.5 px-6 text-xs font-display font-bold text-navy-900"
                    >
                      Verification Provenance &amp; Data Quality (Documentation Only)
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200 bg-white">
                    <th
                      scope="row"
                      className="py-3.5 px-6 text-xs font-semibold text-slate-700 sticky left-0 z-10 border-r border-slate-200 bg-white align-top"
                    >
                      Data Quality Score (Not Ranking)
                    </th>
                    {selectedExchanges.map((ex) => {
                      const q = calculateVenueDataQuality(ex.id, verificationDataset);
                      return (
                        <td
                          key={`dq-${ex.id}`}
                          className="py-3.5 px-5 text-xs font-mono font-bold text-navy-900 tabular-nums align-top"
                        >
                          {q.overallScore}/100 ({q.verifiedFieldCount} verified)
                        </td>
                      );
                    })}
                  </tr>
                  {(
                    [
                      { key: 'supportedBlockchains', label: 'Blockchain Provenance' },
                      { key: 'listingFees', label: 'Listing Fee Provenance' },
                      { key: 'publishedProcessingTime', label: 'Processing Time Provenance' },
                      { key: 'regulatoryRegistrations', label: 'Regulatory Provenance' },
                    ] as const
                  ).map((provRow) => (
                    <tr key={provRow.key} className="border-b border-slate-200 last:border-b-0 bg-white">
                      <th
                        scope="row"
                        className="py-3.5 px-6 text-xs font-semibold text-slate-700 sticky left-0 z-10 border-r border-slate-200 bg-white align-top"
                      >
                        {provRow.label}
                      </th>
                      {selectedExchanges.map((ex) => {
                        const eff = getEffectiveField(
                          verificationDataset,
                          ex.id,
                          provRow.key
                        );
                        return (
                          <td key={`${provRow.key}-${ex.id}`} className="py-3.5 px-5 align-top">
                            {eff ? (
                              <VerificationIndicator
                                field={eff.field}
                                freshness={eff.freshness}
                                compact
                              />
                            ) : (
                              <span className="text-xs font-mono text-slate-500">Not Verified</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
