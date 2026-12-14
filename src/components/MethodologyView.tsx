import { ArrowRight } from 'lucide-react';
import { AppView } from '../types/exchange';

interface MethodologyViewProps {
  onNavigate: (view: AppView) => void;
}

export function MethodologyView({ onNavigate }: MethodologyViewProps) {
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)]">
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-semibold text-emerald-400">ExchangeMatch™ · Phase 1 Documentation</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2">
            Classification &amp; Verification Methodology
          </h1>
          <p className="text-slate-300 text-base mt-3 max-w-2xl leading-relaxed">
            How ExchangeMatch™ structures centralized exchanges, decentralized protocols, and NFT marketplaces while maintaining strict factual restraint on unverified commercial and regulatory records.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-navy-900">
            01. Strict Non-Fabrication Policy
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            In Phase 1, ExchangeMatch™ operates on a structured demonstration database. Many exchange listing terms, commercial fee schedules, acceptance probabilities, review durations, and country-by-country regulatory registrations are confidential, rapidly changing, or require direct legal verification.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs font-mono font-semibold text-navy-900">Not publicly disclosed</p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Used when an exchange does not publish standardized commercial listing fees, processing timelines, or corporate headquarters locations in open public documentation.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs font-mono font-semibold text-navy-900">Not verified</p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Used for acceptance status, jurisdictional regulatory authorizations, and unconfirmed fiat rails where live primary-source verification is reserved for subsequent platform phases.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-navy-900">
            02. Venue Taxonomy
          </h2>
          <div className="divide-y divide-slate-200 text-sm">
            <div className="py-4 first:pt-0">
              <h3 className="font-semibold text-navy-900">Centralized Exchanges (CEX)</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Custodial platforms operating off-chain central limit order books (CLOBs), mandatory identity verification (KYC/KYB), fiat funding rails, and institutional APIs (REST, WebSocket, FIX).
              </p>
            </div>
            <div className="py-4">
              <h3 className="font-semibold text-navy-900">Decentralized Exchanges (DEX)</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Non-custodial protocols settling trades on-chain via automated market makers (AMMs), cross-venue liquidity aggregators, or sovereign validator order-book app-chains.
              </p>
            </div>
            <div className="py-4 last:pb-0">
              <h3 className="font-semibold text-navy-900">NFT Marketplaces</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Non-custodial marketplaces and NFT AMMs supporting ERC-721, ERC-1155, Solana SPL/cNFT, and Bitcoin Ordinals via signed-order contracts, reserve auctions, or collection bid pools.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              Explore or compare venues now
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Filter by supported chains, custody architecture, token standards, and API interfaces.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'explorer' })}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open Explorer</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'compare' })}
              className="px-4 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              Open Compare
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
