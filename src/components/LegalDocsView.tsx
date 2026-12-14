import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useI18n } from '../engine/i18n/i18nContext';
import { AppView } from '../types/exchange';

interface LegalDocsViewProps {
  docType: 'terms' | 'privacy';
  onNavigate: (view: AppView) => void;
}

export function LegalDocsView({ docType, onNavigate }: LegalDocsViewProps) {
  const { t, isRTL } = useI18n();
  const isTerms = docType === 'terms';
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
        >
          <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('legal.backHome')}</span>
        </button>

        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold text-emerald-700">{t('legal.governanceTag')}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            {isTerms ? t('legal.termsTitle') : t('legal.privacyTitle')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t('legal.effectiveVersion')}</p>
        </div>

        {isTerms ? (
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>{t('legal.termsIntro')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.termsS1Title')}
            </h2>
            <p>{t('legal.termsS1Body')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.termsS2Title')}
            </h2>
            <p>{t('legal.termsS2Body')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.termsS3Title')}
            </h2>
            <p>{t('legal.termsS3Body')}</p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>{t('legal.privacyIntro')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.privacyS1Title')}
            </h2>
            <p>{t('legal.privacyS1Body')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.privacyS2Title')}
            </h2>
            <p>{t('legal.privacyS2Body')}</p>
            <h2 className="font-display text-base font-bold text-navy-900 pt-2">
              {t('legal.privacyS3Title')}
            </h2>
            <p>{t('legal.privacyS3Body')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
