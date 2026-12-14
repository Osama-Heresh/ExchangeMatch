import { FormEvent, useState } from 'react';
import { BookOpen, Loader2, Send, ShieldAlert } from 'lucide-react';
import { useI18n } from '../engine/i18n/i18nContext';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import type {
  AcademyAssistantResponse,
  AcademyPathId,
} from '../types/academy';

interface AcademyAssistantPanelProps {
  activePathId: AcademyPathId;
  activeLessonId: string;
  onOpenModule: (pathId: AcademyPathId, lessonId: string) => void;
}

export function AcademyAssistantPanel({
  activePathId,
  activeLessonId,
  onOpenModule,
}: AcademyAssistantPanelProps) {
  const { language, t } = useI18n();
  const isAr = language === 'ar';
  const [question, setQuestion] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'experienced'>('beginner');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [response, setResponse] = useState<AcademyAssistantResponse | null>(null);

  const sampleQuestions = isAr
    ? [
        'ما الفرق بين العملة الأصلية (Coin) والرمز المميز (Token)؟',
        'هل إدراج رمزي في CoinMarketCap يعني إمكانية تداوله كمنصة؟',
        'هل إنشاء عقد ذكي ERC-20 يعني إدراجه في المنصات؟',
        'لماذا تفصل المشاريع رسوم الإدراج المباشرة عن رأس مال السيولة؟',
      ]
    : [
        'What is the real difference between a coin and a token?',
        'Is CoinMarketCap a cryptocurrency exchange?',
        'Does creating an ERC-20 smart contract mean my token is listed?',
        'Why should projects separate direct listing expenses from liquidity capital?',
      ];

  const handleSubmit = async (e?: FormEvent, presetQuestion?: string) => {
    if (e) e.preventDefault();
    const targetQ = (presetQuestion ?? question).trim();
    if (!targetQ || loading) return;
    if (presetQuestion) setQuestion(presetQuestion);

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await aiClient.askAcademyAssistant({
        question: targetQ,
        difficulty,
        language,
        currentPathId: activePathId,
        currentLessonId: activeLessonId,
      });
      setResponse(res);
    } catch (err) {
      if (err instanceof AiServiceError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          isAr
            ? 'تعذر الاتصال بالمساعد التعليمي حالياً.'
            : 'Unable to reach the ExchangeMatch Learning Assistant right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-navy-900">
            {t('academy.assistantTitle')}
          </h2>
          <p className="text-xs text-slate-600 mt-1">{t('academy.assistantSubtitle')}</p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setDifficulty('beginner')}
            className={`px-3 py-1.5 rounded-md cursor-pointer ${
              difficulty === 'beginner' ? 'bg-navy-900 text-white' : 'text-slate-600'
            }`}
          >
            {t('academy.levelBeginner')}
          </button>
          <button
            type="button"
            onClick={() => setDifficulty('experienced')}
            className={`px-3 py-1.5 rounded-md cursor-pointer ${
              difficulty === 'experienced' ? 'bg-emerald-600 text-white' : 'text-slate-600'
            }`}
          >
            {t('academy.levelExperienced')}
          </button>
        </div>
      </div>

      {/* Quick Prompt Presets */}
      <div className="flex flex-wrap gap-2">
        {sampleQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleSubmit(undefined, q)}
            className="text-start px-3 py-1.5 text-xs font-medium text-navy-900 bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t('academy.assistantPlaceholder')}
          aria-label={t('academy.assistantTitle')}
          className="flex-1 px-4 py-3 text-sm text-navy-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{loading ? t('academy.askingBtn') : t('academy.askBtn')}</span>
        </button>
      </form>

      {errorMsg && (
        <div role="status" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {response && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 border-b border-slate-200 pb-2">
            <span>
              {isAr ? 'المستوى المستخدم: ' : 'Adapted Depth: '}
              <strong className="text-navy-900">
                {response.difficultyAdapted === 'experienced'
                  ? t('academy.levelExperienced')
                  : t('academy.levelBeginner')}
              </strong>
            </span>
            <span className="font-mono">
              <bdi>{response.meta.model}</bdi>
            </span>
          </div>

          <p className="text-sm text-navy-900 leading-relaxed whitespace-pre-line">
            {response.answer}
          </p>

          {response.uncertaintyNotes.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
              <p className="font-semibold text-navy-900">
                {isAr ? 'ملاحظات الاختلافات والتغيرات:' : 'Policy & Jurisdictional Distinctions:'}
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {response.uncertaintyNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {response.referencedModules.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-navy-900">
                {isAr ? 'دروس الأكاديمية المرجعية:' : 'Referenced Academy Modules:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {response.referencedModules.map((mod) => (
                  <button
                    key={`${mod.pathId}-${mod.lessonId}`}
                    type="button"
                    onClick={() => onOpenModule(mod.pathId as AcademyPathId, mod.lessonId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{mod.title || mod.lessonId}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
            {response.educationalDisclaimer}
          </p>
        </div>
      )}
    </section>
  );
}
