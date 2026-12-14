import {
  BlockchainOption,
  BudgetCostItem,
  BudgetRangeId,
  DigitalAssetCategory,
  FounderPriority,
  GeographicRegion,
  ProjectStage,
} from '../types/assessment';

export const ASSET_CATEGORY_OPTIONS: {
  id: DigitalAssetCategory;
  label: string;
  description: string;
  regulatedFlag?: boolean;
}[] = [
  {
    id: 'utility',
    label: 'Utility token',
    description: 'Grants access to protocol services, compute, fees, or ecosystem features.',
  },
  {
    id: 'payment',
    label: 'Payment cryptocurrency',
    description: 'Designed primarily as a medium of exchange or settlement currency.',
  },
  {
    id: 'governance',
    label: 'Governance token',
    description: 'Conveys DAO voting weight or protocol parameter governance rights.',
  },
  {
    id: 'defi',
    label: 'DeFi token',
    description: 'Powers decentralized lending, AMMs, derivatives, or yield protocols.',
  },
  {
    id: 'gaming',
    label: 'Gaming token',
    description: 'In-game economy currency, reward asset, or Web3 gaming ecosystem token.',
  },
  {
    id: 'stablecoin',
    label: 'Stablecoin',
    description: 'Fiat-pegged, crypto-collateralized, or algorithmic price-stable digital asset.',
    regulatedFlag: true,
  },
  {
    id: 'security',
    label: 'Security token',
    description: 'Tokenized equity, debt, fund share, or investment contract subject to securities law.',
    regulatedFlag: true,
  },
  {
    id: 'asset-backed',
    label: 'Asset-backed token',
    description: 'Real-world asset (RWA) backed by commodities, treasuries, or physical reserves.',
    regulatedFlag: true,
  },
  {
    id: 'nft',
    label: 'NFT collection',
    description: 'Non-fungible digital collectibles, art, passes, or tokenized media (ERC-721/1155/SPL).',
  },
  {
    id: 'other',
    label: 'Other',
    description: 'Custom or hybrid digital asset structure requiring manual classification.',
  },
];

export const BLOCKCHAIN_OPTIONS: {
  id: BlockchainOption;
  standards: string[];
}[] = [
  { id: 'Ethereum', standards: ['ERC-20', 'ERC-721', 'ERC-1155'] },
  { id: 'Polygon', standards: ['ERC-20', 'ERC-721', 'ERC-1155'] },
  { id: 'BNB Chain', standards: ['BEP-20', 'ERC-721', 'ERC-1155'] },
  { id: 'Solana', standards: ['SPL', 'cNFT (Compressed NFT)'] },
  { id: 'Tron', standards: ['TRC-20'] },
  { id: 'Avalanche', standards: ['ERC-20', 'ERC-721'] },
  { id: 'Arbitrum', standards: ['ERC-20', 'ERC-721', 'ERC-1155'] },
  { id: 'Optimism', standards: ['ERC-20', 'ERC-721', 'ERC-1155'] },
  { id: 'Base', standards: ['ERC-20', 'ERC-721', 'ERC-1155'] },
  { id: 'Other', standards: ['Native L1', 'BRC-20', 'Ordinals / BRC-20', 'Not yet determined'] },
];

export const ALL_STANDARD_OPTIONS: {
  id: string;
  label: string;
  explanation: string;
}[] = [
  { id: 'ERC-20', label: 'ERC-20', explanation: 'Standard fungible token interface on Ethereum & EVM Layer 2s' },
  { id: 'BEP-20', label: 'BEP-20', explanation: 'Fungible token standard on BNB Smart Chain' },
  { id: 'SPL', label: 'SPL', explanation: 'Solana Program Library standard for fungible & NFT assets' },
  { id: 'TRC-20', label: 'TRC-20', explanation: 'Smart contract fungible token standard on Tron' },
  { id: 'ERC-721', label: 'ERC-721', explanation: 'Unique non-fungible token (NFT) standard on EVM chains' },
  { id: 'ERC-1155', label: 'ERC-1155', explanation: 'Multi-token semi-fungible & gaming NFT standard on EVM chains' },
  { id: 'cNFT (Compressed NFT)', label: 'cNFT (Compressed NFT)', explanation: 'State-compressed high-scale NFT format on Solana' },
  { id: 'Native L1', label: 'Native L1', explanation: 'Native blockchain coin or sovereign app-chain asset' },
  { id: 'Ordinals / BRC-20', label: 'Ordinals / BRC-20', explanation: 'Bitcoin inscription and BRC-20 fungible asset standards' },
  { id: 'Not yet determined', label: 'Not yet determined', explanation: 'Architecture still under technical design' },
];

export const PROJECT_STAGE_OPTIONS: {
  id: ProjectStage;
  label: string;
  description: string;
}[] = [
  { id: 'idea', label: 'Idea stage', description: 'Concept and tokenomics under design; no codebase deployed.' },
  { id: 'development', label: 'Under development', description: 'Smart contracts or infrastructure actively being engineered.' },
  { id: 'contract-deployed', label: 'Smart contract deployed', description: 'Audited or testnet/mainnet contracts deployed without public liquidity.' },
  { id: 'token-launched', label: 'Token launched', description: 'Token genesis completed and contract live on-chain.' },
  { id: 'dex-trading', label: 'Already trading on DEX', description: 'Active on-chain liquidity pools with verifiable market activity.' },
  { id: 'cex-listed', label: 'Listed on one or more CEX platforms', description: 'Already listed on at least one centralized order book venue.' },
  { id: 'seeking-additional', label: 'Seeking additional exchange listings', description: 'Established market presence targeting broader venue distribution.' },
];

export const BUDGET_RANGE_OPTIONS: { id: BudgetRangeId; label: string }[] = [
  { id: 'under-5k', label: 'Below $5,000' },
  { id: '5k-10k', label: '$5,000–$10,000' },
  { id: '10k-25k', label: '$10,000–$25,000' },
  { id: '25k-50k', label: '$25,000–$50,000' },
  { id: '50k-100k', label: '$50,000–$100,000' },
  { id: '100k-250k', label: '$100,000–$250,000' },
  { id: '250k-500k', label: '$250,000–$500,000' },
  { id: 'above-500k', label: 'Above $500,000' },
  { id: 'tbd', label: 'Not yet determined' },
];

export const BUDGET_COST_ITEMS: {
  id: BudgetCostItem;
  label: string;
  explanation: string;
}[] = [
  { id: 'listing-fees', label: 'Exchange listing fees', explanation: 'Direct onboarding or integration retainers where applicable.' },
  { id: 'initial-liquidity', label: 'Initial liquidity', explanation: 'Token and quote-asset capital seeded into pools or order books.' },
  { id: 'market-making', label: 'Market-making', explanation: 'Algorithmic liquidity provision to maintain tight spreads and depth.' },
  { id: 'security-audits', label: 'Security audits', explanation: 'Independent smart contract and protocol security assessments.' },
  { id: 'legal-services', label: 'Legal services', explanation: 'Token classification opinions and jurisdictional compliance counsel.' },
  { id: 'marketing', label: 'Marketing', explanation: 'Launch communications, community campaigns, and co-marketing.' },
  { id: 'technical-integration', label: 'Technical integration', explanation: 'Engineering work for custody nodes, RPC, or API setup.' },
];

export const GEOGRAPHIC_REGION_OPTIONS: GeographicRegion[] = [
  'Global',
  'Middle East',
  'Europe',
  'Asia',
  'North America',
  'South America',
  'Africa',
  'Specific countries',
];

export const FOUNDER_PRIORITY_OPTIONS: {
  id: FounderPriority;
  label: string;
  description: string;
}[] = [
  { id: 'lowest-cost', label: 'Lowest possible cost', description: 'Prioritizes capital efficiency and permissionless/low-overhead structures.' },
  { id: 'lowest-total-cost', label: 'Lowest total launch cost', description: 'Weights combined venue fees, audits, legal, and integration affordability.' },
  { id: 'fastest-listing', label: 'Fastest realistic listing', description: 'Emphasizes architectural immediacy and readiness.' },
  { id: 'shortest-time-to-trading', label: 'Shortest realistic time to trading', description: 'Prioritizes critical-path speed from application to live trading.' },
  { id: 'highest-exposure', label: 'Highest market exposure', description: 'Favors broad multi-chain reach and large user ecosystems.' },
  { id: 'strongest-credibility', label: 'Strongest credibility', description: 'Emphasizes established venues, institutional custody, and documentation.' },
  { id: 'highest-liquidity', label: 'Highest liquidity potential', description: 'Prioritizes order books, concentrated AMMs, and market-making rails.' },
  { id: 'regulatory-compatibility', label: 'Regulatory compatibility', description: 'Weights jurisdiction clarity, KYC architecture, and legal alignment.' },
  { id: 'broadest-access', label: 'Broadest market access', description: 'Prioritizes global multi-region reach and fiat/on-chain accessibility.' },
  { id: 'balanced', label: 'Balanced approach', description: 'Applies standard 20/20/20/15/10/10/5 institutional scoring weights.' },
];

export function isRegulatedAssetCategory(cat: DigitalAssetCategory | ''): boolean {
  return cat === 'security' || cat === 'asset-backed' || cat === 'stablecoin';
}

export function getBudgetRangeLabel(id: BudgetRangeId | ''): string {
  return BUDGET_RANGE_OPTIONS.find((b) => b.id === id)?.label ?? 'Not specified';
}

export function getStageLabel(id: ProjectStage | ''): string {
  return PROJECT_STAGE_OPTIONS.find((s) => s.id === id)?.label ?? 'Not specified';
}

export function getAssetCategoryLabel(id: DigitalAssetCategory | ''): string {
  return ASSET_CATEGORY_OPTIONS.find((c) => c.id === id)?.label ?? 'Not specified';
}

export function getPriorityLabel(id: FounderPriority): string {
  return FOUNDER_PRIORITY_OPTIONS.find((p) => p.id === id)?.label ?? id;
}
