import { useI18n } from '../engine/i18n/i18nContext';
import { AppView } from '../types/exchange';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useI18n();

  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-navy-800/80">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo variant="light" size="md" />
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              {t('footer.description')}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">{t('footer.platform')}</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'home' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.home')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'explorer', initialCategory: 'ALL' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.explorer')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'find-exchange' })}
                  className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors cursor-pointer"
                >
                  {t('nav.findMyExchange')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'cost-calculator' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.costCalculator')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'timeline-intelligence' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.timelineIntelligence')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'assistant' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.assistant')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'preparation-advisor' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.prepAdvisor')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'compare' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.compare')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'academy' })}
                  className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors cursor-pointer"
                >
                  {t('academy.brandShort')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'methodology' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('footer.methodology')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.admin')}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">{t('footer.categoriesAndAccount')}</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'explorer', initialCategory: 'CEX' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('explorer.categoryCex')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'explorer', initialCategory: 'DEX' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('explorer.categoryDex')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'explorer', initialCategory: 'NFT' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('explorer.categoryNft')}
                </button>
              </li>
              <li className="pt-2 border-t border-navy-800/80">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'pricing' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.plans')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'billing' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.billing')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'workspace' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.workspace')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'organization' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.organization')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'account' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('nav.account')}
                </button>
              </li>
              <li className="flex items-center gap-4 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'terms' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('footer.terms')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'privacy' })}
                  className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {t('footer.privacy')}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            {t('footer.disclaimer')}
          </p>
          <p className="whitespace-nowrap shrink-0">{t('footer.copyright')}</p>
        </div>
      </div>
    </footer>
  );
}
