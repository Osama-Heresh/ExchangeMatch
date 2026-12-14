import type {
  AcademyContextualConcept,
  AcademyContextualConceptId,
  AcademyGlossaryExtendedItem,
  AcademyGuidedJourney,
  AcademyLesson,
  AcademyPathway,
  AcademyQuizQuestion,
  AcademySourceReference,
  CexDexComparisonRow,
  ListingReadinessCheckItem,
  TokenLaunchStage,
} from '../types/academy';

export const ACADEMY_SOURCES: Record<string, AcademySourceReference> = {
  bitcoinWhitepaper: {
    id: 'src-bitcoin-org',
    title: 'Bitcoin: A Peer-to-Peer Electronic Cash System & Developer Docs',
    organization: 'Bitcoin.org',
    url: 'https://bitcoin.org/en/how-it-works',
    category: 'protocol-spec',
  },
  ethereumDocs: {
    id: 'src-ethereum-org',
    title: 'Ethereum Developer Documentation: Accounts, Gas, ERC-20 & Smart Contracts',
    organization: 'Ethereum Foundation',
    url: 'https://ethereum.org/en/developers/docs/',
    category: 'official-docs',
  },
  uniswapDocs: {
    id: 'src-uniswap-docs',
    title: 'Uniswap Protocol Documentation: Automated Market Makers & Liquidity Pools',
    organization: 'Uniswap Labs',
    url: 'https://docs.uniswap.org/concepts/overview',
    category: 'official-docs',
  },
  coinbaseExchangeDocs: {
    id: 'src-coinbase-docs',
    title: 'Exchange Listing Process & Order Book Architecture Overview',
    organization: 'Coinbase Asset Hub / Institutional Docs',
    url: 'https://www.coinbase.com/assethub',
    category: 'official-docs',
  },
  fatfVirtualAssets: {
    id: 'src-fatf-va',
    title: 'Updated Guidance for a Risk-Based Approach to Virtual Assets and VASPs',
    organization: 'Financial Action Task Force (FATF)',
    url: 'https://www.fatf-gafi.org/en/publications/Fatfrecommendations/Guidance-rba-virtual-assets-2021.html',
    category: 'regulatory-guidance',
  },
  esmaMica: {
    id: 'src-esma-mica',
    title: 'Markets in Crypto-Assets Regulation (MiCA) Technical Standards',
    organization: 'European Securities and Markets Authority (ESMA)',
    url: 'https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica',
    category: 'regulatory-guidance',
  },
  openzeppelinStandards: {
    id: 'src-openzeppelin',
    title: 'Smart Contract Security & Token Standards Reference',
    organization: 'OpenZeppelin',
    url: 'https://docs.openzeppelin.com/contracts/',
    category: 'security-standard',
  },
  nistBlockchain: {
    id: 'src-nist-blockchain',
    title: 'NISTIR 8202: Blockchain Technology Overview',
    organization: 'National Institute of Standards and Technology (NIST)',
    url: 'https://csrc.nist.gov/publications/detail/nistir/8202/final',
    category: 'security-standard',
  },
};

export const ACADEMY_PATHWAYS: AcademyPathway[] = [
  {
    id: 'money-and-crypto',
    number: 1,
    title: {
      en: 'Understanding Money & Cryptocurrency',
      ar: 'فهم المال والعملات التقليدية والمشفرة',
    },
    shortTitle: {
      en: 'Money & Crypto Basics',
      ar: 'المال والعملات المشفرة',
    },
    description: {
      en: 'Learn the foundations of money, sovereign currency, digital banking balances, blockchain, Bitcoin, native coins, contract tokens, stablecoins, utility/governance tokens, and NFTs.',
      ar: 'تعرّف على أسس المال، والعملات السيادية، والنقود الرقمية، والبلوكتشين، وبيتكوين، والعملات الأصلية مقابل الرموز، والعملات المستقرة، ورموز المنفعة والحوكمة وNFT.',
    },
    audience: { en: 'Beginners & Founders', ar: 'المبتدئون والمؤسسون' },
    difficulty: 'beginner',
    estimatedMinutes: 18,
    coreMisconceptionAddressed: {
      en: 'Clarifies that cryptocurrencies are not government-backed legal tender everywhere, and that creating a token on a blockchain is fundamentally different from launching an independent blockchain coin.',
      ar: 'يوضح أن العملات المشفرة ليست نقداً إلزامياً مضموناً من الحكومات في كل مكان، وأن إنشاء رمز على شبكة قائمة يختلف جذرياً عن إطلاق عملة لشبكة مستقلة.',
    },
    topicTags: [
      { en: 'Money & Currency', ar: 'المال والعملة' },
      { en: 'Bitcoin & Blockchain', ar: 'بيتكوين والبلوكتشين' },
      { en: 'Coin vs Token', ar: 'العملة مقابل الرمز' },
      { en: 'Stablecoins & NFTs', ar: 'العملات المستقرة وNFT' },
    ],
  },
  {
    id: 'blockchain-and-wallets',
    number: 2,
    title: {
      en: 'Understanding Blockchain & Wallets',
      ar: 'فهم شبكات البلوكتشين والمحافظ الرقمية',
    },
    shortTitle: {
      en: 'Blockchains & Wallets',
      ar: 'الشبكات والمحافظ',
    },
    description: {
      en: 'Understand blockchain networks, transaction finality, public addresses, private keys, seed phrases, custodial vs. non-custodial wallets, gas fees, smart contracts, and network transfer pitfalls.',
      ar: 'افهم شبكات البلوكتشين، وتأكيد المعاملات، والعنوان العام، والمفتاح الخاص، وعبارة الاسترداد، والمحافظ الوصائية وغير الوصائية، ورسوم الغاز، وأخطاء الشبكات.',
    },
    audience: { en: 'All Visitors', ar: 'جميع الزوار' },
    difficulty: 'beginner',
    estimatedMinutes: 16,
    coreMisconceptionAddressed: {
      en: 'Clarifies that a wallet does not store coins like a physical purse inside your phone — assets live on the blockchain ledger, while your wallet secures the cryptographic keys to authorize transfers.',
      ar: 'يوضح أن المحفظة لا تخزّن العملات داخل هاتفك حرفياً؛ فالأصول مسجّلة على البلوكتشين بينما تحفظ المحفظة المفاتيح التشفيرية لتفويض التحويل.',
    },
    topicTags: [
      { en: 'Keys & Seed Phrases', ar: 'المفاتيح وعبارة الاسترداد' },
      { en: 'Custody Models', ar: 'نماذج الوصاية' },
      { en: 'Gas Fees & Contracts', ar: 'الغاز والعقود الذكية' },
    ],
  },
  {
    id: 'crypto-exchanges',
    number: 3,
    title: {
      en: 'Understanding Cryptocurrency Exchanges',
      ar: 'فهم منصات تداول العملات المشفرة',
    },
    shortTitle: {
      en: 'Crypto Exchanges',
      ar: 'منصات التداول',
    },
    description: {
      en: 'Discover how exchanges connect buyers and sellers via trading pairs, order books, market/limit orders, bid-ask spreads, liquidity, depth, trading fees, custody, and regulation.',
      ar: 'اكتشف كيف تربط المنصات المشترين والبائعين عبر أزواج التداول، ودفاتر الأوامر، وأوامر السوق والحد، وفارق السعر، والسيولة، والعمق، ورسوم التداول، والتنظيم.',
    },
    audience: { en: 'Beginners & Analysts', ar: 'المبتدئون والمحللون' },
    difficulty: 'beginner',
    estimatedMinutes: 18,
    coreMisconceptionAddressed: {
      en: 'An exchange is a marketplace venue, not a cryptocurrency itself. Reported 24h volume does not automatically equal healthy order-book depth or low slippage.',
      ar: 'منصة التداول هي سوق لتبادل الأصول وليست عملة بحد ذاتها. كما أن حجم التداول المعلن لا يعني تلقائياً وجود عمق حقيقي أو انزلاق سعري منخفض.',
    },
    topicTags: [
      { en: 'Order Books & Pairs', ar: 'دفاتر الأوامر والأزواج' },
      { en: 'Liquidity & Spreads', ar: 'السيولة وفروق الأسعار' },
      { en: 'Custody & Regulation', ar: 'الوصاية والتنظيم' },
    ],
  },
  {
    id: 'cex-vs-dex',
    number: 4,
    title: {
      en: 'Centralized vs. Decentralized Exchanges',
      ar: 'المنصات المركزية (CEX) مقابل اللامركزية (DEX)',
    },
    shortTitle: {
      en: 'CEX vs. DEX',
      ar: 'المركزية مقابل اللامركزية',
    },
    description: {
      en: 'Compare CEX and DEX architectures objectively across custody, KYC access, matching engines vs. AMM pools, listing workflows, costs, security models, and operational trade-offs.',
      ar: 'قارن بموضوعية بين المنصات المركزية واللامركزية من حيث الوصاية، والتحقق من الهوية، ومحركات المطابقة مقابل مجمّعات السيولة، والإدراج، والتكاليف، والأمان.',
    },
    audience: { en: 'Beginners & Founders', ar: 'المبتدئون والمؤسسون' },
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    coreMisconceptionAddressed: {
      en: 'Neither CEX nor DEX is universally superior. Deploying a permissionless DEX pool takes minutes technically, yet does not magically create user demand, liquidity depth, or security.',
      ar: 'لا توجد أفضلية مطلقة لنوع على آخر. إنشاء مجمّع سيولة في DEX لا يتطلب إذناً، لكنه لا يخلق تلقائياً طلباً أو سيولة عميقة أو أماناً.',
    },
    topicTags: [
      { en: 'Custody & KYC', ar: 'الوصاية وKYC' },
      { en: 'CLOB vs AMM', ar: 'دفتر الأوامر مقابل AMM' },
      { en: 'Permissionless Pools', ar: 'مجمّعات بدون إذن' },
    ],
  },
  {
    id: 'exchanges-vs-other-platforms',
    number: 5,
    title: {
      en: 'Exchanges vs. Other Crypto Platforms',
      ar: 'الفرق بين منصات التداول والمنصات الرقمية الأخرى',
    },
    shortTitle: {
      en: 'Platform Boundaries',
      ar: 'تمييز أنواع المنصات',
    },
    description: {
      en: 'Distinguish cryptocurrency exchanges from CoinMarketCap, CoinGecko, wallets, brokers/on-ramps, DEX aggregators, and NFT marketplaces — and understand what each listing means.',
      ar: 'ميّز بين منصات التداول ومجمّعات البيانات مثل CoinMarketCap وCoinGecko والمحافظ والوسطاء ومجمّعات DEX وأسواق NFT وما يعنيه الإدراج في كل منها.',
    },
    audience: { en: 'All Users & Teams', ar: 'جميع المستخدمين والفرق' },
    difficulty: 'beginner',
    estimatedMinutes: 12,
    coreMisconceptionAddressed: {
      en: 'Being tracked on CoinMarketCap or CoinGecko means a price-tracking data page exists — it does NOT mean users can buy or sell directly on CoinMarketCap or that any CEX accepted the token.',
      ar: 'ظهور رمزك في CoinMarketCap أو CoinGecko يعني وجود صفحة تتبع بيانات فقط — ولا يعني إمكانية التداول عليها أو قبوله في منصات التداول المركزية.',
    },
    topicTags: [
      { en: 'Data Aggregators', ar: 'مجمّعات البيانات' },
      { en: 'Brokers & Wallets', ar: 'الوسطاء والمحافظ' },
      { en: 'Aggregators & NFTs', ar: 'مجمّعات السيولة وNFT' },
    ],
  },
  {
    id: 'token-launches-and-listings',
    number: 6,
    title: {
      en: 'Understanding Token Launches & Exchange Listings',
      ar: 'فهم إطلاق الرموز ومراحل الإدراج في المنصات',
    },
    shortTitle: {
      en: 'Launch & Listing Lifecycle',
      ar: 'رحلة الإطلاق والإدراج',
    },
    description: {
      en: 'Trace the 10+ distinct milestones from defining a project and deploying a verified smart contract through legal readiness, exchange applications, acceptance, trading activation, and post-launch monitoring.',
      ar: 'تتبّع المراحل المنفصلة بدءاً من تصميم المشروع ونشر العقد الذكي الموثق مروراً بالجاهزية القانونية والتقديم للمنصات والقبول وتفعيل التداول وحتى المراقبة بعد الإطلاق.',
    },
    audience: { en: 'Crypto Project Founders', ar: 'مؤسسو مشاريع العملات المشفرة' },
    difficulty: 'founder',
    estimatedMinutes: 22,
    coreMisconceptionAddressed: {
      en: 'Creating a token smart contract does NOT list it on exchanges, and receiving technical listing confirmation does NOT guarantee sustainable market liquidity or organic volume.',
      ar: 'إنشاء عقد ذكي لرمز جديد لا يعني إدراجه في أي منصة، كما أن تفعيل زوج التداول لا يضمن تلقائياً وجود سيولة مستدامة أو حجم تداول حقيقي.',
    },
    topicTags: [
      { en: 'Contract Deployment', ar: 'نشر العقد الذكي' },
      { en: 'Compliance & DD', ar: 'الامتثال والعناية الواجبة' },
      { en: 'Listing != Liquidity', ar: 'الإدراج ≠ السيولة' },
    ],
  },
  {
    id: 'listing-costs-and-timelines',
    number: 7,
    title: {
      en: 'What Does It Cost & How Long Does It Take?',
      ar: 'ما تكلفة الإدراج وما المدد الزمنية المتوقعة؟',
    },
    shortTitle: {
      en: 'Costs & Timelines',
      ar: 'التكاليف والمدد الزمنية',
    },
    description: {
      en: 'Separate direct expenses from recoverable liquidity capital, understand why major exchanges rarely publish fixed fees, and interpret realistic readiness timelines without relying on myths.',
      ar: 'افصل بين المصروفات المباشرة ورأس مال السيولة القابل للاسترداد، وافهم أسباب سرية رسوم الإدراج في المنصات الكبرى، وتعرّف على العوامل المؤثرة في الجداول الزمنية.',
    },
    audience: { en: 'Founders & CFOs', ar: 'المؤسسون والمديرون الماليون' },
    difficulty: 'founder',
    estimatedMinutes: 16,
    coreMisconceptionAddressed: {
      en: 'There is no universal price tag or fixed number of weeks for CEX listings. Undisclosed fee schedules are marked honestly in ExchangeMatch™ instead of inventing false quotes.',
      ar: 'لا يوجد سعر موحد أو مدة زمنية مضمونة للإدراج في المنصات المركزية. توثق ExchangeMatch™ الحقول غير المعلنة بشفافية بدلاً من اختلاق أرقام وهمية.',
    },
    topicTags: [
      { en: 'Direct vs Capital Costs', ar: 'التكاليف المباشرة مقابل السيولة' },
      { en: 'Undisclosed Schedules', ar: 'الرسوم غير المعلنة' },
      { en: 'Review Bottlenecks', ar: 'عوامل التأخير الزمنية' },
    ],
  },
  {
    id: 'risks-and-due-diligence',
    number: 8,
    title: {
      en: 'Risks, Responsibilities & Due Diligence',
      ar: 'المخاطر والمسؤوليات والعناية الواجبة',
    },
    shortTitle: {
      en: 'Risks & Due Diligence',
      ar: 'المخاطر والعناية الواجبة',
    },
    description: {
      en: 'Protect yourself and your project against market volatility, thin liquidity, smart contract flaws, exchange insolvency, fake listing agents, phishing, wash trading, and concentration risks.',
      ar: 'احمِ نفسك ومشروعك من تقلبات السوق وضعف السيولة وثغرات العقود الذكية وإفلاس المنصات ومحتالي الإدراج والتصيد الاحتيالي والتداول الوهمي وتركّز الملكية.',
    },
    audience: { en: 'All Users & Founders', ar: 'جميع المستخدمين والمؤسسين' },
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    coreMisconceptionAddressed: {
      en: 'Third-party "listing brokers" promising guaranteed Tier-1 exchange approval for upfront fees are one of the highest-frequency scam vectors in crypto. Always verify official exchange channels directly.',
      ar: 'وسطاء الإدراج الذين يعدون بقبول مضمون في المنصات الكبرى مقابل رسوم مسبقة يمثلون أحد أخطر أنماط الاحتيال. تحقق دائماً عبر القنوات الرسمية للمنصة مباشرة.',
    },
    topicTags: [
      { en: 'Fake Listing Scams', ar: 'احتيال وسطاء الإدراج' },
      { en: 'Wash Trading & Risks', ar: 'التداول الوهمي والمخاطر' },
      { en: 'Practical DD Checklist', ar: 'قوائم الفحص العملية' },
    ],
  },
];

export const ACADEMY_LESSONS: AcademyLesson[] = [
  // ---------------- PATH 1 ----------------
  {
    id: 'p1-money-currency-crypto',
    pathId: 'money-and-crypto',
    order: 1,
    title: {
      en: 'Money, Fiat Currency, Digital Money & Cryptocurrency',
      ar: 'المال والعملة التقليدية والنقود الرقمية والعملات المشفرة',
    },
    subtitle: {
      en: 'How traditional banking ledgers differ from open cryptographic networks like Bitcoin',
      ar: 'كيف تختلف دفاتر البنوك التقليدية عن الشبكات التشفيرية المفتوحة مثل بيتكوين',
    },
    summary: {
      en: 'Understand the core economic roles of money, why government-issued fiat currency relies on central banks, why mobile banking apps are digital money rather than crypto, and how Bitcoin introduced decentralized public ledgers.',
      ar: 'افهم الوظائف الاقتصادية للمال، ولماذا تعتمد العملات السيادية على البنوك المركزية، والفرق بين النقود المصرفية الرقمية والعملات المشفرة، وكيف قدّمت بيتكوين دفاتر الأستاذ العامة اللامركزية.',
    },
    difficulty: 'beginner',
    estimatedMinutes: 9,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'money-vs-crypto',
    sections: [
      {
        heading: {
          en: '1. Money, Currency & Asset vs. Currency',
          ar: '1. المال والعملة والفرق بين الأصل والعملة',
        },
        body: {
          en: 'Money is any widely accepted medium of exchange, unit of account, and store of value. A currency (like USD, EUR, or SAR) is a standardized sovereign form of money issued and regulated by a state and its central bank. By contrast, an asset (such as gold, equities, or real estate) is held primarily for value appreciation, utility, or yield rather than everyday retail payment.',
          ar: 'المال هو أي وسيط مقبول للتبادل ووحدة حساب ومخزن للقيمة. أما العملة التقليدية (مثل الدولار أو اليورو أو الريال) فهي شكل معياري يصدره البنك المركزي للدولة. في المقابل، يُقتنى الأصل (كالذهب أو الأسهم أو العقارات) أساساً لحفظ القيمة أو تحقيق عائد أو منفعة، وليس كوسيلة دفع يومية عامة.',
        },
        keyDistinction: {
          en: 'Many cryptocurrencies behave closer to volatile digital assets or network utilities than stable everyday payment currencies.',
          ar: 'معظم العملات المشفرة أقرب سلوكاً إلى أصول رقمية متقلبة أو أدوات استخدام شبكية منها إلى عملات دفع مستقرة يومياً.',
        },
      },
      {
        heading: {
          en: '2. Traditional Digital Money vs. Cryptocurrency',
          ar: '2. النقود الرقمية المصرفية مقابل العملات المشفرة',
        },
        body: {
          en: 'Most traditional money already exists digitally inside bank databases, card networks, and payment processors. However, traditional digital money is centrally reconciled by licensed banks and clearinghouses. A cryptocurrency is a digital asset verified by public-key cryptography and distributed consensus on a blockchain, removing the need for a single central ledger operator.',
          ar: 'توجد معظم النقود التقليدية بالفعل بشكل رقمي في قواعد بيانات البنوك وشبكات البطاقات، لكنها تُدار وتُسوى مركزياً عبر مؤسسات مالية مرخصة. أما العملة المشفرة فهي أصل رقمي يُتحقق من ملكيته بالتشفير ويُسجل عبر توافق موزع على البلوكتشين دون مشغّل مركزي واحد.',
        },
      },
      {
        heading: {
          en: '3. Bitcoin Origin, Bitcoin & Blockchain',
          ar: '3. نشأة بيتكوين ومفهوم البلوكتشين',
        },
        body: {
          en: 'Bitcoin launched in 2009 to solve the double-spending problem for peer-to-peer digital value without a trusted financial intermediary. Its underlying ledger is a blockchain: an append-only chain of verified transaction blocks replicated across thousands of independent nodes. While Bitcoin pioneered decentralized monetary scarcity (21 million hard cap), later blockchains expanded into general-purpose programmable platforms.',
          ar: 'ظهرت بيتكوين عام 2009 لحل مشكلة الإنفاق المزدوج رقمياً دون وسيط مالي موثوق. ويستند سجلها إلى البلوكتشين: سلسلة مترابطة من الكتل الموثقة الموزعة على آلاف العقد المستقلة. وبينما ركّزت بيتكوين على الندرة النقدية اللامركزية، توسعت شبكات لاحقة لدعم العقود البرمجية العامة.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Bank Transfer vs. Bitcoin Transfer',
        ar: 'مثال توضيحي: التحويل المصرفي مقابل تحويل بيتكوين',
      },
      description: {
        en: 'Sending $100 via a banking app updates private ledgers maintained by your bank and your recipient’s bank, governed by banking hours and compliance rules. Sending 0.001 BTC broadcasts a cryptographically signed message directly to the Bitcoin network, confirmed by miners into the next block regardless of bank holidays.',
        ar: 'إرسال 100 دولار عبر تطبيق بنكي يحدّث دفاتر داخلية لدى البنوك وفق ساعات العمل وقواعدها. أما إرسال 0.001 BTC فيبث رسالة موقّعة تشفيرياً مباشرة إلى شبكة بيتكوين لتأكيدها من المعدّنين في الكتلة التالية بصرف النظر عن العطل المصرفية.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Digital banking money is centralized fiat; cryptocurrency relies on cryptography and distributed ledgers.', ar: 'النقود المصرفية الرقمية تمثل عملة ورقية مركزية؛ أما العملة المشفرة فتعتمد على التشفير والسجلات الموزعة.' },
      { en: 'Cryptocurrencies are generally not legal tender in most jurisdictions and carry substantial price volatility.', ar: 'لا تُعد العملات المشفرة نقداً قانونياً إلزامياً في معظم الدول وتتميز بتقلبات سعرية مرتفعة.' },
      { en: 'Blockchain is the underlying shared database structure; Bitcoin was its first major implementation.', ar: 'البلوكتشين هو البنية التحتية المشتركة للبيانات، وكانت بيتكوين أول تطبيق رئيسي له.' },
    ],
    relatedGlossaryKeys: ['cryptocurrency', 'blockchain', 'marketCap'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.bitcoinWhitepaper, ACADEMY_SOURCES.nistBlockchain],
  },
  {
    id: 'p1-coins-tokens-taxonomy',
    pathId: 'money-and-crypto',
    order: 2,
    title: {
      en: 'Coins vs. Tokens: Stablecoins, Utility, Governance & NFTs',
      ar: 'العملات الأصلية مقابل الرموز: المستقرة والمنفعة والحوكمة وNFT',
    },
    subtitle: {
      en: 'Distinguishing native blockchain assets from smart-contract-issued digital assets',
      ar: 'التمييز بين الأصول الأصلية للشبكة والرموز المُنشأة عبر العقود الذكية',
    },
    summary: {
      en: 'Clarifies the architectural difference between a native coin and an application token, and explains stablecoins (plus de-peg risks), utility tokens, governance tokens, and non-fungible tokens (NFTs).',
      ar: 'يوضح الفرق البنيوي بين العملة الأصلية والرمز المميز، ويشرح العملات المستقرة ومخاطر فك الربط، ورموز المنفعة، ورموز الحوكمة، والرموز غير القابلة للاستبدال (NFT).',
    },
    difficulty: 'beginner',
    estimatedMinutes: 9,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'coin-vs-token',
    sections: [
      {
        heading: {
          en: '1. Native Coin vs. Smart-Contract Token',
          ar: '1. العملة الأصلية (Coin) مقابل الرمز المميز (Token)',
        },
        body: {
          en: 'A coin is the native asset of an independent blockchain protocol (e.g., BTC on Bitcoin, ETH on Ethereum, SOL on Solana) and is used directly to pay validator fees and secure the network. A token does not have its own separate blockchain — it is created and governed by a smart contract deployed on an existing host blockchain (such as an ERC-20 token on Ethereum or an SPL token on Solana).',
          ar: 'العملة الأصلية (Coin) هي الأصل الأساسي لبروتوكول بلوكتشين مستقل (مثل BTC على بيتكوين أو ETH على إيثريوم أو SOL على سولانا) وتُستخدم لدفع رسوم الشبكة وتأمينها. أما الرمز (Token) فلا يمتلك شبكة مستقلة، بل يُنشأ عبر عقد ذكي على شبكة مضيفة مثل معيار ERC-20 على إيثريوم أو SPL على سولانا.',
        },
        keyDistinction: {
          en: 'Building an independent Layer-1 blockchain requires securing validators and nodes; issuing an ERC-20 token deploys a standardized smart contract in minutes.',
          ar: 'بناء شبكة طبقة أولى مستقلة يتطلب تأمين عقد ومدققين، بينما إصدار رمز ERC-20 يتم بنشر عقد ذكي قياسي على شبكة قائمة.',
        },
      },
      {
        heading: {
          en: '2. Stablecoins, Utility Tokens & Governance Tokens',
          ar: '2. العملات المستقرة ورموز المنفعة ورموز الحوكمة',
        },
        body: {
          en: 'Stablecoins attempt to track a reference asset like the US Dollar via cash/Treasury reserves, crypto collateral, or algorithms — yet remain exposed to reserve shortfalls, banking freezes, or de-pegging events. Utility tokens grant functional access within software applications. Governance tokens confer voting rights over decentralized protocol parameters or treasuries, though legal classification varies sharply by jurisdiction.',
          ar: 'تسعى العملات المستقرة لتتبع أصل مرجعي كالدولار عبر احتياطيات نقدية أو ضمانات مشفرة أو خوارزميات، لكنها تبقى عرضة لمخاطر الاحتياطي أو فك الربط. تمنح رموز المنفعة صلاحية استخدام خدمات تطبيقية، فيما تمنح رموز الحوكمة حقوق تصويت في البروتوكولات اللامركزية مع اختلاف تكييفها القانوني بين الدول.',
        },
      },
      {
        heading: {
          en: '3. Non-Fungible Tokens (NFTs)',
          ar: '3. الرموز غير القابلة للاستبدال (NFTs)',
        },
        body: {
          en: 'Unlike fungible coins and tokens where every unit is interchangeable (1 USDC = 1 USDC), each NFT carries a unique on-chain identifier (standards like ERC-721 or SPL Metaplex) representing distinct digital items, collectibles, memberships, or asset claims. Trading NFTs typically relies on NFT marketplaces rather than fungible order-book exchanges.',
          ar: 'على عكس العملات والرموز القابلة للاستبدال حيث تتطابق قيمة كل وحدة، يحمل كل رمز NFT معرّفاً فريداً على السلسلة (وفق معايير مثل ERC-721) يمثل مقتنيات أو عضويات أو حقوقاً رقمية فريدة، ويُتداول غالباً في أسواق NFT متخصصة.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Sending USDC on Ethereum',
        ar: 'مثال توضيحي: إرسال رمز USDC على شبكة إيثريوم',
      },
      description: {
        en: 'USDC is a fiat-backed stablecoin token running on multiple host networks. Even though you want to transfer USDC (a token), you must hold a small amount of ETH (Ethereum’s native coin) in your wallet to pay Ethereum network gas fees.',
        ar: 'عملة USDC المستقرة هي رمز مميز (Token) يعمل على عدة شبكات مضيفة. ولتحويل USDC على شبكة إيثريوم، تحتاج إلى رصيد صغير من عملة ETH الأصلية لدفع رسوم الغاز للشبكة.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Coins power native blockchains; tokens live inside smart contracts on host blockchains.', ar: 'العملات الأصلية تشغّل شبكاتها الخاصة؛ بينما تعمل الرموز عبر عقود ذكية على شبكات مضيفة.' },
      { en: 'Stablecoins carry custodial, smart-contract, and de-pegging risks — they are not risk-free cash.', ar: 'العملات المستقرة تحمل مخاطر الوصاية والعقود الذكية وفك الربط وليست خالية من المخاطر.' },
      { en: 'Token function and legal classification (utility vs. regulated instrument) depend on real rights and jurisdiction.', ar: 'التصنيف القانوني للرمز لا يعتمد على تسميته التسويقية بل على حقوقه الفعلية والقوانين المحلية.' },
    ],
    relatedGlossaryKeys: ['coinVsToken', 'stablecoin', 'nftMarketplace', 'tokenomics'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.ethereumDocs, ACADEMY_SOURCES.esmaMica],
  },

  // ---------------- PATH 2 ----------------
  {
    id: 'p2-networks-keys-wallets',
    pathId: 'blockchain-and-wallets',
    order: 1,
    title: {
      en: 'Networks, Public Addresses, Private Keys & Seed Phrases',
      ar: 'الشبكات والعناوين العامة والمفاتيح الخاصة وعبارة الاسترداد',
    },
    subtitle: {
      en: 'How cryptographic ownership works and why credential hygiene is irreversible',
      ar: 'كيف تعمل الملكية التشفيرية ولماذا لا يمكن التراجع عن تسرب مفاتيح الأمان',
    },
    summary: {
      en: 'Explains what happens on-chain during a transaction, the difference between public receiving addresses and secret private keys/seed phrases, and strict security boundaries.',
      ar: 'يشرح ما يحدث على البلوكتشين أثناء المعاملة، والفرق بين العنوان العام والمفتاح الخاص وعبارة الاسترداد، والقواعد الأمنية الصارمة لحماية الأصول.',
    },
    difficulty: 'beginner',
    estimatedMinutes: 8,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'wallet-custody',
    sections: [
      {
        heading: {
          en: '1. Blockchain Networks & Transactions',
          ar: '1. شبكات البلوكتشين والمعاملات',
        },
        body: {
          en: 'Each blockchain network (Bitcoin, Ethereum, Arbitrum, Solana, BNB Smart Chain) maintains its own independent state ledger. When you initiate a transaction, your wallet signs a cryptographic authorization message and broadcasts it to network validators, who check balances, signature validity, and fees before finalizing the transfer.',
          ar: 'تحتفظ كل شبكة بلوكتشين بدفتر حالة مستقل خاص بها. وعند إرسال معاملة، توقّع محفظتك رسالة تفويض تشفيرية وتبثها إلى المدققين الذين يتحققون من الرصيد وصحة التوقيع والرسوم قبل اعتماد التحويل نهائياً.',
        },
      },
      {
        heading: {
          en: '2. Public Address vs. Private Key vs. Seed Phrase',
          ar: '2. العنوان العام مقابل المفتاح الخاص وعبارة الاسترداد',
        },
        body: {
          en: 'A public address works similarly to an account number or email handle — it can be shared openly to receive assets. A private key is the secret mathematical credential that signs outgoing transfers from that address. A seed phrase (12 or 24 recovery words) generates all private keys in a wallet. NEVER share your private key or seed phrase with any person, support agent, website, or AI tool.',
          ar: 'يشبه العنوان العام رقم الحساب المصرفي الذي يمكن مشاركته لاستلام الأصول. أما المفتاح الخاص فهو الرمز السري الذي يوقّع المعاملات الصادرة. وتُنتج عبارة الاسترداد (12 أو 24 كلمة) جميع مفاتيح المحفظة. لا تشارك مفتاحك الخاص أو عبارة الاسترداد مطلقاً مع أي شخص أو دعم فني أو موقع أو أداة ذكاء اصطناعي.',
        },
        keyDistinction: {
          en: 'Legitimate platforms — including ExchangeMatch™ — will NEVER ask for your real private key or seed phrase.',
          ar: 'لن تطلب منك أي منصة موثوقة — بما في ذلك ExchangeMatch™ — إدخال مفتاحك الخاص أو عبارة الاسترداد الحقيقية أبداً.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Mailbox Analogy for Public vs. Private Keys',
        ar: 'مثال توضيحي: تشبيه صندوق البريد للعنوان العام والمفتاح الخاص',
      },
      description: {
        en: 'Anyone who knows your public mailbox number can drop a letter inside (send tokens to your public address). Only the person holding the physical mailbox key (your private key) can unlock it and move what is inside.',
        ar: 'أي شخص يعرف عنوان صندوق بريدك العام يستطيع إيداع رسالة فيه (إرسال رموز إليك). لكن من يملك المفتاح المعدني الحقيقي (المفتاح الخاص) هو وحده من يفتح الصندوق وينقل محتوياته.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Public addresses are safe to share for receiving; private keys and seed phrases give full control over funds.', ar: 'مشاركة العنوان العام للاستلام آمنة، بينما يمنح المفتاح الخاص وعبارة الاسترداد سيطرة كاملة على الأموال.' },
      { en: 'No customer support team can reset a lost self-custody seed phrase.', ar: 'لا يستطيع أي فريق دعم فني استعادة عبارة استرداد مفقودة في المحافظ غير الوصائية.' },
      { en: 'On-chain transactions are generally irreversible once confirmed.', ar: 'المعاملات المؤكدة على البلوكتشين لا يمكن التراجع عنها أو عكسها بعد التنفيذ.' },
    ],
    relatedGlossaryKeys: ['privateKeySeed', 'blockchain', 'custodialVsNonCustodial'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.ethereumDocs, ACADEMY_SOURCES.nistBlockchain],
  },
  {
    id: 'p2-custody-gas-transfer-risks',
    pathId: 'blockchain-and-wallets',
    order: 2,
    title: {
      en: 'Wallets, Custodial vs. Non-Custodial, Gas Fees & Network Mistakes',
      ar: 'المحافظ الوصائية وغير الوصائية ورسوم الغاز وأخطاء التحويل',
    },
    subtitle: {
      en: 'Smart contracts, fee mechanics, and preventing irreversible cross-network errors',
      ar: 'العقود الذكية، وآلية رسوم الشبكة، وتفادي أخطاء الإرسال عبر شبكات غير متطابقة',
    },
    summary: {
      en: 'Compares custodial exchange accounts against non-custodial wallets, explains gas fees and smart contracts, and outlines why sending assets to an incompatible network or missing destination memo causes permanent loss.',
      ar: 'يقارن حسابات المنصات الوصائية بالمحافظ الذاتية، ويشرح رسوم الغاز والعقود الذكية، ويبين أسباب فقدان الأموال عند الإرسال عبر شبكة غير مدعومة أو نسيان Memo/Tag.',
    },
    difficulty: 'beginner',
    estimatedMinutes: 8,
    journeyTracks: ['beginner', 'founder'],
    sections: [
      {
        heading: {
          en: '1. Custodial vs. Non-Custodial Wallets',
          ar: '1. المحفظة الوصائية مقابل غير الوصائية',
        },
        body: {
          en: 'In a custodial wallet (such as a typical centralized exchange account), the platform holds the private keys and provides familiar account login/recovery — but you face counterparty and withdrawal-freeze risk. In a non-custodial wallet (hardware wallets or self-custody software wallets), only you control the private keys — eliminating exchange insolvency exposure while placing 100% backup responsibility on you.',
          ar: 'في المحفظة الوصائية (مثل حساب منصة تداول مركزية)، تحتفظ المنصة بالمفاتيح وتوفر تسجيل دخول تقليدياً مع مخاطر الطرف المقابل. أما في المحفظة غير الوصائية (الأجهزة الصلبة أو التطبيقات الذاتية)، فأنت وحدك تتحكم بالمفاتيح وتتحمل مسؤولية النسخ الاحتياطي بالكامل.',
        },
      },
      {
        heading: {
          en: '2. Gas Fees, Smart Contracts & Wrong-Network Transfers',
          ar: '2. رسوم الغاز والعقود الذكية وأخطاء الشبكات',
        },
        body: {
          en: 'Gas fees compensate network validators for computation and storage, fluctuating with network congestion. Smart contracts are self-executing programs deployed on-chain that hold tokens or process swaps automatically. Because multiple chains may carry the same token ticker (like USDT on Ethereum, Tron, Arbitrum, or Solana), sending to an exchange deposit address on an unsupported network or omitting a required Tag/Memo can make funds permanently unrecoverable.',
          ar: 'تعوّض رسوم الغاز مدققي الشبكة وتتغير حسب الازدحام. والعقود الذكية برامج ذاتية التنفيذ تدير الرموز أو المقايضات آلياً. ونظراً لوجود الرمز نفسه عبر عدة شبكات (مثل USDT على Ethereum وTron وArbitrum)، فإن الإرسال عبر شبكة لا يدعمها الطرف المستلم أو نسيان Tag/Memo قد يؤدي إلى فقدان دائم للأموال.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Test Transfer Before Large Deposit',
        ar: 'مثال توضيحي: إجراء تحويل اختباري صغير أولاً',
      },
      description: {
        en: 'Before sending a treasury transfer to a centralized exchange deposit address, verify three parameters independently: exact network/chain name, exact token contract address, and whether a Memo/Tag is mandatory — then test with a minimal amount first.',
        ar: 'قبل إرسال أي تحويل كبير إلى عنوان إيداع منصة، تحقق من ثلاثة أمور: اسم الشبكة المطابق، وعنوان العقد الذكي للرمز، وما إذا كان رمز Memo/Tag إلزامياً — ثم اختبر التحويل بمبلغ رمزي أولاً.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Non-custodial = you hold the keys; custodial = a third party holds the keys on your behalf.', ar: 'المحفظة غير الوصائية تعني امتلاكك للمفاتيح؛ والوصائية تعني احتفاظ جهة أخرى بها.' },
      { en: 'Same token ticker does NOT mean compatible networks across chains.', ar: 'تطابق اسم الرمز لا يعني توافق الشبكات عند التحويل بينها.' },
      { en: 'Gas fees go to blockchain validators, not to wallet software providers.', ar: 'تُدفع رسوم الغاز لمدققي البلوكتشين وليس لمطوري تطبيق المحفظة.' },
    ],
    relatedGlossaryKeys: ['custodialVsNonCustodial', 'gasFee', 'smartContractAudit'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.ethereumDocs, ACADEMY_SOURCES.openzeppelinStandards],
  },

  // ---------------- PATH 3 ----------------
  {
    id: 'p3-exchanges-orderbooks-pairs',
    pathId: 'crypto-exchanges',
    order: 1,
    title: {
      en: 'How Exchanges Work: Buyers, Sellers, Pairs, Order Books & Orders',
      ar: 'آلية عمل المنصات: المشترون والبائعون والأزواج ودفاتر الأوامر',
    },
    subtitle: {
      en: 'Understanding quote/base assets, market vs. limit execution, and trading fees',
      ar: 'فهم أصل الأساس وأصل التسعير، وأوامر السوق والحد، ورسوم التداول',
    },
    summary: {
      en: 'Explains why an exchange is a matching venue rather than a currency, how trading pairs (BASE/QUOTE) work, how central limit order books (CLOBs) match bids and asks, and maker vs. taker fee structures.',
      ar: 'يوضح أن المنصة سوق للمطابقة وليست عملة، وكيف تعمل أزواج التداول، وكيف تطابق دفاتر الأوامر عروض الشراء والبيع، والفرق بين أوامر السوق والحد ورسوم الصانع والآخذ.',
    },
    difficulty: 'beginner',
    estimatedMinutes: 9,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'orderbook-vs-amm',
    sections: [
      {
        heading: {
          en: '1. Venue vs. Currency & Trading Pairs',
          ar: '1. المنصة كوسيط سوق مقابل العملة، وأزواج التداول',
        },
        body: {
          en: 'A cryptocurrency exchange matches buyers and sellers; it is a trading venue, not a cryptocurrency itself. Assets trade in pairs such as ETH/USDT or TOKEN/BTC: the first asset is the base asset being bought or sold, and the second is the quote currency used to price it. Availability of fiat quote pairs (like USD or EUR) depends heavily on banking partners and regional licenses.',
          ar: 'تعمل منصة التداول كسوق يطابق المشترين والبائعين وليست عملة مشفرة بذاتها. تُتداول الأصول في أزواج مثل ETH/USDT: الأول هو أصل الأساس والثاني هو عملة التسعير. وتعتمد أزواج العملات التقليدية (مثل USD أو EUR) على الشراكات المصرفية والتراخيص التنظيمية.',
        },
      },
      {
        heading: {
          en: '2. Order Books, Bids, Asks & Order Types',
          ar: '2. دفتر الأوامر، عروض الشراء والبيع، وأنواع الأوامر',
        },
        body: {
          en: 'An order book displays open buyer bids (highest price buyers will pay) alongside seller asks (lowest price sellers will accept). A Limit Order specifies an exact maximum buy or minimum sell price and rests on the book (Maker). A Market Order executes immediately against the best available resting orders on the book (Taker), sacrificing price certainty for speed.',
          ar: 'يعرض دفتر الأوامر طلبات الشراء المفتوحة (أعلى سعر يقبله المشترون) وعروض البيع (أدنى سعر يقبله البائعون). يحدد أمر الحد (Limit Order) سعراً دقيقاً وينتظر في الدفتر (Maker)، بينما يُنفذ أمر السوق (Market Order) فوراً مقابل أفضل العروض المتاحة (Taker) مما قد يسبب انزلاقاً سعرياً.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Slippage on a Thin Order Book',
        ar: 'مثال توضيحي: الانزلاق السعري في دفتر أوامر ضعيف العمق',
      },
      description: {
        en: 'If the lowest ask on TOKEN/USDT shows $1.00 for only $200 worth of tokens, followed by $1.25 for the next batch, a $2,000 Market Buy order sweeps multiple tiers upward, resulting in a much worse average fill price than the headline last-traded price of $1.00.',
        ar: 'إذا كان أدنى عرض بيع لزوج TOKEN/USDT عند 1.00$ بكمية 200$ فقط يليه عرض عند 1.25$، فإن تنفيذ أمر شراء سوقي بقيمة 2,000$ سيلتهم عدة مستويات سعرية للأعلى ويؤدي إلى متوسط سعر أعلى بكثير من السعر المعروض الأول.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Limit orders control execution price; market orders prioritize immediate fills.', ar: 'تتحكم أوامر الحد في السعر، بينما تعطي أوامر السوق الأولوية للتنفيذ الفوري.' },
      { en: 'Exchanges typically charge different Maker vs. Taker trading fees per trade.', ar: 'تفرض المنصات عادةً رسوماً مختلفة بين صانع السوق (Maker) وآخذه (Taker).' },
      { en: 'An exchange listing provides access to trading infrastructure, not guaranteed buyer demand.', ar: 'الإدراج في المنصة يوفر بنية للتداول لكنه لا يضمن وجود طلب شرائي.' },
    ],
    relatedGlossaryKeys: ['orderBook', 'tradingPair', 'cex'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.coinbaseExchangeDocs],
  },
  {
    id: 'p3-liquidity-depth-custody-reg',
    pathId: 'crypto-exchanges',
    order: 2,
    title: {
      en: 'Liquidity, Spreads, Depth, Deposits, Security & Regulation',
      ar: 'السيولة، فروق الأسعار، العمق، الإيداع والسحب، الأمان والتنظيم',
    },
    subtitle: {
      en: 'Evaluating real market quality, operational rails, and jurisdictional licensing',
      ar: 'تقييم الجودة الحقيقية للسوق وقنوات الإيداع والالتزامات التنظيمية',
    },
    summary: {
      en: 'Defines liquidity, bid-ask spreads, and order-book depth, compares reported volume against real liquidity, and explains exchange custody, withdrawals, security practices, and regulatory jurisdiction.',
      ar: 'يعرّف السيولة وفارق السعر وعمق السوق، ويميّز بين الحجم المعلن والسيولة الحقيقية، ويشرح الوصاية والسحب والممارسات الأمنية والاختصاص التنظيمي.',
    },
    difficulty: 'intermediate',
    estimatedMinutes: 9,
    journeyTracks: ['beginner', 'founder'],
    sections: [
      {
        heading: {
          en: '1. Volume vs. Liquidity, Spread & Market Depth',
          ar: '1. حجم التداول مقابل السيولة وفارق السعر وعمق السوق',
        },
        body: {
          en: 'Trading volume counts total value traded over 24 hours, which can be distorted by wash trading or incentives. Liquidity measures how easily an asset trades without moving its price. Tight bid-ask spreads (small gap between highest bid and lowest ask) and deep order books within ±2% of mid-price indicate healthier genuine liquidity.',
          ar: 'يقيس حجم التداول إجمالي الصفقات خلال 24 ساعة وقد يتأثر بالتداول الوهمي. أما السيولة فتقيس سهولة التداول دون تحريك السعر بشكل حاد، وتنعكس في ضيق فارق السعر وعمق الطلبات ضمن نطاق ±2% من السعر الوسطي.',
        },
      },
      {
        heading: {
          en: '2. Deposits, Withdrawals, Custody & Regulation',
          ar: '2. الإيداع والسحب، الوصاية، الأمان، والتراخيص التنظيمية',
        },
        body: {
          en: 'Centralized exchanges safeguard pooled cold/hot wallets, manage deposit/withdrawal settlement queues, implement security controls (2FA, withdrawal allowlists, Proof of Reserves audits), and operate under varying regional registrations (such as VASP licensing, MiCA in Europe, or state money transmitter rules). Users should always check whether a platform is legally permitted in their jurisdiction.',
          ar: 'تدير المنصات المركزية محافظ باردة وساخنة مجمعة، وعمليات الإيداع والسحب، وضوابط الأمان (مثل المصادقة الثنائية وإثبات الاحتياطيات)، وتخضع لتراخيص متفاوتة حسب الولاية القضائية مثل MiCA أو قواعد مزودي الأصول الافتراضية.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Reading Two Venues With Similar Volume',
        ar: 'مثال توضيحي: مقارنة منصتين بنفس حجم التداول المعلن',
      },
      description: {
        en: 'Venue A shows $500k daily volume with a 0.15% bid-ask spread and $45,000 of depth within 2% of mid-price. Venue B shows $5M volume but a 3.5% spread and almost empty book levels. Venue A delivers substantially better real execution quality.',
        ar: 'تُظهر المنصة (أ) حجم تداول يومي 500 ألف دولار بفارق سعر 0.15% وعمق 45 ألف دولار ضمن 2%، بينما تظهر المنصة (ب) 5 ملايين دولار بفارق 3.5% ودفتر أوامر شبه فارغ. المنصة (أ) أكثر سيولة وكفاءة للتنفيذ الفعلي.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Order-book depth and bid-ask spreads are more reliable liquidity signals than raw 24h volume alone.', ar: 'عمق الدفتر وفارق السعر مؤشران أدق للسيولة من حجم التداول اليومي وحده.' },
      { en: 'Deposits and withdrawals depend on exchange operational clearance plus blockchain confirmations.', ar: 'الإيداع والسحب يعتمدان على المراجعة التشغيلية للمنصة وتأكيدات الشبكة معاً.' },
      { en: 'Exchange regulatory permissions vary strictly by country and region.', ar: 'تختلف التراخيص والتصاريح القانونية لكل منصة باختلاف الدولة والمنطقة.' },
    ],
    relatedGlossaryKeys: ['liquidity', 'marketMaking', 'proofOfReserves', 'washTrading'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.fatfVirtualAssets, ACADEMY_SOURCES.esmaMica],
  },

  // ---------------- PATH 4 ----------------
  {
    id: 'p4-cex-vs-dex-architecture',
    pathId: 'cex-vs-dex',
    order: 1,
    title: {
      en: 'Centralized Exchanges (CEX) vs. Decentralized Exchanges (DEX)',
      ar: 'المنصات المركزية (CEX) مقابل اللامركزية (DEX): مقارنة موضوعية',
    },
    subtitle: {
      en: 'Architectural trade-offs across custody, KYC, AMMs vs. CLOBs, listing access, and risks',
      ar: 'موازنة المزايا والمخاطر عبر الوصاية، والتحقق، وصناع السوق الآليين، وسهولة الإدراج',
    },
    summary: {
      en: 'Neutral, non-biased architectural comparison explaining when traders and projects rely on CEX order books, when on-chain DEX protocols fit best, and why deploying a DEX pool does not equal active market liquidity.',
      ar: 'مقارنة معمارية محايدة تشرح متى يعتمد المتداولون والمشاريع على المنصات المركزية ومتى تلائمهم البروتوكولات اللامركزية، ولماذا لا يساوي فتح مجمّع سيولة وجود سوق نشط.',
    },
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'orderbook-vs-amm',
    sections: [
      {
        heading: {
          en: '1. Custody, Access & Compliance Trade-offs',
          ar: '1. المفاضلة في الوصاية، والوصول، والامتثال (KYC)',
        },
        body: {
          en: 'CEX platforms require account creation, identity verification (KYC/KYB), and custodial asset deposits, offering fiat banking rails, customer support, and high-throughput matching. DEX protocols connect directly to non-custodial wallets without central account registration or fiat gateways, shifting custody responsibility entirely to the user.',
          ar: 'تتطلب المنصات المركزية إنشاء حساب والتحقق من الهوية وإيداع الأصول لدى المنصة مقابل خدمات العملات التقليدية والدعم وسرعة المطابقة. أما المنصات اللامركزية فتتصل مباشرة بالمحافظ الذاتية دون تسجيل حساب مركزي أو بوابات نقد تقليدية، مع تحميل المستخدم مسؤولية الحفظ بالكامل.',
        },
      },
      {
        heading: {
          en: '2. Listing Workflows & Liquidity Reality',
          ar: '2. مسار الإدراج وحقيقة السيولة في البروتوكولات اللامركزية',
        },
        body: {
          en: 'Getting listed on a reputable CEX requires formal application, compliance, legal opinions, security audits, and discretionary exchange approval. By contrast, many AMM DEXs are permissionless: any deployer can initialize a liquidity pool on-chain. However, technical pool creation does NOT ensure buyers, depth, or trustworthiness — empty or thinly funded DEX pools exhibit extreme slippage and attract impersonation clones.',
          ar: 'يتطلب الإدراج في منصة مركزية موثوقة تقديماً رسمياً، ومراجعات قانونية وأمنية، وموافقة تقديرية من المنصة. في المقابل، تسمح معظم منصات DEX بإنشاء مجمّع سيولة دون إذن مسبق، لكن وجود المجمّع تقنياً لا يخلق سيولة حقيقية أو طلباً عضوياً أو ثقة للمستخدمين.',
        },
        keyDistinction: {
          en: 'Neither CEX nor DEX is "better" in all contexts — projects frequently coordinate staged on-chain DEX liquidity alongside qualified CEX evaluation.',
          ar: 'لا يوجد خيار "أفضل مطلقاً" للجميع؛ فكثيراً ما تجمع الاستراتيجيات المنظمة بين السيولة اللامركزية والتأهل التدريجي للمنصات المركزية.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Launching a Pool vs. Building Liquidity',
        ar: 'مثال توضيحي: إنشاء مجمّع DEX مقابل توفر سيولة صالحة للتداول',
      },
      description: {
        en: 'A project creator deposits $1,500 of TOKEN + ETH into an AMM pool. While the token is technically "tradable on a DEX", even a $300 swap moves the price by over 30%, making the market unusable for serious participants until deeper committed reserves exist.',
        ar: 'يودع مؤسس مشروع ما قيمته 1,500$ من الرمز مع ETH في مجمّع AMM. ورغم أن الرمز أصبح "متاحاً للتداول على DEX"، فإن صفقة بقيمة 300$ فقط ستحرك السعر بأكثر من 30%، ما يجعل السوق غير قابل للاستخدام الفعلي دون عمق كافٍ.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'CEX: custodial, fiat-capable, KYC/compliance gated, curated listings.', ar: 'المركزية (CEX): وصائية، تدعم النقد التقليدي أحياناً، تخضع لـ KYC، وإدراجها انتقائي.' },
      { en: 'DEX: self-custody, smart-contract execution, on-chain transparency, exposed to smart-contract bugs and gas.', ar: 'اللامركزية (DEX): حفظ ذاتي، تنفيذ عبر العقود الذكية، شفافية على السلسلة، وتتحمل مخاطر الثغرات والغاز.' },
      { en: 'Permissionless DEX listing is technical availability, never proof of liquidity or vetting.', ar: 'الإدراج الحر على DEX إتاحة تقنية فقط وليس شهادة جودة أو ضمان سيولة.' },
    ],
    relatedGlossaryKeys: ['cex', 'dex', 'amm', 'liquidity'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.uniswapDocs, ACADEMY_SOURCES.coinbaseExchangeDocs],
  },

  // ---------------- PATH 5 ----------------
  {
    id: 'p5-platform-boundaries',
    pathId: 'exchanges-vs-other-platforms',
    order: 1,
    title: {
      en: 'Exchanges vs. CoinMarketCap, CoinGecko, Wallets, Brokers & Aggregators',
      ar: 'منصات التداول مقابل CoinMarketCap وCoinGecko والمحافظ والوسطاء ومجمّعات السيولة',
    },
    subtitle: {
      en: 'Why market-data index listings are completely separate from exchange order-book listings',
      ar: 'لماذا يختلف الظهور في مواقع تتبع الأسعار كلياً عن الإدراج الفعلي في منصات التداول',
    },
    summary: {
      en: 'Draws crystal-clear architectural boundaries across Exchanges, CoinMarketCap / CoinGecko, Wallets, Fiat Brokers/On-ramps, DEX Aggregators, and NFT Marketplaces.',
      ar: 'يرسم حدوداً واضحة بين منصات التداول، ومجمّعات بيانات السوق (CoinMarketCap وCoinGecko)، والمحافظ، والوسطاء، ومجمّعات السيولة اللامركزية، وأسواق NFT.',
    },
    difficulty: 'beginner',
    estimatedMinutes: 12,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'platform-boundaries',
    sections: [
      {
        heading: {
          en: '1. Market Data Trackers (CoinMarketCap / CoinGecko) vs. Exchanges',
          ar: '1. مجمّعات البيانات (CoinMarketCap وCoinGecko) مقابل منصات التداول',
        },
        body: {
          en: 'Platforms like CoinMarketCap and CoinGecko are market data indexers — similar to financial tickers or price directories. They read prices, volumes, and token supply data from external exchanges and blockchains. You CANNOT execute spot order-book trades directly inside CoinMarketCap, and having a CMC/CoinGecko listing profile does NOT mean your token is listed on any centralized exchange.',
          ar: 'تعمل منصات مثل CoinMarketCap وCoinGecko كمجمّعات وفهارس لبيانات السوق فقط — تقرأ الأسعار والأحجام من المنصات الخارجية والبلوكتشين. ولا يمكنك تنفيذ صفقات تداول داخلها، كما أن وجود صفحة تتبع لمشروعك فيها لا يعني قبوله أو إدراجه في أي منصة تداول مركزية.',
        },
        keyDistinction: {
          en: 'Data aggregators usually require live tradable liquidity on at least one supported venue BEFORE they index a project.',
          ar: 'تتطلب مجمّعات البيانات عادةً وجود تداول وسيولة فعلية في منصة مدعومة واحدة على الأقل قبل إدراج صفحة البيانات.',
        },
      },
      {
        heading: {
          en: '2. Wallets, Brokers, DEX Aggregators & NFT Marketplaces',
          ar: '2. المحافظ، والوسطاء، ومجمّعات DEX، وأسواق NFT',
        },
        body: {
          en: 'Wallets manage cryptographic keys and sign transactions (built-in swap tabs route externally via third-party APIs). Brokers/On-ramps sell crypto directly at quoted spreads rather than matching public order books. DEX Aggregators split swap orders across existing AMM pools to optimize routing without hosting their own pools. NFT Marketplaces index and match unique non-fungible collectibles rather than fungible token pairs.',
          ar: 'تدير المحافظ المفاتيح التشفيرية وتستخدم واجهات خارجية لإجراء المبادلات. ويبيع الوسطاء الأصول بأسعار معلنة دون دفتر أوامر عام. وتوجّه مجمّعات DEX الأوامر عبر مجمّعات سيولة قائمة دون امتلاك سيولتها الخاصة. أما أسواق NFT فمتخصصة في الأصول الفريدة غير القابلة للاستبدال.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Avoiding Misleading Project Claims',
        ar: 'مثال توضيحي: تجنب الادعاءات التسويقية المضللة حول الإدراج',
      },
      description: {
        en: 'If a token team announces "Listed on CoinMarketCap!" while possessing zero active liquidity on any regulated or deep exchange, buyers viewing the CMC page still cannot trade the token safely until a genuine exchange pair or deep DEX pool exists.',
        ar: 'إذا أعلن فريق مشروع "تم الإدراج في CoinMarketCap" دون وجود سيولة فعلية في منصة تداول، فلن يتمكن المستخدمون من التداول فعلياً عبر صفحة المعلومات وحدها.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'CoinMarketCap and CoinGecko track market data; they are not trading exchanges.', ar: 'موقعا CoinMarketCap وCoinGecko مجمّعان للبيانات وليسا منصتي تداول.' },
      { en: 'DEX aggregators route through underlying pools — they rely on existing liquidity.', ar: 'مجمّعات DEX تمرر الصفقات عبر مجمّعات قائمة وتعتمد على السيولة الموجودة فيها.' },
      { en: 'ExchangeMatch™ focuses on actual CEX, DEX, and NFT trading venues.', ar: 'تركّز ExchangeMatch™ على منصات التداول الفعلية من فئات CEX وDEX وNFT.' },
    ],
    relatedGlossaryKeys: ['exchangeVsAggregator', 'nftMarketplace', 'dex', 'cex'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.uniswapDocs, ACADEMY_SOURCES.coinbaseExchangeDocs],
  },

  // ---------------- PATH 6 ----------------
  {
    id: 'p6-token-creation-to-readiness',
    pathId: 'token-launches-and-listings',
    order: 1,
    title: {
      en: 'From Project Design & Token Deployment to Listing Readiness',
      ar: 'من تصميم المشروع ونشر العقد الذكي إلى الجاهزية للإدراج',
    },
    subtitle: {
      en: 'Separating technical token creation from security audits, legal structuring, and exchange readiness',
      ar: 'فصل خطوة إنشاء الرمز تقنياً عن التدقيق الأمني والهيكلة القانونية وجاهزية الإدراج',
    },
    summary: {
      en: 'Covers Steps 1–8 of the token launch lifecycle: project definition, tokenomics, chain/standard selection, contract deployment, block-explorer verification, audit, legal structuring, and documentation preparation.',
      ar: 'يغطي المراحل الأولى من إطلاق المشروع: تحديد الهوية، واقتصاديات الرمز، واختيار الشبكة والمعيار، ونشر العقد، وتوثيق الشيفرة، والتدقيق الأمني، والجاهزية القانونية والوثائق.',
    },
    difficulty: 'founder',
    estimatedMinutes: 11,
    journeyTracks: ['founder'],
    visualDiagramType: 'token-launch-lifecycle',
    sections: [
      {
        heading: {
          en: '1. Token Creation != Exchange Acceptance',
          ar: '1. إنشاء الرمز لا يعني القبول في أي منصة',
        },
        body: {
          en: 'Deploying an ERC-20 or SPL token contract takes minutes on-chain, yet it only registers supply rules on a blockchain. Before serious venues even review an application, founders must finalize clear tokenomics (vesting, unlock schedules, emissions), verify source code on public block explorers, complete an independent smart-contract security audit, and obtain jurisdictional legal opinions clarifying regulatory classification.',
          ar: 'يستغرق نشر عقد رمز قياسي دقائق معدودة، لكنه ينشئ قواعد العرض على البلوكتشين فقط. قبل أن تنظر المنصات الجادة في أي طلب إدراج، يحتاج المؤسسون إلى ضبط اقتصاديات الرمز، وتوثيق الشيفرة المصدرية، وإجراء تدقيق أمني مستقل، وإعداد مذكرات قانونية واضحة.',
        },
      },
      {
        heading: {
          en: '2. Project Documentation & Compliance Readiness',
          ar: '2. توثيق المشروع وجاهزية الامتثال',
        },
        body: {
          en: 'Centralized exchanges perform corporate KYB and founder background checks alongside reviewing technical documentation (whitepaper, API/node compatibility, circulating supply transparency, security contact procedures, and active community channels). Incomplete cap tables or undisclosed admin mint privileges frequently stall reviews.',
          ar: 'تُجري المنصات المركزية فحص الهوية المؤسسية (KYB) ومراجعة الورقة البيضاء، وتوافق الشبكة، وشفافية المعروض المتداول، وصلاحيات المشرفين في العقد الذكي، حيث يؤدي غموض جداول فك الحظر أو صلاحيات السك غير المحدودة إلى رفض أو تعليق الطلب.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Admin Key Risk Blocking Tier-1 Review',
        ar: 'مثال توضيحي: صلاحيات المالك غير المقيدة تعرقل المراجعة',
      },
      description: {
        en: 'A project deploys a contract where a single founder wallet retains unrestricted permissions to pause transfers or mint unlimited tokens. During exchange technical due diligence, this centralized rug-pull vector flags a mandatory remediation before listing approval can progress.',
        ar: 'ينشر مشروع عقداً ذكياً يحتفظ فيه عنوان واحد بصلاحية تجميد التحويلات أو سك رموز بلا حدود. أثناء الفحص التقني للمنصة، يُصنف ذلك كخطر مركزي يستوجب تعديل الصلاحيات أو حوكمتها بتوقيع متعدد قبل المضي قدماً.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Token creation, contract verification, security audits, and legal opinions are separate prerequisite stages.', ar: 'إنشاء الرمز، وتوثيق العقد، والتدقيق الأمني، والرأي القانوني مراحل متتالية مستقلة.' },
      { en: 'Clear vesting schedules and controlled contract admin privileges strongly affect exchange diligence.', ar: 'وضوح جداول الاستحقاق وتقييد صلاحيات العقود عاملان حاسمان في الفحص الفني.' },
      { en: 'Do not confuse testnet deployment or block-explorer verification with an exchange listing.', ar: 'توثيق العقد على مستكشف الكتل (مثل Etherscan) لا يعني إدراجه في أي منصة تداول.' },
    ],
    relatedGlossaryKeys: ['tokenomics', 'smartContractAudit', 'dueDiligence'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.openzeppelinStandards, ACADEMY_SOURCES.coinbaseExchangeDocs],
  },
  {
    id: 'p6-application-listing-liquidity-monitoring',
    pathId: 'token-launches-and-listings',
    order: 2,
    title: {
      en: 'Application, Acceptance, Activation, Liquidity, Volume & Post-Launch',
      ar: 'التقديم، القبول، الإدراج، التفعيل، السيولة، الحجم، ومتابعة ما بعد الإطلاق',
    },
    subtitle: {
      en: 'Why each post-readiness milestone is distinct and requires deliberate operational support',
      ar: 'لماذا تظل مراحل التقديم والقبول والتداول والسيولة محطات منفصلة لا تتحقق تلقائياً',
    },
    summary: {
      en: 'Distinguishes exchange application, compliance approval, commercial agreement, technical integration, trading pair activation, market-making liquidity provisioning, organic volume, market data coverage, and ongoing compliance.',
      ar: 'يميز بين التقديم الرسمي، والموافقة، والاتفاق التجاري، والتكامل التقني، وتفعيل التداول، وتوفير السيولة وصناعة السوق، والحجم العضوي، وتغطية مجمّعات البيانات، والالتزام المستمر.',
    },
    difficulty: 'founder',
    estimatedMinutes: 11,
    journeyTracks: ['founder'],
    sections: [
      {
        heading: {
          en: '1. Application vs. Acceptance vs. Activation',
          ar: '1. التقديم مقابل القبول مقابل تفعيل التداول',
        },
        body: {
          en: 'Submitting an exchange listing form does not guarantee review response or acceptance. After formal approval and signing commercial/integration agreements, engineering teams integrate node RPCs, set up deposit/withdrawal testing, configure risk limits, and schedule announcement & trading activation windows — typically opening deposits prior to matching live trades.',
          ar: 'تقديم طلب الإدراج لا يضمن القبول. وبعد الموافقة وتوقيع الاتفاقية التجارية، تنفذ الفرق الهندسية تكامل الشبكة واختبار الإيداع والسحب وضبط حدود المخاطر قبل فتح الإيداعات ثم تفعيل زوج التداول رسمياً.',
        },
      },
      {
        heading: {
          en: '2. Listing != Liquidity != Organic Volume != Aggregator Coverage',
          ar: '2. الإدراج لا يساوي السيولة ولا حجم التداول ولا تغطية البيانات',
        },
        body: {
          en: 'Once a trading pair goes live, an empty order book suffers extreme spreads and zero buyer confidence unless committed liquidity providers / market makers maintain continuous two-sided quotes. Furthermore, exchanges monitor ongoing uptime, delisting thresholds, and circulating-supply disclosures long after launch day.',
          ar: 'عند تفعيل التداول، يعاني دفتر الأوامر الفارغ من اتساع فارق السعر وفقدان الثقة ما لم يلتزم صناع السوق بتوفير سيولة ثنائية الجانب. كما تراقب المنصات استقرار الأداء ومعايير الشطب وإفصاحات العرض المتداول باستمرار بعد الإطلاق.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Sequencing Liquidity Before Secondary Venues',
        ar: 'مثال توضيحي: بناء السيولة قبل التوسع إلى منصات إضافية',
      },
      description: {
        en: 'Splitting thin treasury liquidity across five small exchanges simultaneously often creates five fragmented, illiquid order books. Concentrating liquidity cleanly on one well-matched primary venue before expanding helps avoid delisting risk.',
        ar: 'توزيع سيولة محدودة على خمس منصات صغيرة في وقت واحد ينتج عنه خمسة أسواق ضعيفة ومعرضة لخطر الشطب. أما تركيز السيولة في منصة أولية مناسبة فيدعم استقرار السوق قبل التوسع.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Application, technical acceptance, listing announcement, trading live, and healthy liquidity are five separate events.', ar: 'التقديم، والقبول، والإعلان، وتفعيل التداول، وتوفر السيولة خمس مراحل مستقلة تماماً.' },
      { en: 'Poor liquidity after listing can trigger exchange delisting reviews.', ar: 'ضعف السيولة الحاد بعد الإدراج قد يعرض الرمز لمراجعات الشطب من المنصة.' },
      { en: 'Market data aggregators require live verifiable exchange feeds after trading launches.', ar: 'تحتاج مواقع البيانات إلى تدفقات تداول حية من منصات مدعومة بعد بدء التداول.' },
    ],
    relatedGlossaryKeys: ['marketMaking', 'liquidity', 'tradingPair', 'fdv'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.coinbaseExchangeDocs, ACADEMY_SOURCES.uniswapDocs],
  },

  // ---------------- PATH 7 ----------------
  {
    id: 'p7-costs-direct-vs-capital',
    pathId: 'listing-costs-and-timelines',
    order: 1,
    title: {
      en: 'Direct Listing Costs vs. Liquidity Capital & Undisclosed Fees',
      ar: 'التكاليف المباشرة مقابل رأس مال السيولة والرسوم غير المعلنة',
    },
    subtitle: {
      en: 'Structuring realistic listing budgets without falling for fabricated universal fee claims',
      ar: 'تخطيط ميزانية إدراج واقعية دون الاعتماد على أرقام شائعة غير موثقة',
    },
    summary: {
      en: 'Explains why direct sunk expenses (legal memos, smart-contract audits, venue integration/application fees, MM retainers) differ from recoverable liquidity capital, and why top exchanges treat commercial terms confidentially.',
      ar: 'يشرح الفرق بين المصروفات المستهلكة مباشرة (القانونية، والتدقيق الأمني، ورسوم الإدراج) ورأس مال السيولة القابل للاسترداد، ولماذا تحافظ المنصات الكبرى على سرية شروطها التجارية.',
    },
    difficulty: 'founder',
    estimatedMinutes: 8,
    journeyTracks: ['founder'],
    visualDiagramType: 'cost-structure',
    sections: [
      {
        heading: {
          en: '1. Direct Sunk Expenses vs. Recoverable Working Capital',
          ar: '1. المصروفات المباشرة غير المستردة مقابل رأس مال السيولة',
        },
        body: {
          en: 'Projects often miscalculate budgets by lumping everything into one "listing fee" bucket. Smart-contract audits, legal regulatory opinions, exchange technical/listing fees, and third-party market-making service retainers are direct spent costs. By contrast, stablecoin inventory and token reserves placed into order books or AMM pools remain working liquidity capital on the project’s balance sheet (though subject to market/impermanent-loss risk).',
          ar: 'تخلط بعض المشاريع جميع النفقات تحت بند "رسوم الإدراج". في الواقع، تمثل تكاليف التدقيق الأمني، والاستشارات القانونية، ورسوم التكامل، وأتعاب صناع السوق مصروفات مباشرة. أما الأصول المستقرة والرموز المخصصة لدفاتر الأوامر أو مجمّعات DEX فتبقى رأس مال تشغيلياً للسيولة مع بقائها معرضة لتقلبات السوق.',
        },
      },
      {
        heading: {
          en: '2. Why Fees Are Disclosed, Negotiated, or Zero Protocol Fee',
          ar: '2. لماذا تكون الرسوم معلنة أو تفاوضية أو مجانية برمجياً',
        },
        body: {
          en: 'On permissionless DEX protocols, launching a pool has no central listing fee — only blockchain gas costs plus liquidity capital you supply. Among centralized exchanges, some venues explicitly charge $0 for meritorious listings, while others negotiate bespoke commercial packages under NDA. Therefore, ExchangeMatch™ marks unverified commercial schedules strictly as "Not publicly disclosed" and connects to the Listing Cost Calculator so you can separate verified fees from scenario inputs.',
          ar: 'في بروتوكولات DEX المفتوحة، لا توجد رسوم إدراج مركزية بل رسوم غاز البلوكتشين ورأس مال السيولة. أما في المنصات المركزية، فبعضها لا يفرض رسوم إدراج للمشاريع المؤهلة وبعضها يفاوض تحت اتفاقيات سرية. لذلك تميّز ExchangeMatch™ الرسوم غير المعلنة بوضوح وتربطك بحاسبة التكاليف.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Separating Budget Buckets Clearly',
        ar: 'مثال توضيحي: فصل الميزانية بين الإنفاق المباشر والسيولة',
      },
      description: {
        en: 'Note: Illustrative figures only — not a quote. If a team budgets $25,000 for security audit + legal readiness, keeps exchange fee marked "Not verified / User Scenario", and allocates $60,000 in USDT + token liquidity inventory, only the first items represent immediate cash burn.',
        ar: 'ملاحظة: أرقام توضيحية فقط وليست تسعيراً رسمياً. إذا خصص الفريق 25,000$ للتدقيق والمراجعة القانونية، وأبقى رسوم المنصة كمدخل تقديري، وخصص 60,000$ كسيولة في دفاتر الأوامر، فإن المصروف المباشر ينحصر في الشق الأول مع بقاء السيولة أصولاً تشغيلية.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Never combine direct expenses (audit, legal, fees) with recoverable liquidity inventory.', ar: 'افصل دائماً بين المصروفات المباشرة ورأس مال السيولة العامل.' },
      { en: 'Undisclosed fees must never be treated as $0 without primary verification.', ar: 'يجب عدم اعتبار الرسوم غير المعلنة مساوية لصفر دولار دون تأكيد رسمي.' },
      { en: 'Use the ExchangeMatch™ Listing Cost Calculator to model multi-venue scenarios transparently.', ar: 'استخدم حاسبة التكاليف في ExchangeMatch™ لنمذجة السيناريوهات بشفافية.' },
    ],
    relatedGlossaryKeys: ['listingFee', 'marketMaking', 'liquidity'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.coinbaseExchangeDocs, ACADEMY_SOURCES.uniswapDocs],
  },
  {
    id: 'p7-timelines-factors-expectations',
    pathId: 'listing-costs-and-timelines',
    order: 2,
    title: {
      en: 'What Determines Listing Timelines & Realistic Planning',
      ar: 'ما الذي يحدد المدد الزمنية للإدراج والتخطيط الواقعي',
    },
    subtitle: {
      en: 'Preparation delays, compliance queues, security fixes, and custom chain integrations',
      ar: 'عوائق الجاهزية، ومراجعات الامتثال، وإصلاحات الأمان، وتكامل الشبكات الخاصة',
    },
    summary: {
      en: 'Breaks down why no universal listing timeline exists and highlights concrete drivers: project preparedness, asset risk category, standard vs. non-standard blockchain integration, and exchange review backlog.',
      ar: 'يفصّل أسباب عدم وجود جدول زمني موحد للإدراج، ويبرز العوامل الحقيقية: جاهزية الوثائق، وتصنيف الأصل، وتوافق الشبكة القياسية مقابل الشبكات المخصصة، وطابور المراجعة.',
    },
    difficulty: 'founder',
    estimatedMinutes: 8,
    journeyTracks: ['founder'],
    sections: [
      {
        heading: {
          en: '1. Four Real Drivers of Listing Duration',
          ar: '1. أربعة محركات حقيقية لطول مدة الإدراج',
        },
        body: {
          en: 'First, documentation completeness: missing legal opinions or incomplete security remediations halt intake immediately. Second, technical architecture: a standard ERC-20 token on Ethereum integrates far faster than a brand-new custom Layer-1 chain requiring custom wallet node infrastructure. Third, compliance and asset classification: regulated-style assets (RWAs, security-like tokens) face extended legal scrutiny. Fourth, exchange queue volume and discretion — timelines are never fixed SLAs.',
          ar: 'أولاً: اكتمال الوثائق القانونية والأمنية؛ ثانياً: التوافق التقني، إذ يتكامل رمز ERC-20 القياسي أسرع بكثير من شبكة طبقة أولى جديدة تتطلب بناء عقد مخصصة؛ ثالثاً: التكييف التنظيمي للأصل؛ رابعاً: ضغط طلبات المنصة وسلطتها التقديرية.',
        },
      },
      {
        heading: {
          en: '2. Coordinating With Timeline Intelligence',
          ar: '2. التخطيط عبر أداة جداول الإدراج في المنصة',
        },
        body: {
          en: 'Instead of assuming arbitrary 2-week turnarounds, separate internal preparation lead time (audit, legal, tokenomics governance) from external exchange diligence and technical integration phases inside ExchangeMatch™ Timeline Intelligence.',
          ar: 'بدلاً من افتراض مدد تعسفية، افصل بين وقت التحضير الداخلي (التدقيق والقانوني والوثائق) ومراحل الفحص والتكامل الخارجي داخل أداة جداول الإدراج في ExchangeMatch™.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Custom Node vs. Standard ERC-20 Integration',
        ar: 'مثال توضيحي: تكامل شبكة مخصصة مقابل رمز ERC-20 قياسي',
      },
      description: {
        en: 'If an exchange already runs Ethereum node infrastructure, adding a vetted ERC-20 contract focuses mostly on security & compliance review. If a team operates an unsupported sovereign blockchain, exchange wallet engineering must build and test full node monitoring first, substantially extending timelines.',
        ar: 'إذا كانت المنصة تدعم شبكة إيثريوم مسبقاً، يتركز الجهد على التدقيق والامتثال لرمز ERC-20. أما إذا أطلق المشروع شبكة مستقلة غير مدعومة، فيلزم بناء واختبار البنية التحتية للعقد والمحفظة بالكامل مما يطيل المدة بشكل كبير.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Incomplete legal or audit readiness is the #1 controllable cause of application delays.', ar: 'نقص الجاهزية القانونية أو الأمنية هو أبرز سبب يمكن تفاديه لتأخر الطلبات.' },
      { en: 'Unsupported blockchains add node/wallet engineering overhead beyond simple token checks.', ar: 'الشبكات غير المدعومة مسبقاً تضيف أعباءً هندسية لتكامل العقد والمحافظ.' },
      { en: 'Be skeptical of anyone promising guaranteed listing approval dates.', ar: 'احذر من أي جهة تعد بتواريخ موافقة إدراج مضمونة مسبقاً.' },
    ],
    relatedGlossaryKeys: ['dueDiligence', 'verificationStatus', 'suitabilityScore'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.coinbaseExchangeDocs, ACADEMY_SOURCES.fatfVirtualAssets],
  },

  // ---------------- PATH 8 ----------------
  {
    id: 'p8-risks-scams-defenses',
    pathId: 'risks-and-due-diligence',
    order: 1,
    title: {
      en: 'Market, Custody & Fraud Risks: Protecting Users & Token Projects',
      ar: 'مخاطر السوق والوصاية والاحتيال: حماية المستخدمين ومشاريع الرموز',
    },
    subtitle: {
      en: 'Recognizing fake listing brokers, impersonation domains, phishing, wash trading, and concentration risk',
      ar: 'كشف وسطاء الإدراج المزيفين، والمواقع المنتحلة، والتصيد الاحتيالي، والتداول الوهمي، وتركّز الملكية',
    },
    summary: {
      en: 'Covers key industry failure modes: price volatility, thin liquidity, smart-contract exploits, exchange custody/insolvency risk, fake exchange representatives, wallet-drainer phishing, pump-and-dump schemes, wash trading, and regulatory uncertainty.',
      ar: 'يغطي أبرز المخاطر العملية: تقلب الأسعار، وضعف السيولة، وثغرات العقود، وإفلاس المنصات، وانتحال موظفي الإدراج، والتصيد، والتلاعب السعري، والتداول الوهمي، والغموض التنظيمي.',
    },
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    journeyTracks: ['beginner', 'founder'],
    visualDiagramType: 'scam-defense',
    sections: [
      {
        heading: {
          en: '1. Fake Exchanges, Listing Broker Scams & Phishing',
          ar: '1. المنصات الوهمية، وسطاء الإدراج المزيفون، والتصيد الاحتيالي',
        },
        body: {
          en: 'Founders frequently receive unsolicited Telegram or email messages claiming to represent "fast-track Tier-1 listing desks" demanding upfront stablecoins to secure approval. Legitimate major exchanges publish official portal submission forms and NEVER accept informal Telegram side-payments to bypass compliance. Likewise, users face lookalike phishing URLs and malicious smart-contract approval prompts designed to drain non-custodial wallets.',
          ar: 'يتلقى المؤسسون كثيراً رسائل بريدية أو عبر تيليجرام تدعي تمثيل مكاتب إدراج سريعة وتطلب تحويلات مسبقة للقبول. المنصات الموثوقة لا تقبل مدفوعات جانبية غير رسمية لتجاوز الامتثال، بل تستخدم بوابات تقديم رسمية موثقة. كما يتعرض الأفراد لروابط تصيد تحاكي المواقع الأصلية وتوقيعات عقود خبيثة.',
        },
      },
      {
        heading: {
          en: '2. Wash Trading, Pump-and-Dump & Concentration Risk',
          ar: '2. التداول الوهمي، التلاعب السعري، ومخاطر تركّز التوزيع',
        },
        body: {
          en: 'Wash trading manufactures fake volume between colluding wallets to lure participants into illiquid tokens. Pump-and-dump schemes coordinate hype bursts to exit insider allocations onto retail buyers. High token concentration (a handful of wallets holding most circulating supply) poses severe sudden crash and governance capture risk.',
          ar: 'يصنع التداول الوهمي أحجام تداول زائفة لإيهام المتعاملين بوجود سيولة. أما مخططات الرفع والتصريف فتنسق دعاية مكثفة لتصريف حصص المطلعين على المشترين الجدد. كما يمثل تركّز معظم العرض لدى محافظ قليلة خطراً حاداً على استقرار السوق.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Spotting an Impersonation Listing Email',
        ar: 'مثال توضيحي: اكتشاف رسالة انتحال تدّعي الإدراج السريع',
      },
      description: {
        en: 'Red flags: sender domain uses subtle typos (e.g., "-listings-desk.com" instead of the exchange’s official verified root domain), pressures for a 24-hour USDT deposit without formal corporate KYB, and refuses verification via the exchange’s official public verification directory.',
        ar: 'علامات الخطر: نطاق بريد إلكتروني مقلد ينتحل اسم المنصة، والضغط لتحويل USDT خلال 24 ساعة قبل أي فحص KYB رسمي، ورفض التحقق عبر صفحة التحقق الرسمية في موقع المنصة الحقيقي.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Verify every exchange listing contact via the exchange’s official root website and verification directory.', ar: 'تحقق من أي جهة تدّعي تمثيل منصة عبر موقعها الرسمي وأداة التحقق الخاصة بها فقط.' },
      { en: 'Never sign unfamiliar wallet contract approvals or share seed phrases.', ar: 'لا توقّع تفويضات عقود ذكية غير مفهومة ولا تشارك عبارة الاسترداد مطلقاً.' },
      { en: 'This Academy provides neutral education — never investment, legal, or tax advice.', ar: 'تقدم الأكاديمية محتوى تعليمياً محايداً ولا تمثل نصيحة استثمارية أو قانونية أو ضريبية.' },
    ],
    relatedGlossaryKeys: ['washTrading', 'privateKeySeed', 'dueDiligence'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.fatfVirtualAssets, ACADEMY_SOURCES.openzeppelinStandards],
  },
  {
    id: 'p8-due-diligence-checklists',
    pathId: 'risks-and-due-diligence',
    order: 2,
    title: {
      en: 'Practical Due Diligence Checklists for Traders & Token Teams',
      ar: 'قوائم العناية الواجبة العملية للمستخدمين وفرق المشاريع',
    },
    subtitle: {
      en: 'Structured verification steps before depositing funds, integrating tokens, or paying service providers',
      ar: 'خطوات تحقق عملية قبل إيداع الأموال أو اختيار المنصات أو التعاقد مع أي طرف ثالث',
    },
    summary: {
      en: 'Provides actionable verification checklists for evaluating exchanges (ownership, Proof of Reserves, licenses, withdrawal history) and tokens/providers (contract ownership, unlock schedule, official communication channels).',
      ar: 'يقدم قوائم فحص منظمة لتقييم منصات التداول (الهيكل القانوني، وإثبات الاحتياطيات، والتراخيص، وتاريخ السحب) وتقييم الرموز ومزودي الخدمات.',
    },
    difficulty: 'intermediate',
    estimatedMinutes: 8,
    journeyTracks: ['beginner', 'founder'],
    sections: [
      {
        heading: {
          en: '1. Five-Point Exchange Due Diligence Checklist',
          ar: '1. قائمة الفحص الخماسية لأي منصة تداول',
        },
        body: {
          en: 'Before trusting any platform: (1) Confirm corporate entity name, jurisdiction, and explicit regulatory licenses; (2) Check ExchangeMatch™ Data Confidence & Verification Provenance; (3) Inspect real order-book spread and ±2% depth rather than headline volume; (4) Verify withdrawal track record and security features (2FA/allowlists/PoR); (5) Confirm the exact domain TLS certificate and official status pages.',
          ar: 'قبل التعامل مع أي منصة: (1) تحقق من الكيان القانوني والتراخيص المعلنة في بلدك؛ (2) راجع مستوى الثقة ومصادر التوثيق في ExchangeMatch™؛ (3) افحص العمق وفارق السعر الفعلي؛ (4) راجع سجل السحوبات وضوابط الأمان؛ (5) تأكد من النطاق الرسمي للموقع.',
        },
      },
      {
        heading: {
          en: '2. Five-Point Project & Counterparty Due Diligence Checklist',
          ar: '2. قائمة الفحص لمشاريع الرموز ومقدمي الخدمات',
        },
        body: {
          en: 'Inspect verified smart-contract code for hidden tax/pause/mint functions, confirm token holder distribution via block explorers, read vesting unlock cliffs, confirm independent security audit scope (which commit hash was audited vs. deployed), and require formal corporate agreements before engaging market makers or advisors.',
          ar: 'افحص الشيفرة الموثقة للعقد بحثاً عن دوال سك أو تجميد مخفية، وراجع توزيع المحافظ الحاملة، وجداول فك الحظر، ونطاق التدقيق الأمني الفعلي، وأبرم عقوداً قانونية رسمية قبل التعاقد مع أي صانع سوق أو مستشار.',
        },
      },
    ],
    practicalExample: {
      title: {
        en: 'Illustrative Example: Matching Audit Commit Hash to Deployed Contract',
        ar: 'مثال توضيحي: مطابقة تقرير التدقيق الأمني مع العقد المنشور فعلياً',
      },
      description: {
        en: 'Some questionable projects publish an audit PDF covering an early draft contract, then deploy modified code to mainnet. Checking that the audited contract address or commit hash matches the live block-explorer code takes two minutes and prevents blind reliance on badges.',
        ar: 'تنشر بعض الجهات تقرير تدقيق أمني لنسخة أولية من الكود ثم تنشر نسخة معدّلة على الشبكة الرئيسية. التحقق من تطابق معرّف العقد أو الإصدار المدقق مع الكود المنشور يحمي من الاعتماد الأعمى على الشارات.',
      },
      isIllustrativeOnly: true,
    },
    keyTakeaways: [
      { en: 'Verify corporate identity, regulatory status, real depth, and security provenance before onboarding.', ar: 'تحقق دائماً من الهوية القانونية والتراخيص والعمق الفعلي ومصادر التوثيق.' },
      { en: 'Check deployed contract permissions and audit scope — never rely solely on PDF badges.', ar: 'راجع صلاحيات العقد المنشور ونطاق التدقيق الفعلي ولا تكتفِ بالشعارات.' },
      { en: 'ExchangeMatch™ offers evidence governance, but users retain full responsibility for final diligence.', ar: 'توفر ExchangeMatch™ أدوات التوثيق، ويبقى المستخدم مسؤولاً عن التحقق النهائي واتخاذ القرار.' },
    ],
    relatedGlossaryKeys: ['dataConfidence', 'verificationStatus', 'dueDiligence'],
    editorialOwner: 'ExchangeMatch Curriculum Editorial Board',
    lastReviewedAt: '2026-12-14',
    reviewCycleDays: 90,
    needsPeriodicReview: false,
    sources: [ACADEMY_SOURCES.nistBlockchain, ACADEMY_SOURCES.esmaMica],
  },
];

export const ACADEMY_GUIDED_JOURNEYS: AcademyGuidedJourney[] = [
  {
    id: 'beginner',
    title: {
      en: 'Path A — Crypto Beginner Journey',
      ar: 'المسار أ — رحلة المبتدئ في العملات المشفرة',
    },
    subtitle: {
      en: 'An 8-step guided sequence from "What is Money & Crypto?" to evaluating real trading venues safely.',
      ar: 'تسلسل تعليمي من 8 خطوات يبدأ من مفهوم المال والعملات المشفرة حتى تقييم منصات التداول بأمان.',
    },
    targetAudience: {
      en: 'Newcomers, analysts, and team members building foundational literacy',
      ar: 'المبتدئون والمحللون وأعضاء الفرق الباحثون عن أساس معرفي متين',
    },
    outcomeSummary: {
      en: 'Master coins vs. tokens, wallet custody, order books vs. AMMs, CoinMarketCap vs. exchanges, and scam defense — then explore real venues in Exchange Explorer.',
      ar: 'أتقن الفرق بين العملات والرموز، وحفظ المحافظ، ودفاتر الأوامر، ومجمّعات البيانات، والوقاية من الاحتيال — ثم استكشف المنصات الفعلية.',
    },
    steps: [
      { stepNumber: 1, lessonId: 'p1-money-currency-crypto', pathId: 'money-and-crypto', goal: { en: 'Understand money, fiat vs. digital banking vs. crypto', ar: 'فهم المال والعملات التقليدية والمشفرة' } },
      { stepNumber: 2, lessonId: 'p1-coins-tokens-taxonomy', pathId: 'money-and-crypto', goal: { en: 'Differentiate native coins, ERC-20/SPL tokens, stablecoins & NFTs', ar: 'التمييز بين العملة الأصلية والرموز والمستقرة وNFT' } },
      { stepNumber: 3, lessonId: 'p2-networks-keys-wallets', pathId: 'blockchain-and-wallets', goal: { en: 'Learn public addresses, private keys & seed phrase safety', ar: 'تعلّم العناوين العامة والمفاتيح وعبارات الاسترداد' } },
      { stepNumber: 4, lessonId: 'p2-custody-gas-transfer-risks', pathId: 'blockchain-and-wallets', goal: { en: 'Compare wallet custody models, gas fees & network mistakes', ar: 'مقارنة المحافظ ورسوم الغاز وتفادي أخطاء التحويل' } },
      { stepNumber: 5, lessonId: 'p3-exchanges-orderbooks-pairs', pathId: 'crypto-exchanges', goal: { en: 'See how trading pairs, order books & spreads work', ar: 'فهم أزواج التداول ودفاتر الأوامر وفارق السعر' } },
      { stepNumber: 6, lessonId: 'p4-cex-vs-dex-architecture', pathId: 'cex-vs-dex', goal: { en: 'Compare centralized exchanges vs. decentralized AMMs objectively', ar: 'مقارنة المنصات المركزية واللامركزية بموضوعية' } },
      { stepNumber: 7, lessonId: 'p5-platform-boundaries', pathId: 'exchanges-vs-other-platforms', goal: { en: 'Separate exchanges from CoinMarketCap, wallets & brokers', ar: 'فصل المنصات عن مواقع البيانات والمحافظ والوسطاء' } },
      { stepNumber: 8, lessonId: 'p8-risks-scams-defenses', pathId: 'risks-and-due-diligence', goal: { en: 'Spot phishing, fake exchanges, wash trading & core risks', ar: 'اكتشاف التصيد والمنصات الوهمية والتداول الوهمي' } },
    ],
    ctaLabel: {
      en: 'Explore Real Venues in Exchange Explorer',
      ar: 'استكشف المنصات الفعلية في مستكشف المنصات',
    },
    ctaTarget: 'explorer',
  },
  {
    id: 'founder',
    title: {
      en: 'Path B — Crypto Project Founder Journey',
      ar: 'المسار ب — رحلة مؤسس مشروع العملات المشفرة',
    },
    subtitle: {
      en: 'A 10-step strategic sequence covering token design, compliance readiness, CEX vs. DEX fit, costs, timelines, and anti-scam diligence.',
      ar: 'تسلسل استراتيجي من 10 خطوات يشمل تصميم الرمز، والامتثال، والمفاضلة بين CEX وDEX، والتكاليف، والمدد، والوقاية من الاحتيال.',
    },
    targetAudience: {
      en: 'Founders, token economists, listing leads, and advisory teams',
      ar: 'المؤسسون، وخبراء اقتصاديات الرموز، ومسؤولو الإدراج والفرق الاستشارية',
    },
    outcomeSummary: {
      en: 'Separate token deployment from exchange acceptance, prepare legal/audit/liquidity readiness, avoid fake listing brokers, and launch your personalized venue matching assessment.',
      ar: 'افصل بين نشر الرمز وقبول الإدراج، وأعدّ الجاهزية القانونية والأمنية والسيولة، وتجنب وسطاء الاحتيال، ثم ابدأ تقييم اختيار المنصة.',
    },
    steps: [
      { stepNumber: 1, lessonId: 'p1-coins-tokens-taxonomy', pathId: 'money-and-crypto', goal: { en: 'Confirm coin vs. token classification & utility/governance structure', ar: 'تأكيد تصنيف العملة مقابل الرمز وهيكل المنفعة' } },
      { stepNumber: 2, lessonId: 'p3-liquidity-depth-custody-reg', pathId: 'crypto-exchanges', goal: { en: 'Understand liquidity depth vs. volume & regulatory expectations', ar: 'فهم عمق السيولة والتنظيم التعددي للمنصات' } },
      { stepNumber: 3, lessonId: 'p4-cex-vs-dex-architecture', pathId: 'cex-vs-dex', goal: { en: 'Compare CEX curation vs. DEX permissionless pool trade-offs', ar: 'مقارنة شروط إدراج CEX مع مجمّعات DEX' } },
      { stepNumber: 4, lessonId: 'p5-platform-boundaries', pathId: 'exchanges-vs-other-platforms', goal: { en: 'Separate data indexers (CMC/CG) from actual trading venues', ar: 'فصل مجمّعات البيانات عن منصات التداول الحقيقية' } },
      { stepNumber: 5, lessonId: 'p6-token-creation-to-readiness', pathId: 'token-launches-and-listings', goal: { en: 'Sequence contract deployment, verification, audit & legal review', ar: 'ترتيب نشر العقد وتوثيقه وتدقيقه ومراجعته قانونياً' } },
      { stepNumber: 6, lessonId: 'p6-application-listing-liquidity-monitoring', pathId: 'token-launches-and-listings', goal: { en: 'Master application, activation, market making & post-launch ops', ar: 'إدارة التقديم والتفعيل وصناعة السوق وما بعد الإطلاق' } },
      { stepNumber: 7, lessonId: 'p7-costs-direct-vs-capital', pathId: 'listing-costs-and-timelines', goal: { en: 'Budget direct costs vs. recoverable liquidity capital', ar: 'تصنيف الميزانية بين الإنفاق المباشر ورأس مال السيولة' } },
      { stepNumber: 8, lessonId: 'p7-timelines-factors-expectations', pathId: 'listing-costs-and-timelines', goal: { en: 'Plan realistic timelines across legal, chain & queue drivers', ar: 'تقدير المدد الواقعية بناءً على القانون والشبكة' } },
      { stepNumber: 9, lessonId: 'p8-risks-scams-defenses', pathId: 'risks-and-due-diligence', goal: { en: 'Defend treasury against fake listing agents & impersonation', ar: 'حماية المشروع من وسطاء الإدراج المزيفين والاحتيال' } },
      { stepNumber: 10, lessonId: 'p8-due-diligence-checklists', pathId: 'risks-and-due-diligence', goal: { en: 'Verify exchange fit & third-party agreements before applying', ar: 'تطبيق قوائم الفحص قبل التقديم الرسمي للمنصات' } },
    ],
    ctaLabel: {
      en: 'Ready to explore listing opportunities?',
      ar: 'هل أنت مستعد لاستكشاف فرص إدراج مشروعك؟',
    },
    ctaTarget: 'find-exchange',
  },
];

export const CEX_DEX_MATRIX_ROWS: CexDexComparisonRow[] = [
  {
    dimensionId: 'custody',
    dimension: { en: 'Asset Custody', ar: 'وصاية وحفظ الأصول' },
    cexDetail: {
      en: 'Custodial: exchange secures deposited assets in pooled hot/cold wallets under corporate control.',
      ar: 'وصائية: تحتفظ المنصة بأصول المستخدمين في محافظها وتتحكم بمفاتيحها.',
    },
    dexDetail: {
      en: 'Non-custodial: users retain private keys in self-custody wallets until smart-contract settlement.',
      ar: 'غير وصائية: يحتفظ المستخدم بمفاتيحه الخاصة في محفظته وتُسوى الصفقات مباشرة.',
    },
    neutralTradeoffNote: {
      en: 'CEX offers password recovery and support; DEX removes third-party insolvency exposure.',
      ar: 'CEX توفر دعماً واستعادة حساب؛ وDEX تزيل مخاطر إفلاس الوسيط.',
    },
  },
  {
    dimensionId: 'access-kyc',
    dimension: { en: 'Access & KYC / Compliance', ar: 'الوصول والتحقق من الهوية (KYC)' },
    cexDetail: {
      en: 'Requires account registration, identity verification (KYC/KYB), and regional eligibility checks.',
      ar: 'تتطلب تسجيل حساب وتوثيق الهوية (KYC) وتخضع للقيود الجغرافية والتنظيمية.',
    },
    dexDetail: {
      en: 'Wallet-based open smart contract access without central KYC registration (frontends may restrict sanctioned regions).',
      ar: 'وصول مباشر بالمحفظة دون تسجيل مركزي (مع احتمال حظر واجهات الويب لمناطق خاضعة للعقوبات).',
    },
    neutralTradeoffNote: {
      en: 'CEX supports regulated institutions needing KYB; DEX prioritizes permissionless technical access.',
      ar: 'CEX تلائم المؤسسات المقيدة بالامتثال؛ وDEX تعطي أولوية للوصول البرمجي المفتوح.',
    },
  },
  {
    dimensionId: 'mechanism',
    dimension: { en: 'Trading Mechanism', ar: 'آلية التداول والمطابقة' },
    cexDetail: {
      en: 'Off-chain Central Limit Order Book (CLOB) matching high-frequency limit and market orders.',
      ar: 'دفتر أوامر مركزي خارج السلسلة (CLOB) لمطابقة أوامر الحد والسوق بسرعة عالية.',
    },
    dexDetail: {
      en: 'On-chain Automated Market Maker (AMM) liquidity pools or on-chain order-book app-chains.',
      ar: 'صناع سوق آليون (AMM) ومجمّعات سيولة على السلسلة أو دفاتر أوامر لامركزية.',
    },
    neutralTradeoffNote: {
      en: 'CLOB supports institutional FIX/REST speed; AMMs enable passive pool liquidity without active quoting.',
      ar: 'CLOB تناسب التداول المؤسسي السريع؛ وAMM تتيح مجمّعات سيولة مستمرة برمجياً.',
    },
  },
  {
    dimensionId: 'listing',
    dimension: { en: 'Token Listing Model', ar: 'نموذج إدراج الرموز' },
    cexDetail: {
      en: 'Curated & discretionary: formal application, legal review, audits, KYB, and exchange approval required.',
      ar: 'انتقائي وخاضع للموافقة: يتطلب طلباً رسمياً وتدقيقاً أمنياً ومراجعة قانونية وKYB.',
    },
    dexDetail: {
      en: 'Largely permissionless: projects can deploy liquidity pools directly on-chain (except curated aggregator UIs).',
      ar: 'مفتوح غالباً دون إذن: يمكن لأي مطور إنشاء مجمّع سيولة على البلوكتشين مباشرة.',
    },
    neutralTradeoffNote: {
      en: 'DEX availability does not imply vetting or liquidity; CEX vetting improves trust at higher entry barriers.',
      ar: 'الإتاحة على DEX لا تعني التحقق أو السيولة؛ بينما يرفع تدقيق CEX حاجز الدخول.',
    },
  },
  {
    dimensionId: 'fiat',
    dimension: { en: 'Fiat On/Off-Ramps', ar: 'قنوات العملات التقليدية (Fiat)' },
    cexDetail: {
      en: 'Frequently integrated with bank wires, SEPA, ACH, or cards depending on license scope.',
      ar: 'غالباً ما تدعم التحويلات البنكية والبطاقات وفق نطاق التراخيص المحلية.',
    },
    dexDetail: {
      en: 'Crypto-to-crypto only natively; fiat conversion relies on external third-party on-ramp providers.',
      ar: 'تداول أصل مشفر مقابل آخر فقط؛ ويتطلب النقد التقليدي مزودي خدمة خارجيين.',
    },
    neutralTradeoffNote: {
      en: 'Beginners starting with fiat currency usually onboard through licensed CEXs or brokers first.',
      ar: 'يبدأ الداخلون بالعملات التقليدية عادةً عبر منصات مرخصة أو وسطاء قبل استخدام DEX.',
    },
  },
  {
    dimensionId: 'costs',
    dimension: { en: 'Cost & Fee Architecture', ar: 'هيكلة التكاليف والرسوم' },
    cexDetail: {
      en: 'Maker/taker trading fees (bps), possible withdrawal fees, plus bespoke or undisclosed listing/MM terms.',
      ar: 'رسوم صانع/آخذ للصفقة ورسوم سحب، مع تكاليف إدراج أو صناعة سوق قد تكون غير معلنة.',
    },
    dexDetail: {
      en: '$0 protocol listing fee, swap pool LP fees (e.g. 0.05%–1%), plus per-transaction blockchain gas fees.',
      ar: 'رسوم إدراج برمجية صفرية، مع رسوم مجمّع السيولة ورسوم غاز الشبكة لكل معاملة.',
    },
    neutralTradeoffNote: {
      en: 'Gas costs on congested L1 chains can outweigh percentage fees on small DEX trades.',
      ar: 'قد تتجاوز رسوم الغاز في الشبكات المزدحمة قيمة العمولات المئوية في الصفقات الصغيرة.',
    },
  },
  {
    dimensionId: 'security',
    dimension: { en: 'Primary Security Risks', ar: 'المخاطر الأمنية الأساسية' },
    cexDetail: {
      en: 'Counterparty custody insolvency, account takeover, withdrawal halts, and internal operational failures.',
      ar: 'إفلاس الجهة الحافظة، واختراق الحسابات، وتعليق السحوبات، والأخطاء التشغيلية.',
    },
    dexDetail: {
      en: 'Smart contract exploits, front-end DNS hijacks, MEV/sandwich attacks, and irreversible user signing errors.',
      ar: 'ثغرات العقود الذكية، واختطاف الواجهة، واستخراج MEV، وأخطاء التوقيع غير القابلة للاسترداد.',
    },
    neutralTradeoffNote: {
      en: 'Both models involve distinct security responsibilities; neither eliminates operational risk.',
      ar: 'يفرض كلا النموذجين مسؤوليات أمنية مختلفة ولا يلغي أحدهما المخاطر بالكامل.',
    },
  },
];

export const TOKEN_LAUNCH_STAGES: TokenLaunchStage[] = [
  {
    stageNumber: 1,
    id: 'stage-concept-tokenomics',
    title: { en: '1. Project Concept & Tokenomics Design', ar: '1. تعريف المشروع وتصميم اقتصاديات الرمز' },
    requirementType: 'mandatory',
    dependsOnStageIds: [],
    whatHappens: {
      en: 'Define product utility, total supply, emissions, team/investor vesting cliffs, and whether a token is genuinely needed.',
      ar: 'تحديد المنفعة الفعلية للمنتج، وإجمالي العرض، وجداول الاستحقاق، وما إذا كان المشروع يحتاج رمزاً أصلاً.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'A whitepaper or tokenomics sheet does not create legal compliance or exchange eligibility.',
      ar: 'الورقة البيضاء وجدول التوزيع لا يمنحان التوافق القانوني أو أهلية الإدراج.',
    },
  },
  {
    stageNumber: 2,
    id: 'stage-network-standard',
    title: { en: '2. Network & Token Standard Selection', ar: '2. اختيار شبكة البلوكتشين والمعيار التقني' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-concept-tokenomics'],
    whatHappens: {
      en: 'Choose host chain(s) and technical standard (e.g., ERC-20, SPL, BEP-20) matching target exchange infrastructure.',
      ar: 'اختيار الشبكة المضيفة والمعيار التقني المتوافقين مع بنية المنصات المستهدفة.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Deploying on a widely supported chain like Ethereum does not guarantee CEX acceptance.',
      ar: 'الاختيار التقني لشبكة مشهورة مثل إيثريوم لا يضمن قبول الإدراج في المنصات.',
    },
  },
  {
    stageNumber: 3,
    id: 'stage-deploy-verify',
    title: { en: '3. Smart Contract Deployment & Verification', ar: '3. نشر العقد الذكي وتوثيقه على المستكشف' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-network-standard'],
    whatHappens: {
      en: 'Deploy contract to mainnet, publish immutable source code on block explorers, and lock admin/multisig controls.',
      ar: 'نشر العقد على الشبكة الرئيسية، وتوثيق الشيفرة المصدرية، وتطبيق محافظ التوقيع المتعدد.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Creating a token on-chain does NOT create any market price, exchange listing, or liquidity.',
      ar: 'إنشاء الرمز على السلسلة لا ينشئ سعراً سوقياً أو إدراجاً في أي منصة أو سيولة.',
    },
  },
  {
    stageNumber: 4,
    id: 'stage-audit-legal',
    title: { en: '4. Security Audit & Jurisdictional Legal Review', ar: '4. التدقيق الأمني المستقل والمراجعة القانونية' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-deploy-verify'],
    whatHappens: {
      en: 'Independent security firm audits deployed commit; counsel produces non-security / regulatory classification memo.',
      ar: 'إجراء تدقيق أمني مستقل للعقد الموثق، وإصدار مذكرة قانونية حول التصنيف التنظيمي.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Audits reduce code bug risk but do not audit business ethics or guarantee regulatory clearance everywhere.',
      ar: 'التدقيق الأمني يفحص الكود البرمجي فقط ولا يضمن السلامة التجارية أو القبول التنظيمي في كل دولة.',
    },
  },
  {
    stageNumber: 5,
    id: 'stage-docs-readiness',
    title: { en: '5. Listing Package & KYB Readiness', ar: '5. إعداد ملف الإدراج وجاهزية KYB' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-audit-legal'],
    whatHappens: {
      en: 'Compile corporate incorporation docs, founder KYB dossiers, circulating supply proofs, and live technical docs.',
      ar: 'تجميع وثائق الشركة، وهويات المؤسسين، وإثباتات العرض المتداول، والوثائق الفنية.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Preparing an application packet does not open exchange communications unless submitted via verified portals.',
      ar: 'تجهيز الملف لا يبدأ المراجعة الفعلية ما لم يُرفع عبر القنوات الرسمية للمنصة.',
    },
  },
  {
    stageNumber: 6,
    id: 'stage-venue-match-apply',
    title: { en: '6. Venue Shortlisting & Formal Applications', ar: '6. تقييم المنصات الملائمة والتقديم الرسمي' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-docs-readiness'],
    whatHappens: {
      en: 'Screen venues deterministically for chain, stage, custody, and jurisdiction fit; apply via official portals.',
      ar: 'فرز المنصات المناسبة تقنياً ومرحلياً وتقديم الطلبات عبر بوابات المنصات الرسمية فقط.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Applying does not imply review priority or acceptance — many venues reject over 90% of submissions.',
      ar: 'تقديم الطلب لا يضمن القبول أو سرعة الرد، فمعظم المنصات الكبرى ترفض نسبة مرتفعة من الطلبات.',
    },
  },
  {
    stageNumber: 7,
    id: 'stage-dd-commercial',
    title: { en: '7. Exchange Due Diligence & Commercial Terms', ar: '7. العناية الواجبة للمنصة والاتفاقية التجارية' },
    requirementType: 'conditional',
    dependsOnStageIds: ['stage-venue-match-apply'],
    whatHappens: {
      en: 'For CEXs: respond to compliance follow-ups, agree on pairs/schedules, and sign formal listing agreements.',
      ar: 'للمنصات المركزية: استكمال استفسارات الامتثال والاتفاق على أزواج التداول وتوقيع العقود الرسمية.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Permissionless DEX pools skip formal exchange approval, making self-audit and community trust even more critical.',
      ar: 'تتجاوز مجمّعات DEX هذه الخطوة لعدم وجود موافقة مركزية، مما يضاعف أهمية الشفافية الذاتية.',
    },
  },
  {
    stageNumber: 8,
    id: 'stage-integration-activation',
    title: { en: '8. Technical Integration & Pair Activation', ar: '8. التكامل الهندسي وتفعيل زوج التداول' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-dd-commercial'],
    whatHappens: {
      en: 'Configure custody wallets, test deposits/withdrawals, announce schedule, and open live order-book matching.',
      ar: 'تهيئة محافظ الحفظ، واختبار الإيداع والسحب، وجدولة الإعلان، وفتح دفتر الأوامر للتداول.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Activating a trading pair does NOT create tight spreads, depth, or real buyer demand.',
      ar: 'تفعيل زوج التداول لا يولّد عمقاً سوقياً أو طلباً شرائياً من تلقاء نفسه.',
    },
  },
  {
    stageNumber: 9,
    id: 'stage-liquidity-mm',
    title: { en: '9. Liquidity Provisioning & Market Depth', ar: '9. توفير السيولة وتنسيق صناعة السوق' },
    requirementType: 'mandatory',
    dependsOnStageIds: ['stage-integration-activation'],
    whatHappens: {
      en: 'Deploy legitimate inventory into DEX pools or authorize regulated/transparent market makers to keep spreads healthy.',
      ar: 'تزويد المجمّعات بسيولة فعلية أو تنسيق صناعة سوق شفافة للحفاظ على فروق أسعار صحية.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Market makers provide liquidity and spreads — legitimate market makers do NOT promise artificial price pumps.',
      ar: 'صانع السوق يوفر السيولة والعمق، ولا يعد أي صانع سوق موثوق برفع السعر اصطناعياً.',
    },
  },
  {
    stageNumber: 10,
    id: 'stage-aggregators-monitoring',
    title: { en: '10. Market Data Aggregators & Post-Launch Monitoring', ar: '10. تغطية مجمّعات البيانات والمتابعة المستمرة' },
    requirementType: 'optional',
    dependsOnStageIds: ['stage-liquidity-mm'],
    whatHappens: {
      en: 'Submit verified exchange feeds to CoinMarketCap / CoinGecko; maintain circulating-supply APIs and exchange uptime compliance.',
      ar: 'تقديم بيانات التداول الحية لمواقع التتبع مثل CoinMarketCap ومراقبة الالتزام المستمر بمعايير المنصة.',
    },
    whatDoesNotHappenAutomatically: {
      en: 'Aggregator coverage tracks markets — it is an informational endpoint, not an investment endorsement.',
      ar: 'الظهور في مجمّعات البيانات يعرض الأرقام للجمهور ولا يعد تزكية استثمارية للمشروع.',
    },
  },
];

export const LISTING_READINESS_ITEMS: ListingReadinessCheckItem[] = [
  {
    id: 'chk-legal-entity',
    category: 'legal',
    title: { en: 'Incorporated Legal Entity & Jurisdictional Structure', ar: 'كيان قانوني مؤسس وهيكل ولاية قضائية واضح' },
    description: { en: 'Active corporate registration matching KYC/KYB signatories.', ar: 'سجل شركات سارٍ يطابق بيانات المفوضين بالتوقيع.' },
    whyExchangesAsk: { en: 'Regulated exchanges cannot sign agreements or clear compliance with anonymous groups.', ar: 'لا تبرم المنصات المنظمة اتفاقيات إدراج مع جهات مجهولة.' },
    recommendedEvidence: { en: 'Certificate of Incorporation, Director Register, Legal Opinion Letter.', ar: 'شهادة التأسيس، وسجل المديرين، ومذكرة الرأي القانوني.' },
  },
  {
    id: 'chk-legal-opinion',
    category: 'legal',
    title: { en: 'Qualified Jurisdictional Legal Memorandum', ar: 'مذكرة قانونية لتصنيف الرمز المميز' },
    description: { en: 'Written legal assessment evaluating token classification across target regions.', ar: 'تقييم قانوني مكتوب يحدد التكييف التنظيمي للرمز في الأسواق المستهدفة.' },
    whyExchangesAsk: { en: 'Exchanges mitigate unauthorized security or regulated-instrument exposure.', ar: 'لتفادي إدراج أصول مصنفة كأوراق مالية غير مرخصة.' },
    recommendedEvidence: { en: 'Signed legal memo from specialized digital-asset counsel.', ar: 'مذكرة قانونية موقعة من مكتب محاماة متخصص.' },
  },
  {
    id: 'chk-contract-deployed',
    category: 'technical',
    title: { en: 'Verified Mainnet Smart Contract & Standard Compliance', ar: 'عقد ذكي منشور وموثق على الشبكة الرئيسية' },
    description: { en: 'Token contract deployed and source-verified on canonical block explorer.', ar: 'نشر العقد وتوثيق الشيفرة المصدرية على مستكشف الكتل الرسمي.' },
    whyExchangesAsk: { en: 'Prevents hidden backdoors and lets integration engineers inspect exact decimals/hooks.', ar: 'يمنع الثغرات المخفية ويتيح التحقق من دقة المعاملات.' },
    recommendedEvidence: { en: 'Verified explorer URL + deterministic multisig admin setup.', ar: 'رابط مستكشف الكتل الموثق + حوكمة التوقيع المتعدد.' },
  },
  {
    id: 'chk-chain-compatibility',
    category: 'technical',
    title: { en: 'Blockchain Network Compatibility Check', ar: 'التحقق من توافق شبكة البلوكتشين' },
    description: { en: 'Confirm your chain and token standard match shortlisted venues.', ar: 'التأكد من دعم المنصات المستهدفة لشبكة مشروعك ومعيار رمزه.' },
    whyExchangesAsk: { en: 'Unsupported blockchains add major wallet node engineering delays.', ar: 'الشبكات غير المدعومة تتطلب أعمال هندسة محافظ إضافية قد تؤخر الإدراج.' },
    recommendedEvidence: { en: 'Chain RPC health documentation + ExchangeMatch suitability review.', ar: 'توثيق نقاط اتصال الشبكة ومراجعة التوافق في ExchangeMatch.' },
  },
  {
    id: 'chk-security-audit',
    category: 'security',
    title: { en: 'Independent Smart Contract Security Audit', ar: 'تدقيق أمني مستقل للعقد الذكي' },
    description: { en: 'Third-party audit report confirming zero unresolved critical/high flaws.', ar: 'تقرير تدقيق من جهة أمنية مستقلة يؤكد معالجة الثغرات الحرجة والعالية.' },
    whyExchangesAsk: { en: 'Protects exchange custody infrastructure and users from exploit drains.', ar: 'يحمي البنية الحفظية للمنصة والمستخدمين من الاختراقات.' },
    recommendedEvidence: { en: 'Public audit PDF matching exact deployed contract commit hash.', ar: 'تقرير التدقيق العام المطابق تماماً لمعرّف الكود المنشور.' },
  },
  {
    id: 'chk-tokenomics-vesting',
    category: 'tokenomics',
    title: { en: 'Transparent Tokenomics & On-Chain Vesting Locks', ar: 'اقتصاديات رمز شفافة وعقود استحقاق مقفلة على السلسلة' },
    description: { en: 'Clear allocation table, circulating vs. total supply API, and verifiable timelocks.', ar: 'جدول توزيع واضح، وواجهة برمجية للعرض المتداول، وأقفال زمنية قابلة للتحقق.' },
    whyExchangesAsk: { en: 'Prevents sudden unannounced insider supply dumps post-listing.', ar: 'يمنع تصريف الحصص المفاجئ غير المعلن بعد بدء التداول.' },
    recommendedEvidence: { en: 'Circulating supply endpoint + audited vesting locker addresses.', ar: 'رابط API للعرض المتداول وعناوين عقود قفل الحصص.' },
  },
  {
    id: 'chk-liquidity-plan',
    category: 'liquidity',
    title: { en: 'Committed Liquidity Inventory & Market-Making Plan', ar: 'خطة السيولة ورأس المال المخصص لصناعة السوق' },
    description: { en: 'Dedicated stablecoin/token inventory and transparent liquidity strategy.', ar: 'تخصيص مخزون عملات مستقرة ورموز مع خطة سيولة واضحة وموثوقة.' },
    whyExchangesAsk: { en: 'Empty books with wide spreads quickly fail exchange volume/health monitoring.', ar: 'دفاتر الأوامر الضعيفة تفشل في معايير الاستمرارية لدى المنصات.' },
    recommendedEvidence: { en: 'Ring-fenced treasury budget separating direct costs vs. MM capital.', ar: 'ميزانية خزينة واضحة تفصل الإنفاق المباشر عن رأس مال السيولة.' },
  },
  {
    id: 'chk-website-docs',
    category: 'documentation',
    title: { en: 'Technical Whitepaper, API Docs & Official Domain Security', ar: 'الورقة البيضاء والوثائق التقنية وأمان النطاق الرسمي' },
    description: { en: 'Accurate technical docs, public team/governance info, and authentic SSL domain.', ar: 'وثائق دقيقة ومعلومات حوكمة واضحة ونطاق رسمي موثق.' },
    whyExchangesAsk: { en: 'Verifies legitimacy and gives users/compliance transparent reference material.', ar: 'يثبت مصداقية المشروع ويوفر مرجعاً شفافاً لفرق الامتثال.' },
    recommendedEvidence: { en: 'Live documentation portal + DNS/brand verification.', ar: 'بوابة وثائق محدثة والتحقق من النطاق الرسمي.' },
  },
  {
    id: 'chk-community-traction',
    category: 'operations',
    title: { en: 'Organic Community, Product Traction & Security Contacts', ar: 'مجتمع حقيقي، وجاهزية المنتج، وقنوات الاستجابة الأمنية' },
    description: { en: 'Verifiable user adoption metrics and 24/7 security incident contact path.', ar: 'مؤشرات استخدام فعلية وقناة استجابة طارئة للحوادث الأمنية.' },
    whyExchangesAsk: { en: 'Exchanges prioritize projects with genuine user demand and responsive ops teams.', ar: 'تفضل المنصات المشاريع ذات الاستخدام الفعلي وسرعة الاستجابة التقنية.' },
    recommendedEvidence: { en: 'Product analytics summary + security@domain incident email.', ar: 'ملخص مؤشرات التبني وبريد طوارئ أمني رسمي.' },
  },
  {
    id: 'chk-anti-scam',
    category: 'operations',
    title: { en: 'Official Channel Verification & Broker Scam Protection', ar: 'التحقق من القنوات الرسمية وتجنب وسطاء الاحتيال' },
    description: { en: 'Confirm all listing applications happen strictly on official exchange URLs.', ar: 'التأكد من تقديم جميع الطلبات عبر البوابات الرسمية للمنصات دون وسطاء مشبوهين.' },
    whyExchangesAsk: { en: 'Protects project funds from impersonators selling fake Tier-1 promises.', ar: 'يحمي أموال المشروع من المحتالين الذين يبيعون وعوداً كاذبة.' },
    recommendedEvidence: { en: 'Matched domain verification logs for all counterparty communications.', ar: 'توثيق التحقق من النطاقات الرسمية لكل المراسلات.' },
  },
];

export const ACADEMY_QUIZ_QUESTIONS: AcademyQuizQuestion[] = [
  {
    id: 'q1-coin-vs-token',
    pathId: 'money-and-crypto',
    difficulty: 'beginner',
    question: {
      en: 'What distinguishes a native cryptocurrency "coin" from a "token"?',
      ar: 'ما الفرق الأساسي بين العملة الأصلية (Coin) والرمز المميز (Token)؟',
    },
    correctOptionId: 'b',
    options: [
      {
        id: 'a',
        text: { en: 'Coins always have stable prices while tokens fluctuate', ar: 'العملات الأصلية مستقرة السعر دائماً بينما الرموز متقلبة' },
        explanation: { en: 'Incorrect — both native coins (like BTC/ETH) and non-stable tokens experience substantial price volatility.', ar: 'غير صحيح — كل من العملات الأصلية والرموز غير المستقرة يشهدان تقلبات سعرية كبيرة.' },
      },
      {
        id: 'b',
        text: { en: 'A coin runs natively on its own independent blockchain; a token is issued via smart contracts on a host blockchain', ar: 'تعمل العملة الأصلية على شبكتها المستقلة، بينما يُنشأ الرمز عبر عقد ذكي على شبكة مضيفة قائمة' },
        explanation: { en: 'Correct! ETH is the native coin of Ethereum, whereas ERC-20 assets like USDC or UNI are tokens deployed as smart contracts on host chains.', ar: 'صحيح! فـ ETH هي العملة الأصلية لإيثريوم، بينما أصول ERC-20 هي رموز منشورة عبر عقود ذكية على الشبكة المضيفة.' },
      },
      {
        id: 'c',
        text: { en: 'Tokens can only be traded on centralized exchanges', ar: 'لا يمكن تداول الرموز إلا عبر المنصات المركزية فقط' },
        explanation: { en: 'Incorrect — tokens trade actively on both decentralized AMM protocols and centralized exchanges.', ar: 'غير صحيح — تُتداول الرموز في كل من المنصات اللامركزية والمركزية.' },
      },
    ],
  },
  {
    id: 'q2-seed-phrase',
    pathId: 'blockchain-and-wallets',
    difficulty: 'beginner',
    question: {
      en: 'If someone asks you to enter your 12-word seed phrase to verify wallet ownership for a token listing, what should you do?',
      ar: 'إذا طلب منك شخص إدخال عبارة الاسترداد المكونة من 12 كلمة لتأكيد ملكية المحفظة لإدراج رمز، ماذا تفعل؟',
    },
    correctOptionId: 'c',
    options: [
      {
        id: 'a',
        text: { en: 'Share it only if they claim to be exchange compliance support', ar: 'مشاركتها فقط إذا ادعى أنه من فريق الامتثال بالمنصة' },
        explanation: { en: 'Incorrect — legitimate compliance teams will NEVER ask for private keys or seed phrases.', ar: 'غير صحيح — لن يطلب أي فريق امتثال حقيقي مفاتيحك الخاصة أو عبارة الاسترداد أبداً.' },
      },
      {
        id: 'b',
        text: { en: 'Paste the first 6 words so it stays half-private', ar: 'إرسال أول 6 كلمات فقط لتبقى نصف سرية' },
        explanation: { en: 'Incorrect — exposing any portion of a seed phrase dramatically weakens cryptographic security.', ar: 'غير صحيح — كشف أي جزء من عبارة الاسترداد يضعف الأمان التشفيري بشكل خطير.' },
      },
      {
        id: 'c',
        text: { en: 'Refuse immediately — anyone holding your seed phrase gains total control over all wallet funds', ar: 'الرفض فوراً — لأن من يحصل على عبارة الاسترداد يسيطر بالكامل على جميع أموال المحفظة' },
        explanation: { en: 'Correct! Seed phrases authorize complete asset control. Ownership proofs only ever use public addresses or harmless signed messages — never seed phrases.', ar: 'صحيح! عبارة الاسترداد تمنح سيطرة كاملة على الأصول، ولا تطلبها أي جهة موثوقة مطلقاً.' },
      },
    ],
  },
  {
    id: 'q3-orderbook-liquidity',
    pathId: 'crypto-exchanges',
    difficulty: 'intermediate',
    question: {
      en: 'Why can a token showing $2,000,000 in 24h reported volume still suffer severe slippage on a $5,000 order?',
      ar: 'لماذا قد يتعرض رمز يظهر حجم تداول يومي بقيمة 2,000,000$ لانزلاق سعري حاد عند تنفيذ أمر بقيمة 5,000$ فقط؟',
    },
    correctOptionId: 'a',
    options: [
      {
        id: 'a',
        text: { en: 'Reported volume may come from wash trading or incentives while actual order-book depth within ±2% is shallow', ar: 'قد ينتج الحجم المعلن عن تداول وهمي بينما يكون عمق دفتر الأوامر الفعلي ضمن ±2% ضعيفاً جداً' },
        explanation: { en: 'Correct! Genuine liquidity is measured by order-book depth and tight bid-ask spreads, not headline 24h volume figures alone.', ar: 'صحيح! تُقاس السيولة الحقيقية بعمق دفتر الأوامر وضيق فارق السعر، وليس برقم الحجم اليومي فقط.' },
      },
      {
        id: 'b',
        text: { en: 'Because Limit Orders always charge 20% slippage fees', ar: 'لأن أوامر الحد تفرض دائماً رسوم انزلاق 20%' },
        explanation: { en: 'Incorrect — Limit Orders execute at your specified limit price or better and prevent unexpected slippage.', ar: 'غير صحيح — أوامر الحد تحميك من الانزلاق بتحديد أقصى سعر قبول.' },
      },
      {
        id: 'c',
        text: { en: 'Because centralized exchanges prohibit $5,000 orders', ar: 'لأن المنصات المركزية تمنع الصفقات التي تبلغ 5,000$' },
        explanation: { en: 'Incorrect — slippage occurs when resting buy/sell inventory near market price is insufficient.', ar: 'غير صحيح — الانزلاق يحدث بسبب قلة الكميات المتاحة قرب السعر الحالي في الدفتر.' },
      },
    ],
  },
  {
    id: 'q4-dex-permissionless',
    pathId: 'cex-vs-dex',
    difficulty: 'intermediate',
    question: {
      en: 'What is true about launching a token pool on a permissionless Automated Market Maker (DEX)?',
      ar: 'ما الحقيقة الصحيحة حول إنشاء مجمّع سيولة لرمز على منصة لامركزية (DEX) بدون إذن مسبق؟',
    },
    correctOptionId: 'b',
    options: [
      {
        id: 'a',
        text: { en: 'Deploying a pool means the DEX protocol verified the project’s legal compliance and guaranteed liquidity', ar: 'نشر المجمّع يعني أن المنصة اللامركزية قد دققت المشروع قانونياً وضمنت سيولته' },
        explanation: { en: 'Incorrect — permissionless smart contracts accept any compatible token automatically without legal vetting or liquidity guarantees.', ar: 'غير صحيح — العقود المفتوحة تقبل أي رمز متوافق برمجياً دون تدقيق قانوني أو ضمان سيولة.' },
      },
      {
        id: 'b',
        text: { en: 'Anyone can deploy a pool with $0 protocol listing fee, but usable market depth still requires committed liquidity and smart-contract trust', ar: 'يمكن لأي مطور إنشاء مجمّع دون رسوم إدراج مركزية، لكن السوق القابل للتداول يتطلب سيولة حقيقية وثقة أمنية' },
        explanation: { en: 'Correct! Technical pool creation only gives on-chain availability; real tradability requires sufficient liquidity depth and user confidence.', ar: 'صحيح! إنشاء المجمّع يوفر إتاحة تقنية فقط، بينما يتطلب التداول الحقيقي سيولة عميقة وثقة أمنية.' },
      },
      {
        id: 'c',
        text: { en: 'DEX users must always upload passports to centralized KYC servers before swapping', ar: 'يجب على مستخدمي DEX رفع جوازات سفرهم لخادم KYC مركزي قبل كل مبادلة' },
        explanation: { en: 'Incorrect — non-custodial DEX protocols interact directly with user wallets without centralized account KYC.', ar: 'غير صحيح — المنصات اللامركزية تعمل مباشرة مع المحافظ الذاتية دون تسجيل حساب مركزي.' },
      },
    ],
  },
  {
    id: 'q5-cmc-vs-exchange',
    pathId: 'exchanges-vs-other-platforms',
    difficulty: 'beginner',
    question: {
      en: 'If a token is "listed on CoinMarketCap", what does that actually mean?',
      ar: 'إذا كان هناك رمز "مدرج في CoinMarketCap"، فماذا يعني ذلك فعلياً؟',
    },
    correctOptionId: 'c',
    options: [
      {
        id: 'a',
        text: { en: 'CoinMarketCap custodies user funds and matches buy/sell trades inside its website', ar: 'أن CoinMarketCap تحفظ أموال المستخدمين وتطابق أوامر التداول داخل موقعها' },
        explanation: { en: 'Incorrect — CoinMarketCap is a price and market data aggregator, not a trading exchange.', ar: 'غير صحيح — CoinMarketCap مجمّع لبيانات الأسعار وليس منصة تداول.' },
      },
      {
        id: 'b',
        text: { en: 'All major centralized exchanges must automatically list the token within 30 days', ar: 'أن جميع المنصات المركزية الكبرى ملزمة بإدراج الرمز تلقائياً خلال 30 يوماً' },
        explanation: { en: 'Incorrect — each CEX conducts independent due diligence and commercial evaluation.', ar: 'غير صحيح — لكل منصة مركزية إجراءات فحص وتقييم وقرارات مستقلة تماماً.' },
      },
      {
        id: 'c',
        text: { en: 'A market data page indexes the token’s metrics from external trading venues — it is NOT an exchange itself', ar: 'وجود صفحة معلومات تتبع بيانات الرمز من منصات تداول خارجية، ولا تعني أن الموقع نفسه منصة تداول' },
        explanation: { en: 'Correct! Market data trackers display prices and metadata; actual buying/selling happens on exchanges (CEX/DEX).', ar: 'صحيح! مواقع التتبع تعرض البيانات والمؤشرات فقط، بينما يتم الشراء والبيع الفعلي عبر منصات التداول.' },
      },
    ],
  },
  {
    id: 'q6-launch-sequence',
    pathId: 'token-launches-and-listings',
    difficulty: 'founder',
    question: {
      en: 'Which statement accurately describes the relationship between creating a token and getting listed on a CEX?',
      ar: 'أي عبارة تصف بدقة العلاقة بين إنشاء رمز جديد والإدراج في منصة تداول مركزية؟',
    },
    correctOptionId: 'a',
    options: [
      {
        id: 'a',
        text: { en: 'Deploying a smart contract, completing audits/legal review, winning CEX approval, and building post-listing liquidity are distinct stages', ar: 'نشر العقد الذكي، ثم التدقيق والمراجعة القانونية، ثم قبول المنصة، ثم بناء السيولة هي مراحل منفصلة تماماً' },
        explanation: { en: 'Correct! Token creation is only an early engineering step; listing readiness, approval, activation, and liquidity require separate execution.', ar: 'صحيح! إنشاء الرمز خطوة برمجية مبكرة فقط، ولا يغني عن الجاهزية وقبول المنصة وتوفير السيولة.' },
      },
      {
        id: 'b',
        text: { en: 'Verifying source code on Etherscan automatically activates trading pairs on centralized exchanges', ar: 'توثيق الكود على Etherscan يفعّل أزواج التداول تلقائياً في المنصات المركزية' },
        explanation: { en: 'Incorrect — block explorer verification helps transparency, but centralized exchanges still require formal applications and integration.', ar: 'غير صحيح — توثيق الكود على المستكشف يزيد الشفافية لكنه لا يفتح تداولاً في المنصات المركزية.' },
      },
      {
        id: 'c',
        text: { en: 'Once listed, high organic trading volume is guaranteed without market-making liquidity', ar: 'بمجرد الإدراج، يُضمن تحقق حجم تداول عضوي مرتفع دون الحاجة لصناعة سوق' },
        explanation: { en: 'Incorrect — without healthy two-sided liquidity, newly listed order books often stall or face delisting reviews.', ar: 'غير صحيح — دون سيولة ثنائية الجانب قد تجف دفاتر الأوامر وتواجه خطر الشطب.' },
      },
    ],
  },
  {
    id: 'q7-costs-capital',
    pathId: 'listing-costs-and-timelines',
    difficulty: 'founder',
    question: {
      en: 'Why should founders separate direct listing expenses from market-making liquidity capital in their budget?',
      ar: 'لماذا ينبغي للمؤسسين الفصل في الميزانية بين تكاليف الإدراج المباشرة ورأس مال السيولة؟',
    },
    correctOptionId: 'b',
    options: [
      {
        id: 'a',
        text: { en: 'Because liquidity capital can never be touched or adjusted after launch', ar: 'لأن رأس مال السيولة لا يمكن تعديله إطلاقاً بعد الإطلاق' },
        explanation: { en: 'Incorrect — liquidity allocations are active working capital deployed across quotes or pools.', ar: 'غير صحيح — رأس مال السيولة هو رصيد تشغيلي نشط في السوق.' },
      },
      {
        id: 'b',
        text: { en: 'Audits, legal memos, and exchange fees are permanent cash outflows, whereas liquidity inventory remains working capital (subject to market risk)', ar: 'لأن التدقيق والمحاماة ورسوم الإدراج مصروفات مستهلكة، بينما يبقى مخزون السيولة أصولاً تشغيلية قابلة للاسترداد مع مخاطر السوق' },
        explanation: { en: 'Correct! Mixing sunk costs with recoverable liquidity inventory distorts true burn rate and runway calculations.', ar: 'صحيح! الخلط بين المصروفات المستهلكة ورأس المال العامل يشوّه حسابات معدل الإنفاق الفعلي.' },
      },
      {
        id: 'c',
        text: { en: 'Because every centralized exchange publishes identical flat listing prices', ar: 'لأن جميع المنصات المركزية تنشر رسوماً موحدة متطابقة' },
        explanation: { en: 'Incorrect — commercial listing fees vary widely and are often undisclosed publicly.', ar: 'غير صحيح — تختلف السياسات التجارية وغالباً ما تكون غير معلنة للعامة.' },
      },
    ],
  },
  {
    id: 'q8-fake-brokers',
    pathId: 'risks-and-due-diligence',
    difficulty: 'intermediate',
    question: {
      en: 'A Telegram account using an exchange executive’s photo offers "guaranteed fast-track Tier-1 listing if you wire 35,000 USDT today." What is the safest response?',
      ar: 'حساب على تيليجرام يحمل صورة مسؤول في منصة كبرى يعرض "إدراجاً مضموناً وسريعاً في الفئة الأولى إذا حولت 35,000 USDT اليوم". ما التصرف الأسلم؟',
    },
    correctOptionId: 'c',
    options: [
      {
        id: 'a',
        text: { en: 'Send 50% upfront as a show of good faith', ar: 'تحويل 50% مقدماً لإبداء حسن النية' },
        explanation: { en: 'Incorrect — paying unverified intermediaries via informal chats is a primary scam loss vector.', ar: 'غير صحيح — الدفع لوسطاء غير موثقين عبر المحادثات غير الرسمية يسبب خسائر فادحة.' },
      },
      {
        id: 'b',
        text: { en: 'Ask them to send a PDF screenshot of an internal listing badge', ar: 'طلب لقطة شاشة بصيغة PDF كإثبات' },
        explanation: { en: 'Incorrect — PDF letters and screenshots are trivially forged by impersonators.', ar: 'غير صحيح — يسهل تزوير المستندات ولقطات الشاشة من قِبل المنتحلين.' },
      },
      {
        id: 'c',
        text: { en: 'Reject and treat it as high fraud risk — verify only through the exchange’s official root domain portal and never pay for guaranteed approval', ar: 'الرفض واعتباره محاولة احتيال — والتواصل حصراً عبر البوابة الرسمية على نطاق المنصة الحقيقي' },
        explanation: { en: 'Correct! Reputable exchanges never sell guaranteed compliance bypasses over Telegram or informal wallets.', ar: 'صحيح! لا تبيع المنصات الموثوقة قبول الامتثال عبر تيليجرام، ويجب التحقق حصراً من موقع المنصة الرسمي.' },
      },
    ],
  },
];

export const ACADEMY_GLOSSARY_EXTENDED: AcademyGlossaryExtendedItem[] = [
  {
    key: 'cryptocurrency',
    termEn: 'Cryptocurrency',
    termAr: 'العملة المشفرة',
    category: 'foundations',
    definitionEn: 'Digital asset secured by cryptography on a distributed ledger rather than backed by a central bank.',
    definitionAr: 'أصل رقمي مؤمّن بالتشفير ومسجل على دفتر أستاذ موزع بدلاً من إصداره من بنك مركزي.',
    exampleEn: 'Bitcoin (BTC) transfers value across nodes without bank clearing.',
    exampleAr: 'تنقل بيتكوين (BTC) القيمة عبر العقد المستقلة دون مقاصة بنكية.',
    relatedKeys: ['blockchain', 'coinVsToken'],
  },
  {
    key: 'blockchain',
    termEn: 'Blockchain',
    termAr: 'البلوكتشين (سلسلة الكتل)',
    category: 'foundations',
    definitionEn: 'Shared append-only ledger recording verified transactions across linked blocks.',
    definitionAr: 'سجل رقمي مشترك غير قابل للتعديل يسجل المعاملات الموثقة في كتل مترابطة.',
    exampleEn: 'Ethereum validates smart-contract calls into finalized blocks every ~12 seconds.',
    exampleAr: 'تؤكد شبكة إيثريوم معاملات العقود الذكية في كتل متتابعة.',
    relatedKeys: ['cryptocurrency', 'gasFee'],
  },
  {
    key: 'coinVsToken',
    termEn: 'Coin vs. Token',
    termAr: 'العملة الأصلية مقابل الرمز المميز',
    category: 'foundations',
    definitionEn: 'Native protocol asset of a standalone chain (Coin) vs. smart-contract-issued asset on an existing chain (Token).',
    definitionAr: 'أصل أصلي لشبكة مستقلة (Coin) مقابل أصل صادر بعقد ذكي على شبكة قائمة (Token).',
    exampleEn: 'SOL is Solana’s coin; an SPL governance asset on Solana is a token.',
    exampleAr: 'عملة SOL أصلية في شبكة سولانا، بينما أي رمز SPL مبني عليها هو رمز مميز.',
    relatedKeys: ['stablecoin', 'tokenomics'],
  },
  {
    key: 'stablecoin',
    termEn: 'Stablecoin',
    termAr: 'العملة المستقرة',
    category: 'foundations',
    definitionEn: 'Token designed to track a reference currency like USD, still carrying reserve, custody, and de-peg risk.',
    definitionAr: 'رمز يهدف لتتبع عملة مرجعية كالدولار مع بقاء مخاطر الاحتياطي وفك الربط.',
    exampleEn: 'USDC and USDT are widely used as quote assets on exchange trading pairs.',
    exampleAr: 'تُستخدم USDC وUSDT كعملات تسعير رئيسية في أزواج التداول.',
    relatedKeys: ['tradingPair', 'coinVsToken'],
  },
  {
    key: 'privateKeySeed',
    termEn: 'Private Key & Seed Phrase',
    termAr: 'المفتاح الخاص وعبارة الاسترداد',
    category: 'wallets-chain',
    definitionEn: 'Secret cryptographic credentials authorizing fund transfers. Never share with anyone.',
    definitionAr: 'بيانات تشفيرية سرية تفوض نقل الأصول، ويُحظر مشاركتها مطلقاً.',
    exampleEn: 'A 12-word recovery phrase restores non-custodial wallet keys on a new hardware device.',
    exampleAr: 'تستعيد عبارة الاسترداد المكونة من 12 كلمة مفاتيح المحفظة على جهاز جديد.',
    relatedKeys: ['custodialVsNonCustodial'],
  },
  {
    key: 'custodialVsNonCustodial',
    termEn: 'Custodial vs. Non-Custodial Wallet',
    termAr: 'المحفظة الوصائية مقابل غير الوصائية',
    category: 'wallets-chain',
    definitionEn: 'Exchange/platform holds private keys (custodial) vs. user retains private keys directly (non-custodial).',
    definitionAr: 'تحتفظ المنصة بالمفاتيح (وصائية) مقابل احتفاظ المستخدم بها مباشرة (غير وصائية).',
    exampleEn: 'Coinbase Exchange accounts are custodial; hardware wallets like Ledger are non-custodial.',
    exampleAr: 'حساب المنصة المركزية وصائي، بينما محفظة الأجهزة الصلبة غير وصائية.',
    relatedKeys: ['cex', 'dex', 'privateKeySeed'],
  },
  {
    key: 'gasFee',
    termEn: 'Gas / Network Fee',
    termAr: 'رسوم الغاز / الشبكة',
    category: 'wallets-chain',
    definitionEn: 'Fee paid in native coin to blockchain validators to execute on-chain transactions.',
    definitionAr: 'رسوم تُدفع بالعملة الأصلية لمدققي الشبكة لتنفيذ المعاملات على البلوكتشين.',
    exampleEn: 'Swapping tokens on a DEX requires paying ETH or SOL gas even if the token itself is free to transfer.',
    exampleAr: 'تتطلب المبادلة في DEX دفع رسوم غاز بالعملة الأصلية للشبكة.',
    relatedKeys: ['blockchain', 'dex'],
  },
  {
    key: 'cex',
    termEn: 'Centralized Exchange (CEX)',
    termAr: 'منصة التداول المركزية (CEX)',
    abbreviation: 'CEX',
    category: 'exchanges-trading',
    definitionEn: 'Custodial trading platform operating central order books with KYC/compliance controls and curated listings.',
    definitionAr: 'منصة وصائية تدير دفاتر أوامر مركزية وتخضع لإجراءات KYC وإدراج انتقائي.',
    exampleEn: 'Kraken and Binance process spot order-book trades inside exchange custody accounts.',
    exampleAr: 'تعالج منصات مثل Kraken وBinance صفقات دفتر الأوامر داخل حساباتها الوصائية.',
    relatedKeys: ['dex', 'orderBook', 'custodialVsNonCustodial'],
  },
  {
    key: 'dex',
    termEn: 'Decentralized Exchange (DEX)',
    termAr: 'منصة التداول اللامركزية (DEX)',
    abbreviation: 'DEX',
    category: 'exchanges-trading',
    definitionEn: 'Non-custodial on-chain protocol executing peer-to-pool or on-chain order-book trades via smart contracts.',
    definitionAr: 'بروتوكول غير وصائي ينفذ الصفقات مباشرة على السلسلة عبر العقود الذكية.',
    exampleEn: 'Uniswap routes swaps directly between self-custody wallets and AMM pools.',
    exampleAr: 'توجه منصة Uniswap المبادلات مباشرة بين المحافظ الذاتية ومجمّعات AMM.',
    relatedKeys: ['amm', 'cex', 'gasFee'],
  },
  {
    key: 'orderBook',
    termEn: 'Order Book & Bid-Ask Spread',
    termAr: 'دفتر الأوامر وفارق السعر',
    category: 'exchanges-trading',
    definitionEn: 'Live list of open buy bids and sell asks; spread is the price gap between best bid and best ask.',
    definitionAr: 'قائمة حية بعروض الشراء والبيع؛ والفارق هو الفجوة بين أعلى شراء وأدنى بيع.',
    exampleEn: 'Best bid $1.99 and best ask $2.01 represents a $0.02 (1%) spread.',
    exampleAr: 'أعلى شراء عند 1.99$ وأدنى بيع عند 2.01$ يعني فارق سعر 1%.',
    relatedKeys: ['liquidity', 'marketMaking'],
  },
  {
    key: 'amm',
    termEn: 'Automated Market Maker (AMM)',
    termAr: 'صانع السوق الآلي (AMM)',
    abbreviation: 'AMM',
    category: 'exchanges-trading',
    definitionEn: 'Decentralized liquidity pool pricing swaps algorithmically using token reserve ratios.',
    definitionAr: 'مجمّع سيولة لا مركزي يسعّر المبادلات خوارزمياً بناءً على نسب احتياطي الرموز.',
    exampleEn: 'Uniswap v3 concentrates liquidity within custom price bands.',
    exampleAr: 'تركّز بروتوكولات AMM الحديثة السيولة ضمن نطاقات سعرية محددة.',
    relatedKeys: ['dex', 'liquidity'],
  },
  {
    key: 'liquidity',
    termEn: 'Liquidity & Market Depth',
    termAr: 'السيولة وعمق السوق',
    category: 'exchanges-trading',
    definitionEn: 'Ability to buy or sell size without triggering sharp price slippage; distinct from raw 24h volume.',
    definitionAr: 'القدرة على التداول بأحجام جيدة دون انزلاق سعري حاد، وتختلف عن مجرد حجم التداول المعلن.',
    exampleEn: 'Deep ±2% order books keep market-order price impact low.',
    exampleAr: 'عمق الدفتر ضمن ±2% يحافظ على استقرار سعر التنفيذ.',
    relatedKeys: ['orderBook', 'washTrading', 'marketMaking'],
  },
  {
    key: 'exchangeVsAggregator',
    termEn: 'Exchange vs. Market Data Aggregator',
    termAr: 'منصة التداول مقابل مجمّع بيانات السوق',
    category: 'exchanges-trading',
    definitionEn: 'Exchanges execute trades; market data platforms (CoinMarketCap, CoinGecko) only display prices and metadata.',
    definitionAr: 'منصات التداول تنفذ الصفقات؛ ومجمّعات البيانات (مثل CoinMarketCap) تعرض الأسعار فقط.',
    exampleEn: 'You cannot place a limit buy order directly on CoinGecko.',
    exampleAr: 'لا يمكنك وضع أمر شراء في دفتر أوامر داخل CoinGecko نفسه.',
    relatedKeys: ['cex', 'dex'],
  },
  {
    key: 'tokenomics',
    termEn: 'Tokenomics & FDV',
    termAr: 'اقتصاديات الرمز والقيمة المخففة (FDV)',
    abbreviation: 'FDV',
    category: 'listing-readiness',
    definitionEn: 'Supply distribution, unlock schedules, utility, and Fully Diluted Valuation (max supply × price).',
    definitionAr: 'هيكل العرض والتوزيع وجداول الاستحقاق والقيمة السوقية بافتراض تداول كامل المعروض.',
    exampleEn: 'Low circulating supply with massive locked investor unlocks creates high future dilution risk.',
    exampleAr: 'انخفاض المعروض المتداول مع قرب فك حظر حصص كبيرة يزيد مخاطر التخفيف السعري.',
    relatedKeys: ['marketCap', 'dueDiligence'],
  },
  {
    key: 'smartContractAudit',
    termEn: 'Smart Contract Audit',
    termAr: 'تدقيق العقود الذكية',
    category: 'listing-readiness',
    definitionEn: 'Independent codebase review identifying security flaws before exchange custody or user deposits.',
    definitionAr: 'مراجعة أمنية مستقلة للشيفرة المصدرية لكشف الثغرات قبل التكامل والإدراج.',
    exampleEn: 'Top exchanges verify that the deployed mainnet contract matches the audited commit.',
    exampleAr: 'تتحقق المنصات من مطابقة العقد المنشور للنسخة المدققة أمنياً.',
    relatedKeys: ['dueDiligence', 'listingFee'],
  },
  {
    key: 'listingFee',
    termEn: 'Listing Fee vs. Liquidity Capital',
    termAr: 'رسوم الإدراج مقابل رأس مال السيولة',
    category: 'listing-readiness',
    definitionEn: 'Direct non-refundable integration/application fees vs. recoverable order-book inventory capital.',
    definitionAr: 'رسوم التكامل والتقديم المباشرة غير المستردة مقابل أصول السيولة التشغيلية في السوق.',
    exampleEn: 'Undisclosed commercial exchange schedules are explicitly marked "Not publicly disclosed".',
    exampleAr: 'تُوسم الرسوم التجارية السرية صراحةً بعبارة "غير معلن للعامة".',
    relatedKeys: ['marketMaking', 'liquidity'],
  },
  {
    key: 'suitabilityScore',
    termEn: 'Suitability Score & Data Confidence',
    termAr: 'درجة الملاءمة ومستوى الثقة في البيانات',
    category: 'listing-readiness',
    definitionEn: 'ExchangeMatch™ deterministic 0–100 compatibility score paired with source-verified field provenance.',
    definitionAr: 'مقياس حتمي من 0 إلى 100 للمواءمة مقترن بدرجة موثوقية وتوثيق المصادر.',
    exampleEn: 'A 84/100 score indicates technical, chain, and budget fit — never an exchange approval guarantee.',
    exampleAr: 'درجة 84/100 تعبر عن التوافق الفني والمرحلي ولا تعني ضمان القبول.',
    relatedKeys: ['verificationStatus', 'dueDiligence'],
  },
  {
    key: 'washTrading',
    termEn: 'Wash Trading & Scam Prevention',
    termAr: 'التداول الوهمي والحماية من الاحتيال',
    category: 'risk-security',
    definitionEn: 'Artificial self-trading inflating volume, and fraudulent "fast-track listing brokers" requesting upfront crypto.',
    definitionAr: 'صفقات ذاتية مصطنعة لتضخيم الحجم، ووسطاء احتيال يطلبون تحويلات مسبقة مقابل وعود إدراج.',
    exampleEn: 'Always verify exchange listing portals directly from official verified root domains.',
    exampleAr: 'تحقق دائماً من بوابة الإدراج الرسمية على النطاق الرئيسي للمنصة.',
    relatedKeys: ['liquidity', 'dueDiligence'],
  },
];

export const ACADEMY_CONTEXTUAL_CONCEPTS: Record<
  AcademyContextualConceptId,
  AcademyContextualConcept
> = {
  cex: {
    id: 'cex',
    triggerLabel: { en: 'What is a CEX?', ar: 'ما هي المنصة المركزية (CEX)؟' },
    title: { en: 'Centralized Exchange (CEX)', ar: 'منصة التداول المركزية (CEX)' },
    conciseExplanation: {
      en: 'A CEX is a custodial platform operating centralized order books with KYC/compliance checks and curated token listings. Getting listed requires formal application, audits, legal review, and exchange approval.',
      ar: 'منصة التداول المركزية (CEX) هي جهة وصائية تدير دفاتر أوامر مركزية وتفرض التحقق من الهوية (KYC)، وتتطلب موافقة رسمية وتدقيقاً أمنياً وقانونياً لإدراج أي رمز.',
    },
    importantCaution: {
      en: 'Custodial platforms carry counterparty risk; non-custodial DEXs eliminate platform custody while introducing smart-contract and liquidity-depth responsibilities.',
      ar: 'تنطوي المنصات الوصائية على مخاطر الطرف المقابل، بينما تمنحك المنصات اللامركزية حفظاً ذاتياً مع مسؤولية حماية المفاتيح.',
    },
    targetPathId: 'cex-vs-dex',
    targetLessonId: 'p4-cex-vs-dex-architecture',
  },
  liquidity: {
    id: 'liquidity',
    triggerLabel: { en: 'What is liquidity?', ar: 'ما المقصود بالسيولة؟' },
    title: { en: 'Liquidity vs. 24h Trading Volume', ar: 'السيولة مقابل حجم التداول اليومي' },
    conciseExplanation: {
      en: 'Liquidity measures how much buy/sell depth exists near current market price without causing slippage. High reported 24h volume alone can be distorted and does NOT prove healthy order-book depth.',
      ar: 'تقيس السيولة مدى توفر الطلبات القريبة من السعر الحالي لتنفيذ الصفقات دون انزلاق سعري حاد. حجم التداول المعلن وحده لا يثبت وجود عمق سوقي حقيقي.',
    },
    importantCaution: {
      en: 'Newly listed tokens without committed two-sided liquidity risk wide spreads, price shocks, and potential delisting reviews.',
      ar: 'الرموز المدرجة حديثاً دون سيولة متوازنة تعاني من اتساع فارق السعر وقد تواجه خطر الشطب.',
    },
    targetPathId: 'crypto-exchanges',
    targetLessonId: 'p3-liquidity-depth-custody-reg',
  },
  listing: {
    id: 'listing',
    triggerLabel: { en: 'What does listing mean?', ar: 'ماذا يعني الإدراج فعلياً؟' },
    title: { en: 'Token Creation vs. Listing vs. Liquidity', ar: 'الفرق بين إنشاء الرمز والإدراج والسيولة' },
    conciseExplanation: {
      en: 'Deploying a smart contract creates a token on-chain, NOT an exchange listing. Listing adds a tradable pair on a venue, while active liquidity and demand require separate ongoing operations.',
      ar: 'نشر العقد الذكي ينشئ الرمز على السلسلة فقط ولا يدرجه في المنصات. الإدراج يفتح زوج تداول، بينما تتطلب السيولة والطلب عملاً تشغيلياً مستقلاً.',
    },
    importantCaution: {
      en: 'A CoinMarketCap/CoinGecko data page is not an exchange listing — users still need an active exchange or deep DEX pool to trade.',
      ar: 'وجود صفحة في CoinMarketCap لا يعد إدراجاً في منصة تداول ولا يتيح التداول المباشر داخلها.',
    },
    targetPathId: 'token-launches-and-listings',
    targetLessonId: 'p6-application-listing-liquidity-monitoring',
  },
  'undisclosed-fees': {
    id: 'undisclosed-fees',
    triggerLabel: { en: 'Why are some fees undisclosed?', ar: 'لماذا بعض الرسوم غير معلنة؟' },
    title: { en: 'Direct Costs, Liquidity Capital & Undisclosed Terms', ar: 'التكاليف المباشرة ورأس مال السيولة والرسوم السرية' },
    conciseExplanation: {
      en: 'Many centralized exchanges negotiate listing terms privately under NDA or evaluate projects discretely without fixed public price lists. Direct spent fees (audit, legal, integration) also differ from recoverable liquidity capital.',
      ar: 'تُفاوض كثير من المنصات المركزية شروط الإدراج بسرية دون تسعير عام موحد. كما يجب فصل المصروفات المباشرة (التدقيق والقانوني) عن رأس مال السيولة القابل للاسترداد.',
    },
    importantCaution: {
      en: 'ExchangeMatch™ marks unverified fees strictly as "Not publicly disclosed" rather than inventing misleading estimates.',
      ar: 'تضع ExchangeMatch™ وسم "غير معلن للعامة" بشفافية بدلاً من اختلاق أسعار غير موثقة.',
    },
    targetPathId: 'listing-costs-and-timelines',
    targetLessonId: 'p7-costs-direct-vs-capital',
  },
  'suitability-score': {
    id: 'suitability-score',
    triggerLabel: { en: 'What is a suitability score?', ar: 'ما هي درجة الملاءمة؟' },
    title: { en: 'Deterministic Suitability Scoring', ar: 'درجة الملاءمة الحتمية للمنصات' },
    conciseExplanation: {
      en: 'The 0–100 Suitability Score measures objective alignment across supported blockchains, token standards, project stage, budget structure, and founder priorities using ExchangeMatch™ verified data.',
      ar: 'تقيس درجة الملاءمة (0–100) التوافق الموضوعي عبر الشبكات المدعومة، ومعايير الرموز، ومرحلة المشروع، والميزانية، والأولويات بناءً على بيانات موثقة.',
    },
    importantCaution: {
      en: 'A high suitability score indicates technical and strategic fit — it is NOT an acceptance guarantee or endorsement from any exchange.',
      ar: 'الدرجة المرتفعة تعكس ملاءمة تقنية واستراتيجية فقط ولا تعد ضمان قبول من أي منصة.',
    },
    targetPathId: 'risks-and-due-diligence',
    targetLessonId: 'p8-due-diligence-checklists',
  },
  'exchange-vs-cmc': {
    id: 'exchange-vs-cmc',
    triggerLabel: { en: 'Exchange vs. CoinMarketCap', ar: 'المنصة مقابل CoinMarketCap' },
    title: { en: 'Trading Exchanges vs. Market Data Aggregators', ar: 'منصات التداول مقابل مجمّعات البيانات' },
    conciseExplanation: {
      en: 'Exchanges execute buy/sell orders and custody or settle assets. Market data websites (CoinMarketCap, CoinGecko) only index prices and supply metrics across external venues.',
      ar: 'تنفذ منصات التداول أوامر الشراء والبيع، بينما تقتصر مواقع مثل CoinMarketCap وCoinGecko على فهرسة الأسعار وعرض البيانات السوقية.',
    },
    importantCaution: {
      en: 'Never confuse an informational CoinMarketCap page with having liquid tradable markets.',
      ar: 'لا تخلط أبداً بين صفحة معلومات في مجمّع بيانات وبين توفر سوق تداول حقيقي.',
    },
    targetPathId: 'exchanges-vs-other-platforms',
    targetLessonId: 'p5-platform-boundaries',
  },
};

export function getAcademyPathwayById(pathId: string): AcademyPathway | undefined {
  return ACADEMY_PATHWAYS.find((p) => p.id === pathId);
}

export function getAcademyLessonById(lessonId: string): AcademyLesson | undefined {
  return ACADEMY_LESSONS.find((l) => l.id === lessonId);
}

export function getLessonsForPathway(pathId: string): AcademyLesson[] {
  return ACADEMY_LESSONS.filter((l) => l.pathId === pathId).sort((a, b) => a.order - b.order);
}

export function buildAcademyAssistantKnowledgeContext(): string {
  return ACADEMY_PATHWAYS.map((p) => {
    const lessons = getLessonsForPathway(p.id);
    const lessonLines = lessons
      .map(
        (l) =>
          `  - [${l.id}] ${l.title.en} (${l.title.ar}): ${l.summary.en} | Key Takeaways: ${l.keyTakeaways
            .map((k) => k.en)
            .join('; ')}`
      )
      .join('\n');
    return `Path ${p.number} [${p.id}] — ${p.title.en} (${p.title.ar}): ${p.coreMisconceptionAddressed.en}\n${lessonLines}`;
  }).join('\n\n');
}
