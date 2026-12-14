import {
  CostCalculationInput,
  PersistedIntelligenceSession,
  TimelineCalculationInput,
} from '../types/intelligence';

const STORAGE_KEY = 'exchangematch.phase22.intelligence.v1';

export function createDefaultCostInput(
  exchangeId = 'coinbase-exchange'
): CostCalculationInput {
  return {
    exchangeId,
    useProjectAssessment: true,
    includeIllustrativePrep: false,
    customBudgetUsd: null,
    launchRequirements: {
      includeLegal: true,
      includeAudits: true,
      includeDocs: true,
      includeIntegration: true,
      includeMarketMaking: true,
      includeLiquidity: true,
      includeMarketing: false,
      includeOperational: false,
    },
    userOverrides: {},
  };
}

export function createDefaultTimelineInput(
  exchangeId = 'coinbase-exchange'
): TimelineCalculationInput {
  return {
    exchangeId,
    displayUnit: 'calendar-days',
    useProjectAssessment: true,
    useIllustrativeEstimates: false,
    stageOverrides: {},
  };
}

export function createDefaultIntelligenceSession(): PersistedIntelligenceSession {
  return {
    schemaVersion: '2.2',
    selectedCostExchangeId: 'coinbase-exchange',
    selectedTimelineExchangeId: 'coinbase-exchange',
    costInput: createDefaultCostInput('coinbase-exchange'),
    timelineInput: createDefaultTimelineInput('coinbase-exchange'),
    intelligenceCompareIds: ['coinbase-exchange', 'uniswap', 'dydx', 'opensea'],
  };
}

export const intelligenceStorage = {
  loadSession(): PersistedIntelligenceSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedIntelligenceSession;
      if (!parsed || parsed.schemaVersion !== '2.2') return null;
      return parsed;
    } catch {
      return null;
    }
  },

  saveSession(session: PersistedIntelligenceSession): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage quota errors
    }
  },

  clearSession(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
