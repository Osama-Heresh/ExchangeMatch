import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TECHNICAL_GLOSSARY } from '../engine/i18n/glossary';
import { useI18n } from '../engine/i18n/i18nContext';
import { AppView } from '../types/exchange';

interface MethodologyViewProps {
  onNavigate: (view: AppView) => void;
}

export function MethodologyView({ onNavigate }: MethodologyViewProps) {
  const { t, isRTL } = useI18n();
  const DirectionArrow = isRTL ? ArrowLeft : ArrowRight;
  const glossaryEntries = Object.entries(TECHNICAL_GLOSSARY);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)]">
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-semibold text-emerald-400">{t('methodology.bannerTag')}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2">
            {t('methodology.title')}
          </h1>
          <p className="text-slate-300 text-base mt-3 max-w-2xl leading-relaxed">
            {t('methodology.subtitle')}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-navy-900">
            {t('methodology.nonFabTitle')}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('methodology.nonFabBody')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs font-semibold text-navy-900">
                {t('methodology.notPubliclyDisclosed')}
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {t('methodology.notPubliclyDisclosedDesc')}
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs font-semibold text-navy-900">
                {t('methodology.notVerified')}
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {t('methodology.notVerifiedDesc')}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-navy-900">
            {t('methodology.taxonomyTitle')}
          </h2>
          <div className="divide-y divide-slate-200 text-sm">
            <div className="py-4 first:pt-0">
              <h3 className="font-semibold text-navy-900">{t('methodology.cexTitle')}</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                {t('methodology.cexDesc')}
              </p>
            </div>
            <div className="py-4">
              <h3 className="font-semibold text-navy-900">{t('methodology.dexTitle')}</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                {t('methodology.dexDesc')}
              </p>
            </div>
            <div className="py-4 last:pb-0">
              <h3 className="font-semibold text-navy-900">{t('methodology.nftTitle')}</h3>
              <p className="text-slate-600 mt-1 leading-relaxed">
                {t('methodology.nftDesc')}
              </p>
            </div>
          </div>
        </section>

        {/* 03. Bilingual Technical Crypto Glossary */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              {t('methodology.glossaryTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t('methodology.glossarySubtitle')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {glossaryEntries.map(([key, term]) => (
              <div
                key={key}
                className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-display font-bold text-sm text-navy-900">
                    <bdi>{term.en}</bdi>
                    {term.abbreviation && (
                      <span className="ms-1.5 font-mono text-xs text-emerald-700">
                        ({term.abbreviation})
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-sm text-emerald-800" dir="rtl">
                    {term.ar}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {isRTL ? term.definitionAr : term.definitionEn}
                </p>
                <p
                  className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-200/80 pt-1.5"
                  dir={isRTL ? 'ltr' : 'rtl'}
                >
                  {isRTL ? term.definitionEn : term.definitionAr}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              {t('methodology.ctaTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t('methodology.ctaSubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'explorer' })}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{t('methodology.openExplorer')}</span>
              <DirectionArrow className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'compare' })}
              className="px-4 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              {t('methodology.openCompare')}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
