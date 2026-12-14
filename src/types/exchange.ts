export type VenueCategory = 'CEX' | 'DEX' | 'NFT';

export type DisclosureValue = 'Not verified' | 'Not publicly disclosed';

export type CustodyModel =
  | 'Custodial Order Book'
  | 'Non-Custodial AMM'
  | 'Non-Custodial Order Book'
  | 'Non-Custodial Aggregator'
  | 'Non-Custodial Marketplace Protocol';

export type FiatSupportStatus = 'Supported' | 'Not supported' | 'Not verified';

export type ApiAccessType =
  | 'REST & WebSocket'
  | 'FIX Protocol'
  | 'Smart Contract / Subgraph'
  | 'GraphQL & REST'
  | 'SDK & RPC API';

export interface ExchangeRecord {
  id: string;
  name: string;
  shortCode: string;
  category: VenueCategory;
  foundedYear: number | 'Not publicly disclosed';
  hqLocation: string;
  officialDomain: string;
  custodyModel: CustodyModel;
  settlementLayer: string;
  supportedChains: string[];
  tokenStandards: string[];
  orderMechanisms: string[];
  fiatSupport: FiatSupportStatus;
  kycModel: string;
  apiAccess: ApiAccessType[];
  primaryFocus: string;
  summary: string;
  technicalHighlights: string[];
  // Strictly non-fabricated commercial & regulatory disclosure fields
  listingFee: DisclosureValue;
  acceptanceStatus: DisclosureValue;
  processingTime: DisclosureValue;
  regulatoryStatus: DisclosureValue;
  disclosureNote: string;
}

export type SortOption = 'name-asc' | 'name-desc' | 'founded-asc' | 'chains-desc';

export interface ExplorerFilters {
  search: string;
  category: 'ALL' | VenueCategory;
  chains: string[];
  custodyModels: CustodyModel[];
  tokenStandards: string[];
  fiatSupport: 'ALL' | FiatSupportStatus;
  apiAccess: ApiAccessType[];
  sortBy: SortOption;
}

export type AppView =
  | { page: 'home' }
  | { page: 'explorer'; initialCategory?: 'ALL' | VenueCategory; initialSearch?: string }
  | { page: 'find-exchange' }
  | { page: 'cost-calculator'; exchangeId?: string }
  | { page: 'timeline-intelligence'; exchangeId?: string }
  | { page: 'assistant'; exchangeId?: string }
  | { page: 'preparation-advisor'; exchangeId?: string }
  | { page: 'profile'; exchangeId: string }
  | { page: 'compare' }
  | { page: 'methodology' }
  | { page: 'admin' }
  | { page: 'platform-dashboard' }
  | { page: 'platform-customers' }
  | { page: 'workspace'; projectId?: string }
  | { page: 'organization'; inviteToken?: string }
  | { page: 'billing' }
  | { page: 'pricing' }
  | { page: 'checkout'; planId?: string; interval?: 'monthly' | 'annual'; sessionId?: string }
  | { page: 'account' }
  | { page: 'auth'; mode?: 'login' | 'register' | 'reset'; inviteToken?: string }
  | {
      page: 'academy';
      pathId?: string;
      lessonId?: string;
      tab?: 'curriculum' | 'journeys' | 'tools' | 'glossary' | 'assistant';
    }
  | { page: 'terms' }
  | { page: 'privacy' };

export interface ComparisonPreset {
  id: string;
  label: string;
  description: string;
  exchangeIds: string[];
}
