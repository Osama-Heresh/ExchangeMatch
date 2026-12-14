import { useState } from 'react';
import { Building2, Globe, LogIn, Menu, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../engine/i18n/i18nContext';
import { AppView } from '../types/exchange';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentView: AppView;
  compareCount: number;
  onNavigate: (view: AppView) => void;
}

export function Header({ currentView, compareCount, onNavigate }: HeaderProps) {
  const { firebaseUser, userProfile, activeOrganization, pendingInvitations } = useAuth();
  const { language, toggleLanguage, t, isRTL } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  const isExplorerActive = currentView.page === 'explorer' || currentView.page === 'profile';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'home' })}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 rounded-md cursor-pointer shrink-0"
          aria-label="ExchangeMatch home"
        >
          <BrandLogo variant="dark" size="md" />
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 text-xs xl:text-sm font-medium" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleNav({ page: 'home' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'home'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.home')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'explorer' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isExplorerActive
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.explorer')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'cost-calculator' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'cost-calculator'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.costCalculator')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'timeline-intelligence' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'timeline-intelligence'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.timelineIntelligence')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'compare' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              currentView.page === 'compare'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {compareCount > 0 ? t('nav.compareWithCount', { count: compareCount }) : t('nav.compare')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'assistant' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'assistant'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.assistant')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'preparation-advisor' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'preparation-advisor'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.prepAdvisor')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'pricing' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'pricing' || currentView.page === 'billing' || currentView.page === 'checkout'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.plans')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'academy' })}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView.page === 'academy'
                ? 'border-emerald-600 text-navy-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-navy-900'
            }`}
          >
            {t('nav.academy')}
          </button>
          {firebaseUser && (
            <button
              type="button"
              onClick={() => handleNav({ page: 'workspace' })}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                currentView.page === 'workspace' || currentView.page === 'organization'
                  ? 'border-emerald-600 text-navy-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-navy-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>{t('nav.workspace')}</span>
              {pendingInvitations.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 text-[10px] font-bold bg-emerald-600 text-white rounded-md">
                  {pendingInvitations.length}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Language Selector, Auth & Primary Action */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {/* Accessible Bilingual Language Toggle */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-100 text-navy-900 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title={t('nav.switchLanguage')}
            aria-label={t('nav.switchLanguage')}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="font-semibold">{language === 'en' ? 'العربية' : 'English'}</span>
          </button>

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleNav({ page: 'account' })}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer max-w-[150px]"
              title={activeOrganization?.organization.name || firebaseUser.email || t('nav.account')}
            >
              <User className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {userProfile?.displayName || firebaseUser.displayName || t('nav.account')}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav({ page: 'auth', mode: 'login' })}
              className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.signIn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNav({ page: 'find-exchange' })}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              currentView.page === 'find-exchange'
                ? 'bg-navy-900 text-white ring-2 ring-emerald-500 ring-offset-2'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {t('nav.findMyExchange')}
          </button>
        </div>

        {/* Mobile & Tablet Menu Trigger */}
        <div className="lg:hidden flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-navy-900 inline-flex items-center gap-1 cursor-pointer"
            aria-label={t('nav.switchLanguage')}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            <span>{language === 'en' ? 'العربية' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav({ page: 'home' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'home'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.home')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'explorer' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              isExplorerActive
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.explorer')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'cost-calculator' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'cost-calculator'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.costCalculator')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'timeline-intelligence' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'timeline-intelligence'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.timelineIntelligence')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'compare' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer tabular-nums ${
              currentView.page === 'compare'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {compareCount > 0 ? t('nav.compareWithCount', { count: compareCount }) : t('nav.compare')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'assistant' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'assistant'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.assistant')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'preparation-advisor' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'preparation-advisor'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.prepAdvisor')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'pricing' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'pricing'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.plans')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'academy' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'academy'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('academy.brandFull')}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'billing' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'billing'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.billing')}
          </button>
          {firebaseUser && (
            <button
              type="button"
              onClick={() => handleNav({ page: 'workspace' })}
              className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
                currentView.page === 'workspace' || currentView.page === 'organization'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t('nav.workspace')}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              handleNav(firebaseUser ? { page: 'account' } : { page: 'auth', mode: 'login' })
            }
            className="w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {firebaseUser ? t('nav.account') : `${t('nav.signIn')} / ${t('common.create')}`}
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'methodology' })}
            className={`w-full text-start px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
              currentView.page === 'methodology'
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('nav.methodology')}
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleNav({ page: 'find-exchange' })}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors min-h-[44px] cursor-pointer"
            >
              {t('nav.findMyExchange')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
