import { getFreshIdToken } from '../../lib/firebaseClient';
import type {
  AiAssistantAnswer,
  AiConflictAnalysisResult,
  AiCostTimelineExplanation,
  AiDocumentAnalysisResult,
  AiMatchExplanation,
  AiPreparationPlan,
  AiStrategyReport,
  AiUsageSnapshot,
  GroundingContextBundle,
  StrategyApproach,
} from '../../types/ai.ts';
import type { AcademyAssistantResponse } from '../../types/academy.ts';

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'AI_REQUEST_FAILED') {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
    this.code = code;
  }
}

// Lightweight client-side response memoization to prevent redundant network requests within session
const clientCache = new Map<string, unknown>();

async function postAiJson<T>(
  endpoint: string,
  payload: unknown,
  cacheKey?: string
): Promise<T> {
  let activeLanguage = 'en';
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem('exchangematch.language') || document.documentElement.lang;
      if (stored === 'ar' || stored === 'en') {
        activeLanguage = stored;
      }
    } catch {
      // Ignore storage error
    }
  }

  const effectiveCacheKey = cacheKey ? `${cacheKey}:${activeLanguage}` : undefined;
  if (effectiveCacheKey && clientCache.has(effectiveCacheKey)) {
    return clientCache.get(effectiveCacheKey) as T;
  }

  const token = await getFreshIdToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let bodyPayload: unknown = payload;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = { ...(payload as Record<string, unknown>) };
    if (!obj.language) {
      obj.language = activeLanguage;
    }
    if (token && !obj.orgId && typeof window !== 'undefined') {
      try {
        const storedOrgId = window.localStorage.getItem('exchangematch.phase30.active_org_id');
        if (storedOrgId && /^[a-zA-Z0-9_-]{3,128}$/.test(storedOrgId)) {
          obj.orgId = storedOrgId;
        }
      } catch {
        // Ignore storage read error
      }
    }
    bodyPayload = obj;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
    });
  } catch {
    throw new AiServiceError(
      'Unable to reach ExchangeMatch AI server endpoint. Verify the development server is running.',
      503,
      'NETWORK_ERROR'
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new AiServiceError(
      `Server returned an unreadable response (${response.status}).`,
      response.status,
      'INVALID_SERVER_RESPONSE'
    );
  }

  if (!response.ok) {
    const errObj = json as { error?: string; code?: string };
    throw new AiServiceError(
      errObj?.error || `AI request failed with status ${response.status}.`,
      response.status,
      errObj?.code || 'AI_ERROR'
    );
  }

  if (effectiveCacheKey) {
    clientCache.set(effectiveCacheKey, json);
  }
  return json as T;
}

export const aiClient = {
  async getUsageSnapshot(): Promise<AiUsageSnapshot> {
    const res = await fetch('/api/ai/usage');
    if (!res.ok) {
      throw new AiServiceError('Unable to load AI usage metrics.', res.status);
    }
    return (await res.json()) as AiUsageSnapshot;
  },

  async askAssistant(params: {
    question: string;
    contextBundle: GroundingContextBundle;
    selectedExchangeName?: string;
    hasProjectAssessment: boolean;
    orgId?: string;
    projectId?: string;
  }): Promise<AiAssistantAnswer> {
    return postAiJson<AiAssistantAnswer>('/api/ai/assistant', params);
  },

  async explainMatch(params: {
    exchangeId: string;
    exchangeName: string;
    deterministicScore: number;
    deterministicBucket: string;
    contextBundle: GroundingContextBundle;
    orgId?: string;
    projectId?: string;
  }): Promise<AiMatchExplanation> {
    const cacheKey = `match:${params.exchangeId}:${params.deterministicScore}:${params.contextBundle.contextJson.length}`;
    return postAiJson<AiMatchExplanation>('/api/ai/explain-match', params, cacheKey);
  },

  async generatePreparationPlan(params: {
    exchangeId: string;
    exchangeName: string;
    projectName: string;
    contextBundle: GroundingContextBundle;
    orgId?: string;
    projectId?: string;
  }): Promise<AiPreparationPlan> {
    return postAiJson<AiPreparationPlan>('/api/ai/preparation-plan', params);
  },

  async analyzeDocument(params: {
    exchangeId: string;
    exchangeName: string;
    documentName: string;
    textContent?: string;
    fileBase64?: string;
    fileMimeType?: string;
    contextBundle: GroundingContextBundle;
  }): Promise<AiDocumentAnalysisResult> {
    return postAiJson<AiDocumentAnalysisResult>('/api/ai/analyze-document', params);
  },

  async detectConflicts(params: {
    exchangeId: string;
    exchangeName: string;
    newEvidenceText: string;
    sourceTitle: string;
    contextBundle: GroundingContextBundle;
  }): Promise<AiConflictAnalysisResult> {
    return postAiJson<AiConflictAnalysisResult>('/api/ai/detect-conflicts', params);
  },

  async explainCostOrTimeline(params: {
    focus: 'cost' | 'timeline';
    exchangeId: string;
    exchangeName: string;
    question: string;
    contextBundle: GroundingContextBundle;
    orgId?: string;
    projectId?: string;
  }): Promise<AiCostTimelineExplanation> {
    return postAiJson<AiCostTimelineExplanation>(
      '/api/ai/explain-cost-timeline',
      params
    );
  },

  async generateStrategyReport(params: {
    projectName: string;
    strategyApproach: StrategyApproach;
    selectedExchangeIds: string[];
    contextBundle: GroundingContextBundle;
    orgId?: string;
    projectId?: string;
  }): Promise<AiStrategyReport> {
    return postAiJson<AiStrategyReport>('/api/ai/strategy-report', params);
  },

  async askAcademyAssistant(params: {
    question: string;
    difficulty: 'beginner' | 'experienced';
    language?: 'en' | 'ar';
    currentPathId?: string;
    currentLessonId?: string;
  }): Promise<AcademyAssistantResponse> {
    return postAiJson<AcademyAssistantResponse>('/api/academy/assistant', params);
  },

  clearClientCache(): void {
    clientCache.clear();
  },
};
