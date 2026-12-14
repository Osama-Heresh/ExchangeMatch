import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  GitCompare,
  GraduationCap,
  HelpCircle,
  MessageSquareText,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  ACADEMY_GLOSSARY_EXTENDED,
  ACADEMY_GUIDED_JOURNEYS,
  ACADEMY_LESSONS,
  ACADEMY_PATHWAYS,
  getAcademyLessonById,
  getAcademyPathwayById,
  getLessonsForPathway,
} from '../data/academyContent';
import { useI18n } from '../engine/i18n/i18nContext';
import { academyStorage } from '../services/academyStorage';
import type {
  AcademyPathId,
  AcademyProgressState,
} from '../types/academy';
import type { AppView } from '../types/exchange';
import { AcademyAssistantPanel } from './AcademyAssistantPanel';
import { AcademyDiagram } from './AcademyDiagram';
import { AcademyInteractiveTools } from './AcademyInteractiveTools';

export type AcademyTab = 'curriculum' | 'journeys' | 'tools' | 'glossary' | 'assistant';

interface AcademyViewProps {
  initialPathId?: string;
  initialLessonId?: string;
  initialTab?: AcademyTab;
  onNavigate: (view: AppView) => void;
}

export function AcademyView({
  initialPathId,
  initialLessonId,
  initialTab,
  onNavigate,
}: AcademyViewProps) {
  const { language, t, formatNumber, isRTL } = useI18n();
  const isAr = language === 'ar';

  const [progress, setProgress] = useState<AcademyProgressState>(() =>
    academyStorage.loadProgress()
  );
  const [activeTab, setActiveTab] = useState<AcademyTab>(initialTab ?? 'curriculum');

  const resolvedInitialLesson =
    (initialLessonId ? getAcademyLessonById(initialLessonId) : undefined) ??
    (initialPathId ? getLessonsForPathway(initialPathId)[0] : undefined) ??
    getAcademyLessonById(progress.lastActiveLessonId) ??
    ACADEMY_LESSONS[0];

  const [activePathId, setActivePathId] = useState<AcademyPathId>(
    resolvedInitialLesson.pathId
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(resolvedInitialLesson.id);
  const [glossarySearch, setGlossarySearch] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState<string>('ALL');

  // Record visit once on mount
  useEffect(() => {
    setProgress((prev) => {
      if (!prev.visitedAtLeastOnce) {
        academyStorage.dispatchAnalytics({
          eventType: 'academy_visit',
          language,
        });
        return academyStorage.saveProgress({ ...prev, visitedAtLeastOnce: true });
      }
      return prev;
    });
  }, [language]);

  // Sync deep-link props when URL changes
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialLessonId) {
      const lesson = getAcademyLessonById(initialLessonId);
      if (lesson) {
        setActivePathId(lesson.pathId);
        setActiveLessonId(lesson.id);
        setActiveTab('curriculum');
      }
    } else if (initialPathId) {
      const first = getLessonsForPathway(initialPathId)[0];
      if (first) {
        setActivePathId(first.pathId);
        setActiveLessonId(first.id);
        setActiveTab('curriculum');
      }
    }
  }, [initialPathId, initialLessonId, initialTab]);

  const activePathway = useMemo(
    () => getAcademyPathwayById(activePathId) ?? ACADEMY_PATHWAYS[0],
    [activePathId]
  );
  const lessonsInPath = useMemo(
    () => getLessonsForPathway(activePathId),
    [activePathId]
  );
  const activeLesson = useMemo(
    () => getAcademyLessonById(activeLessonId) ?? lessonsInPath[0] ?? ACADEMY_LESSONS[0],
    [activeLessonId, lessonsInPath]
  );

  const overallPercent = academyStorage.getCompletionPercent(progress);
  const nextLessonInCurriculum = useMemo(() => {
    const idx = ACADEMY_LESSONS.findIndex((l) => l.id === activeLesson.id);
    if (idx >= 0 && idx + 1 < ACADEMY_LESSONS.length) {
      return ACADEMY_LESSONS[idx + 1];
    }
    return null;
  }, [activeLesson.id]);

  const selectPathway = (pathId: AcademyPathId) => {
    const first = getLessonsForPathway(pathId)[0];
    setActivePathId(pathId);
    if (first) setActiveLessonId(first.id);
    setActiveTab('curriculum');
    setProgress((prev) => {
      const alreadyStarted = prev.startedPathIds.includes(pathId);
      if (!alreadyStarted) {
        academyStorage.dispatchAnalytics({
          eventType: 'pathway_start',
          pathId,
          language,
        });
      }
      return academyStorage.saveProgress({
        ...prev,
        startedPathIds: alreadyStarted ? prev.startedPathIds : [...prev.startedPathIds, pathId],
        lastActivePathId: pathId,
        lastActiveLessonId: first?.id ?? prev.lastActiveLessonId,
      });
    });
  };

  const openModuleLesson = (pathId: AcademyPathId, lessonId: string) => {
    setActivePathId(pathId);
    setActiveLessonId(lessonId);
    setActiveTab('curriculum');
    setProgress((prev) =>
      academyStorage.saveProgress({
        ...prev,
        startedPathIds: prev.startedPathIds.includes(pathId)
          ? prev.startedPathIds
          : [...prev.startedPathIds, pathId],
        lastActivePathId: pathId,
        lastActiveLessonId: lessonId,
      })
    );
  };

  const toggleLessonComplete = (lessonId: string, pathId: AcademyPathId) => {
    setProgress((prev) => {
      const isAlready = prev.completedLessonIds.includes(lessonId);
      const nextCompleted = isAlready
        ? prev.completedLessonIds.filter((id) => id !== lessonId)
        : [...prev.completedLessonIds, lessonId];
      if (!isAlready) {
        academyStorage.dispatchAnalytics({
          eventType: 'lesson_complete',
          pathId,
          lessonId,
          language,
        });
      }
      return academyStorage.saveProgress({
        ...prev,
        completedLessonIds: nextCompleted,
      });
    });
  };

  const handleToggleChecklistItem = (itemId: string) => {
    setProgress((prev) => {
      const exists = prev.checklistCompletedIds.includes(itemId);
      const next = exists
        ? prev.checklistCompletedIds.filter((id) => id !== itemId)
        : [...prev.checklistCompletedIds, itemId];
      return academyStorage.saveProgress({
        ...prev,
        checklistCompletedIds: next,
      });
    });
  };

  const handleAnswerQuiz = (questionId: string, optionId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      const nextAnswers = {
        ...prev.quizAnswers,
        [questionId]: {
          selectedOptionId: optionId,
          isCorrect,
          answeredAt: new Date().toISOString(),
        },
      };
      const updated = academyStorage.saveProgress({
        ...prev,
        quizAnswers: nextAnswers,
      });
      if (Object.keys(nextAnswers).length === 8) {
        const correct = Object.values(nextAnswers).filter((a) => a.isCorrect).length;
        academyStorage.dispatchAnalytics({
          eventType: 'quiz_complete',
          quizScorePercent: Math.round((correct / 8) * 100),
          language,
        });
      }
      return updated;
    });
  };

  const handleResetQuiz = () => {
    setProgress((prev) =>
      academyStorage.saveProgress({
        ...prev,
        quizAnswers: {},
      })
    );
  };

  const handleConversionCta = (target: 'explorer' | 'find-exchange') => {
    academyStorage.dispatchAnalytics({
      eventType: target === 'explorer' ? 'convert_to_explorer' : 'convert_to_find_exchange',
      language,
    });
    onNavigate(target === 'explorer' ? { page: 'explorer' } : { page: 'find-exchange' });
  };

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return ACADEMY_GLOSSARY_EXTENDED.filter((item) => {
      if (glossaryCategory !== 'ALL' && item.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        item.termEn.toLowerCase().includes(q) ||
        item.termAr.includes(glossarySearch.trim()) ||
        item.definitionEn.toLowerCase().includes(q) ||
        item.definitionAr.includes(glossarySearch.trim()) ||
        (item.abbreviation && item.abbreviation.toLowerCase().includes(q))
      );
    });
  }, [glossarySearch, glossaryCategory]);

  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-20">
      {/* Academy Header Banner */}
      <section className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>{t('academy.brandFull')}</span>
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                {t('academy.tagline')}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {t('academy.heroSubtitle')}
              </p>
            </div>

            {/* Compact Progress Readout */}
            <div className="bg-navy-900 border border-navy-800 rounded-xl p-4 min-w-[230px] space-y-2 tabular-nums">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{t('academy.progressLabel')}</span>
                <span className="font-bold text-emerald-400">{formatNumber(overallPercent)}%</span>
              </div>
              <div className="w-full h-2 bg-navy-950 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">
                {formatNumber(progress.completedLessonIds.length)} / {formatNumber(ACADEMY_LESSONS.length)} ·{' '}
                {formatNumber(progress.earnedBadges.length)} {isAr ? 'شارات' : 'badges'}
              </p>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <nav aria-label="Academy sections" className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-navy-800">
            {(
              [
                ['curriculum', BookOpen, t('academy.tabCurriculum')],
                ['journeys', Compass, t('academy.tabJourneys')],
                ['tools', GitCompare, t('academy.tabTools')],
                ['glossary', HelpCircle, t('academy.tabGlossary')],
                ['assistant', MessageSquareText, t('academy.tabAssistant')],
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeTab === id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-navy-900 text-slate-300 hover:text-white border border-navy-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Global Educational Non-Advisory Notice */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600 flex items-center justify-between gap-3 flex-wrap">
          <span>{t('academy.educationalDisclaimer')}</span>
          <span className="font-mono text-[11px] text-slate-500">
            <bdi>{t('academy.lastReviewedLabel')}: 2026-12-14</bdi>
          </span>
        </div>

        {/* ================= TAB 1: 8 LEARNING PATHS & LESSONS ================= */}
        {activeTab === 'curriculum' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar: 8 Pathways */}
            <aside className="lg:col-span-4 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">
                {t('academy.pathsLabel')}
              </p>
              {ACADEMY_PATHWAYS.map((pathway) => {
                const isSelected = pathway.id === activePathId;
                const stats = academyStorage.getPathwayCompletion(progress, pathway.id);
                return (
                  <button
                    key={pathway.id}
                    type="button"
                    onClick={() => selectPathway(pathway.id)}
                    className={`w-full text-start p-4 rounded-xl border transition-colors space-y-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span
                        className={`font-mono font-bold ${
                          isSelected ? 'text-emerald-400' : 'text-emerald-700'
                        }`}
                      >
                        <bdi>0{pathway.number}</bdi>
                      </span>
                      <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                        <bdi>
                          {stats.completed}/{stats.total} · {pathway.estimatedMinutes}m
                        </bdi>
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold leading-snug">
                      {isAr ? pathway.title.ar : pathway.title.en}
                    </p>
                    <p
                      className={`text-xs line-clamp-2 ${
                        isSelected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {isAr ? pathway.description.ar : pathway.description.en}
                    </p>
                  </button>
                );
              })}
            </aside>

            {/* Active Lesson Content */}
            <main className="lg:col-span-8 space-y-6">
              {/* Pathway Misconception Banner + Lesson Switcher */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-emerald-700">
                    {t('academy.misconceptionTitle')}
                  </p>
                  <p className="text-sm text-navy-900 font-medium leading-relaxed">
                    {isAr
                      ? activePathway.coreMisconceptionAddressed.ar
                      : activePathway.coreMisconceptionAddressed.en}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500 me-1">
                    {t('academy.lessonsLabel')}:
                  </span>
                  {lessonsInPath.map((lesson) => {
                    const isCurrent = lesson.id === activeLesson.id;
                    const isDone = progress.completedLessonIds.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => openModuleLesson(lesson.pathId, lesson.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                          isCurrent
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-navy-900 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isDone && (
                          <CheckCircle2
                            className={`w-3.5 h-3.5 ${isCurrent ? 'text-white' : 'text-emerald-700'}`}
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {lesson.order}. {isAr ? lesson.title.ar : lesson.title.en}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Lesson Reader */}
              <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-500 font-medium">
                      {isAr ? activePathway.shortTitle.ar : activePathway.shortTitle.en} ·{' '}
                      {t('academy.minutesRead', { count: activeLesson.estimatedMinutes })} ·{' '}
                      {activeLesson.difficulty.toUpperCase()}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-navy-900">
                      {isAr ? activeLesson.title.ar : activeLesson.title.en}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {isAr ? activeLesson.subtitle.ar : activeLesson.subtitle.en}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleLessonComplete(activeLesson.id, activeLesson.pathId)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      progress.completedLessonIds.includes(activeLesson.id)
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-navy-900 border-navy-900 text-white hover:bg-navy-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {progress.completedLessonIds.includes(activeLesson.id)
                        ? t('academy.completedBadge')
                        : t('academy.markComplete')}
                    </span>
                  </button>
                </div>

                {/* Summary */}
                <p className="text-sm text-navy-900 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">
                  {isAr ? activeLesson.summary.ar : activeLesson.summary.en}
                </p>

                {/* Interactive Visual Diagram */}
                {activeLesson.visualDiagramType && (
                  <AcademyDiagram type={activeLesson.visualDiagramType} />
                )}

                {/* Lesson Sections */}
                <div className="space-y-6">
                  {activeLesson.sections.map((section, idx) => (
                    <section key={idx} className="space-y-2.5">
                      <h3 className="font-display text-lg font-bold text-navy-900">
                        {isAr ? section.heading.ar : section.heading.en}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {isAr ? section.body.ar : section.body.en}
                      </p>
                      {section.keyDistinction && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs text-emerald-950 font-medium">
                          {isAr ? section.keyDistinction.ar : section.keyDistinction.en}
                        </div>
                      )}
                    </section>
                  ))}
                </div>

                {/* Illustrative Practical Example */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
                  <p className="text-xs font-bold text-navy-900">
                    {isAr ? activeLesson.practicalExample.title.ar : activeLesson.practicalExample.title.en}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {isAr
                      ? activeLesson.practicalExample.description.ar
                      : activeLesson.practicalExample.description.en}
                  </p>
                  <p className="text-[11px] text-slate-500 pt-1">
                    {t('academy.illustrativeNotice')}
                  </p>
                </div>

                {/* Key Takeaways */}
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-navy-900 uppercase tracking-wide">
                    {t('academy.keyTakeawaysTitle')}
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {activeLesson.keyTakeaways.map((kt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{isAr ? kt.ar : kt.en}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Editorial Governance & Sources */}
                <div className="border-t border-slate-200 pt-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500">
                    <span>
                      <strong className="text-navy-900">{t('academy.editorialOwnerLabel')}:</strong>{' '}
                      {activeLesson.editorialOwner}
                    </span>
                    <span className="font-mono">
                      <bdi>
                        {t('academy.lastReviewedLabel')}: {activeLesson.lastReviewedAt}
                      </bdi>
                    </span>
                  </div>

                  <div>
                    <p className="font-semibold text-navy-900 mb-1.5 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>{t('academy.sourcesTitle')}</span>
                    </p>
                    <ul className="space-y-1">
                      {activeLesson.sources.map((src) => (
                        <li key={src.id}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-800 hover:underline"
                          >
                            <span>
                              {src.organization} — {src.title}
                            </span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Next Lesson / Contextual Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => handleConversionCta(activePathId === 'token-launches-and-listings' || activePathId === 'listing-costs-and-timelines' ? 'find-exchange' : 'explorer')}
                    className="px-4 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                  >
                    {activePathId === 'token-launches-and-listings' || activePathId === 'listing-costs-and-timelines'
                      ? isAr ? 'الانتقال إلى أداة اختيار المنصة المناسبة' : 'Open Find My Exchange'
                      : isAr ? 'استكشاف المنصات الفعلية' : 'Open Exchange Explorer'}
                  </button>

                  {nextLessonInCurriculum && (
                    <button
                      type="button"
                      onClick={() =>
                        openModuleLesson(nextLessonInCurriculum.pathId, nextLessonInCurriculum.id)
                      }
                      className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{t('academy.nextLessonBtn')}</span>
                      <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            </main>
          </div>
        )}

        {/* ================= TAB 2: TWO GUIDED LEARNING JOURNEYS ================= */}
        {activeTab === 'journeys' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {ACADEMY_GUIDED_JOURNEYS.map((journey) => (
              <section
                key={journey.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-4 space-y-1.5">
                    <p className="text-xs font-semibold text-emerald-700">
                      {isAr ? journey.targetAudience.ar : journey.targetAudience.en}
                    </p>
                    <h2 className="font-display text-xl font-bold text-navy-900">
                      {isAr ? journey.title.ar : journey.title.en}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isAr ? journey.subtitle.ar : journey.subtitle.en}
                    </p>
                  </div>

                  <ol className="space-y-2">
                    {journey.steps.map((step) => {
                      const done = progress.completedLessonIds.includes(step.lessonId);
                      return (
                        <li
                          key={`${journey.id}-${step.stepNumber}`}
                          className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`font-mono font-bold tabular-nums ${
                                done ? 'text-emerald-700' : 'text-navy-900'
                              }`}
                            >
                              {step.stepNumber}.
                            </span>
                            <span className="text-navy-900 font-medium">
                              {isAr ? step.goal.ar : step.goal.en}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openModuleLesson(step.pathId, step.lessonId)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-navy-900 bg-white hover:bg-slate-100 border border-slate-300 rounded whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t('academy.startStepBtn')}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <p className="text-xs text-slate-600">
                    {isAr ? journey.outcomeSummary.ar : journey.outcomeSummary.en}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleConversionCta(journey.ctaTarget)}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isAr ? journey.ctaLabel.ar : journey.ctaLabel.en}</span>
                    <ForwardArrow className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* ================= TAB 3: INTERACTIVE TOOLS ================= */}
        {activeTab === 'tools' && (
          <AcademyInteractiveTools
            progress={progress}
            onToggleChecklistItem={handleToggleChecklistItem}
            onAnswerQuiz={handleAnswerQuiz}
            onResetQuiz={handleResetQuiz}
          />
        )}

        {/* ================= TAB 4: SEARCHABLE BILINGUAL GLOSSARY ================= */}
        {activeTab === 'glossary' && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  {t('academy.tabGlossary')}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isAr
                    ? 'معجم تفاعلي ثنائي اللغة للمصطلحات التشفيرية والمنصات مع أمثلة عملية ومصطلحات مرتبطة.'
                    : 'Searchable English & Modern Standard Arabic terminology reference with real-world examples and related concepts.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search
                    className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                      isRTL ? 'right-3' : 'left-3'
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={glossarySearch}
                    onChange={(e) => setGlossarySearch(e.target.value)}
                    placeholder={t('academy.searchGlossaryPlaceholder')}
                    className={`w-64 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600 ${
                      isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'
                    }`}
                  />
                </div>
                <select
                  value={glossaryCategory}
                  onChange={(e) => setGlossaryCategory(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-navy-900"
                >
                  <option value="ALL">{t('academy.allCategories')}</option>
                  <option value="foundations">{isAr ? 'الأساسيات' : 'Foundations'}</option>
                  <option value="wallets-chain">{isAr ? 'المحافظ والشبكات' : 'Wallets & Chains'}</option>
                  <option value="exchanges-trading">{isAr ? 'المنصات والتداول' : 'Exchanges & Trading'}</option>
                  <option value="listing-readiness">{isAr ? 'الإدراج والجاهزية' : 'Listing Readiness'}</option>
                  <option value="risk-security">{isAr ? 'المخاطر والأمان' : 'Risks & Security'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGlossary.map((item) => (
                <article
                  key={item.key}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-navy-900">
                      {isAr ? item.termAr : item.termEn}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500">
                      {isAr ? item.termEn : item.termAr}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {isAr ? item.definitionAr : item.definitionEn}
                  </p>
                  <p className="text-[11px] text-emerald-900 bg-white border border-slate-200 rounded px-2.5 py-1.5">
                    <strong>{isAr ? 'مثال عملي: ' : 'Example: '}</strong>
                    {isAr ? item.exampleAr : item.exampleEn}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ================= TAB 5: AI EDUCATIONAL TUTOR ================= */}
        {activeTab === 'assistant' && (
          <AcademyAssistantPanel
            activePathId={activePathId}
            activeLessonId={activeLesson.id}
            onOpenModule={openModuleLesson}
          />
        )}
      </div>
    </div>
  );
}
