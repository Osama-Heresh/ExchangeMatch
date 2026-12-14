import type {
  AcademyAnalyticsEventType,
  AcademyJourneyId,
  AcademyPathId,
  AcademyProgressState,
} from '../types/academy';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUIZ_QUESTIONS,
  getLessonsForPathway,
} from '../data/academyContent';
import { saasApiClient } from './apiClient';
import type { Language } from '../engine/i18n/types';

const STORAGE_KEY = 'exchangematch.academy.progress.v1';
const SESSION_KEY = 'exchangematch.academy.session_hash';

export function getOrCreateAcademySessionHash(): string {
  if (typeof window === 'undefined') return 'server_ssr';
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) return existing;
    const generated = `sess_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.localStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'local_visitor';
  }
}

export function createDefaultAcademyProgress(): AcademyProgressState {
  return {
    visitedAtLeastOnce: false,
    selectedJourney: 'beginner',
    completedLessonIds: [],
    startedPathIds: ['money-and-crypto'],
    quizAnswers: {},
    checklistCompletedIds: [],
    earnedBadges: [],
    dismissedWizardBanner: false,
    lastActivePathId: 'money-and-crypto',
    lastActiveLessonId: 'p1-money-currency-crypto',
    updatedAt: new Date().toISOString(),
  };
}

function computeEarnedBadges(state: AcademyProgressState): string[] {
  const badges: string[] = [];
  if (state.completedLessonIds.length >= 2) {
    badges.push('crypto-foundations');
  }
  const beginnerLessonIds = ACADEMY_LESSONS.filter((l) => l.journeyTracks.includes('beginner')).map(
    (l) => l.id
  );
  if (beginnerLessonIds.length > 0 && beginnerLessonIds.every((id) => state.completedLessonIds.includes(id))) {
    badges.push('beginner-journey-complete');
  }
  const founderLessonIds = ACADEMY_LESSONS.filter((l) => l.journeyTracks.includes('founder')).map(
    (l) => l.id
  );
  if (founderLessonIds.length > 0 && founderLessonIds.every((id) => state.completedLessonIds.includes(id))) {
    badges.push('founder-readiness-complete');
  }
  const correctQuizzes = Object.values(state.quizAnswers).filter((q) => q.isCorrect).length;
  if (correctQuizzes >= Math.ceil(ACADEMY_QUIZ_QUESTIONS.length * 0.75)) {
    badges.push('knowledge-assessment-distinction');
  }
  if (state.checklistCompletedIds.length >= 8) {
    badges.push('listing-diligence-prepared');
  }
  return badges;
}

export const academyStorage = {
  loadProgress(): AcademyProgressState {
    if (typeof window === 'undefined') return createDefaultAcademyProgress();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultAcademyProgress();
      const parsed = JSON.parse(raw) as Partial<AcademyProgressState>;
      const merged: AcademyProgressState = {
        ...createDefaultAcademyProgress(),
        ...parsed,
        completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
        startedPathIds: Array.isArray(parsed.startedPathIds)
          ? (parsed.startedPathIds as AcademyPathId[])
          : ['money-and-crypto'],
        quizAnswers: parsed.quizAnswers && typeof parsed.quizAnswers === 'object' ? parsed.quizAnswers : {},
        checklistCompletedIds: Array.isArray(parsed.checklistCompletedIds)
          ? parsed.checklistCompletedIds
          : [],
      };
      merged.earnedBadges = computeEarnedBadges(merged);
      return merged;
    } catch {
      return createDefaultAcademyProgress();
    }
  },

  saveProgress(state: AcademyProgressState): AcademyProgressState {
    const next: AcademyProgressState = {
      ...state,
      earnedBadges: computeEarnedBadges(state),
      updatedAt: new Date().toISOString(),
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    }
    return next;
  },

  getCompletionPercent(state: AcademyProgressState): number {
    if (ACADEMY_LESSONS.length === 0) return 0;
    return Math.round((state.completedLessonIds.length / ACADEMY_LESSONS.length) * 100);
  },

  getPathwayCompletion(state: AcademyProgressState, pathId: AcademyPathId): {
    completed: number;
    total: number;
  } {
    const lessons = getLessonsForPathway(pathId);
    const completed = lessons.filter((l) => state.completedLessonIds.includes(l.id)).length;
    return { completed, total: lessons.length };
  },

  dispatchAnalytics(params: {
    eventType: AcademyAnalyticsEventType;
    pathId?: AcademyPathId;
    lessonId?: string;
    journeyId?: AcademyJourneyId;
    quizScorePercent?: number;
    language: Language;
  }): void {
    if (typeof window === 'undefined') return;
    void saasApiClient
      .trackAcademyEvent({
        ...params,
        sessionHash: getOrCreateAcademySessionHash(),
      })
      .catch(() => {
        // Non-blocking analytics
      });
  },
};
