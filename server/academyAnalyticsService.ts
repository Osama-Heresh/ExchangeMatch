import { getFirebaseAdminServices } from './firebaseAdmin.ts';
import type {
  AcademyAnalyticsEventPayload,
  AcademyAnalyticsEventType,
  AcademyAnalyticsSummary,
  AcademyPathId,
} from '../src/types/academy.ts';
import { ACADEMY_PATHWAYS } from '../src/data/academyContent.ts';

interface StoredAnalyticsEvent extends AcademyAnalyticsEventPayload {
  id: string;
  timestamp: string;
}

const VALID_EVENT_TYPES = new Set<AcademyAnalyticsEventType>([
  'academy_visit',
  'pathway_start',
  'lesson_complete',
  'quiz_complete',
  'assistant_query',
  'convert_to_explorer',
  'convert_to_find_exchange',
]);

const VALID_PATH_IDS = new Set<AcademyPathId>(ACADEMY_PATHWAYS.map((p) => p.id));

const MAX_IN_MEMORY_EVENTS = 1000;
const eventsBuffer: StoredAnalyticsEvent[] = [];

export function sanitizeAnalyticsPayload(raw: unknown): AcademyAnalyticsEventPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const eventType = obj.eventType as AcademyAnalyticsEventType;
  if (!VALID_EVENT_TYPES.has(eventType)) return null;

  const language = obj.language === 'ar' ? 'ar' : 'en';
  const rawSession = typeof obj.sessionHash === 'string' ? obj.sessionHash.trim() : '';
  const sessionHash = /^[a-zA-Z0-9_-]{6,64}$/.test(rawSession) ? rawSession : 'anon_session';

  const pathId =
    typeof obj.pathId === 'string' && VALID_PATH_IDS.has(obj.pathId as AcademyPathId)
      ? (obj.pathId as AcademyPathId)
      : undefined;

  const lessonId =
    typeof obj.lessonId === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(obj.lessonId.trim())
      ? obj.lessonId.trim()
      : undefined;

  const journeyId =
    obj.journeyId === 'beginner' || obj.journeyId === 'founder' ? obj.journeyId : undefined;

  const quizScorePercent =
    typeof obj.quizScorePercent === 'number' &&
    Number.isFinite(obj.quizScorePercent) &&
    obj.quizScorePercent >= 0 &&
    obj.quizScorePercent <= 100
      ? Math.round(obj.quizScorePercent)
      : undefined;

  return {
    eventType,
    pathId,
    lessonId,
    journeyId,
    quizScorePercent,
    language,
    sessionHash,
  };
}

export async function recordAcademyAnalyticsEvent(
  payload: AcademyAnalyticsEventPayload
): Promise<{ recorded: boolean; id: string }> {
  const id = `aca_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const entry: StoredAnalyticsEvent = {
    ...payload,
    id,
    timestamp: new Date().toISOString(),
  };

  eventsBuffer.unshift(entry);
  if (eventsBuffer.length > MAX_IN_MEMORY_EVENTS) {
    eventsBuffer.length = MAX_IN_MEMORY_EVENTS;
  }

  // Persist optionally to Firestore without blocking public experience if Admin SDK is inactive
  try {
    const adminServices = getFirebaseAdminServices();
    if (adminServices?.db) {
      await adminServices.db.collection('academyAnalyticsEvents').doc(id).set({
        ...entry,
      });
    }
  } catch {
    // Graceful fallback: keep in-memory analytics intact
  }

  return { recorded: true, id };
}

export async function getAcademyAnalyticsSummary(): Promise<AcademyAnalyticsSummary> {
  let activeEvents: StoredAnalyticsEvent[] = [...eventsBuffer];

  try {
    const adminServices = getFirebaseAdminServices();
    if (adminServices?.db) {
      const snap = await adminServices.db
        .collection('academyAnalyticsEvents')
        .orderBy('timestamp', 'desc')
        .limit(500)
        .get();
      if (!snap.empty) {
        const mergedMap = new Map<string, StoredAnalyticsEvent>();
        for (const ev of activeEvents) mergedMap.set(ev.id, ev);
        snap.docs.forEach((doc) => {
          const d = doc.data() as StoredAnalyticsEvent;
          if (d?.id) mergedMap.set(d.id, d);
        });
        activeEvents = Array.from(mergedMap.values()).sort((a, b) =>
          b.timestamp.localeCompare(a.timestamp)
        );
      }
    }
  } catch {
    // Fallback cleanly to buffered telemetry
  }

  const uniqueSessions = new Set<string>();
  let totalAcademyVisits = 0;
  let totalPathwayStarts = 0;
  let totalLessonCompletions = 0;
  let totalQuizCompletions = 0;
  let quizScoreSum = 0;
  let quizScoreCount = 0;
  let assistantQueriesCount = 0;
  let conversionsToExplorer = 0;
  let conversionsToFindExchange = 0;

  const pathwayCounts = new Map<AcademyPathId, { starts: number; completions: number }>();
  for (const p of ACADEMY_PATHWAYS) {
    pathwayCounts.set(p.id, { starts: 0, completions: 0 });
  }

  for (const ev of activeEvents) {
    uniqueSessions.add(ev.sessionHash);
    switch (ev.eventType) {
      case 'academy_visit':
        totalAcademyVisits += 1;
        break;
      case 'pathway_start':
        totalPathwayStarts += 1;
        if (ev.pathId) {
          const cur = pathwayCounts.get(ev.pathId);
          if (cur) cur.starts += 1;
        }
        break;
      case 'lesson_complete':
        totalLessonCompletions += 1;
        if (ev.pathId) {
          const cur = pathwayCounts.get(ev.pathId);
          if (cur) cur.completions += 1;
        }
        break;
      case 'quiz_complete':
        totalQuizCompletions += 1;
        if (typeof ev.quizScorePercent === 'number') {
          quizScoreSum += ev.quizScorePercent;
          quizScoreCount += 1;
        }
        break;
      case 'assistant_query':
        assistantQueriesCount += 1;
        break;
      case 'convert_to_explorer':
        conversionsToExplorer += 1;
        break;
      case 'convert_to_find_exchange':
        conversionsToFindExchange += 1;
        break;
    }
  }

  const topPathways = Array.from(pathwayCounts.entries())
    .map(([pathId, stats]) => ({
      pathId,
      starts: stats.starts,
      completions: stats.completions,
    }))
    .sort((a, b) => b.starts + b.completions - (a.starts + a.completions));

  return {
    totalAcademyVisits,
    uniqueSessionsCount: uniqueSessions.size,
    totalPathwayStarts,
    totalLessonCompletions,
    totalQuizCompletions,
    averageQuizScorePercent:
      quizScoreCount > 0 ? Math.round(quizScoreSum / quizScoreCount) : 0,
    assistantQueriesCount,
    conversionsToExplorer,
    conversionsToFindExchange,
    topPathways,
    recentEvents: activeEvents.slice(0, 15).map((e) => ({
      eventType: e.eventType,
      pathId: e.pathId,
      lessonId: e.lessonId,
      language: e.language,
      timestamp: e.timestamp,
    })),
  };
}

export function resetInMemoryAcademyAnalyticsForTest(): void {
  eventsBuffer.length = 0;
}
