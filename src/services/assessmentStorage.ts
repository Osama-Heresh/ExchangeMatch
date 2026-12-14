import { PersistedAssessmentSession, ProjectAssessment } from '../types/assessment';

const STORAGE_KEY = 'exchangematch.phase2.assessment.v1';

export function createEmptyAssessment(): ProjectAssessment {
  return {
    assessmentId: `asmt_${Date.now()}`,
    schemaVersion: '2.1',
    updatedAt: new Date().toISOString(),
    projectName: '',
    websiteUrl: '',
    whitepaperUrl: '',
    description: '',
    tokenTicker: '',
    assetCategory: '',
    customCategoryDetail: '',
    blockchains: [],
    otherBlockchainName: '',
    tokenStandards: [],
    developmentStage: '',
    budgetRange: '',
    budgetIncludes: [],
    expensesAlreadyCovered: [],
    regions: [],
    specificCountries: '',
    selectedPriorities: ['balanced'],
    primaryPriority: 'balanced',
  };
}

export function createSampleAssessment(): ProjectAssessment {
  return {
    assessmentId: `asmt_sample_${Date.now()}`,
    schemaVersion: '2.1',
    updatedAt: new Date().toISOString(),
    projectName: 'Meridian Liquidity Protocol',
    websiteUrl: 'https://meridianprotocol.example',
    whitepaperUrl: 'https://meridianprotocol.example/whitepaper.pdf',
    description:
      'Decentralized cross-margin liquidity protocol enabling capital-efficient spot and yield settlement for institutional and DeFi participants.',
    tokenTicker: 'MRDN',
    assetCategory: 'defi',
    customCategoryDetail: '',
    blockchains: ['Ethereum', 'Arbitrum', 'Base'],
    otherBlockchainName: '',
    tokenStandards: ['ERC-20'],
    developmentStage: 'dex-trading',
    budgetRange: '50k-100k',
    budgetIncludes: ['listing-fees', 'initial-liquidity', 'market-making', 'marketing'],
    expensesAlreadyCovered: ['security-audits', 'legal-services', 'technical-integration'],
    regions: ['Global', 'Europe', 'Asia'],
    specificCountries: '',
    selectedPriorities: ['highest-liquidity', 'strongest-credibility', 'regulatory-compatibility'],
    primaryPriority: 'highest-liquidity',
  };
}

/**
 * Storage adapter structured to allow drop-in replacement with Firebase Firestore
 * in a later phase while using browser localStorage in Phase 2.1.
 */
export const assessmentStorage = {
  loadSession(): PersistedAssessmentSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedAssessmentSession;
      if (!parsed || !parsed.assessment || parsed.assessment.schemaVersion !== '2.1') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  saveSession(session: PersistedAssessmentSession): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedAssessmentSession = {
        ...session,
        assessment: {
          ...session.assessment,
          updatedAt: new Date().toISOString(),
        },
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors gracefully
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
