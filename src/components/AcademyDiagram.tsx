import { useState } from 'react';
import { useI18n } from '../engine/i18n/i18nContext';
import type { AcademyLesson } from '../types/academy';

interface AcademyDiagramProps {
  type: NonNullable<AcademyLesson['visualDiagramType']>;
}

export function AcademyDiagram({ type }: AcademyDiagramProps) {
  const { language } = useI18n();
  const isAr = language === 'ar';
  const [activeNode, setActiveNode] = useState<'left' | 'right'>('left');

  if (type === 'money-vs-crypto') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
            {isAr ? 'مقارنة تفاعلية: النقود المصرفية مقابل البلوكتشين' : 'Interactive Model: Bank Ledger vs. Distributed Ledger'}
          </p>
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveNode('left')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                activeNode === 'left' ? 'bg-navy-900 text-white' : 'text-slate-600'
              }`}
            >
              {isAr ? 'دفتر بنكي مركزي' : 'Central Bank Ledger'}
            </button>
            <button
              type="button"
              onClick={() => setActiveNode('right')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                activeNode === 'right' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              {isAr ? 'شبكة بلوكتشين موزعة' : 'Open Blockchain'}
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 680 180"
          role="img"
          aria-label={isAr ? 'مخطط مقارنة النظام المصرفي والبلوكتشين' : 'Comparison diagram between banking ledger and blockchain'}
          className="w-full h-auto bg-white rounded-lg border border-slate-200"
        >
          {/* Central Bank Ledger */}
          <rect
            x="24"
            y="22"
            width="285"
            height="136"
            rx="10"
            fill={activeNode === 'left' ? '#F0F9FF' : '#F8FAFC'}
            stroke={activeNode === 'left' ? '#10243A' : '#CBD5E1'}
            strokeWidth={activeNode === 'left' ? '2' : '1'}
          />
          <text x="166" y="48" textAnchor="middle" fill="#10243A" fontSize="13" fontWeight="700">
            {isAr ? 'عملة ورقية / نقد رقمي مصرفي' : 'Fiat & Bank Digital Money'}
          </text>
          <circle cx="166" cy="92" r="24" fill="#10243A" />
          <text x="166" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600">
            {isAr ? 'وسيط مركزي' : 'Bank Core'}
          </text>
          <line x1="65" y1="92" x2="140" y2="92" stroke="#64748B" strokeWidth="2" />
          <line x1="192" y1="92" x2="268" y2="92" stroke="#64748B" strokeWidth="2" />
          <circle cx="58" cy="92" r="8" fill="#94A3B8" />
          <circle cx="276" cy="92" r="8" fill="#94A3B8" />
          <text x="166" y="140" textAnchor="middle" fill="#475569" fontSize="11">
            {isAr ? 'تُسوى عبر البنك والسلطة النقدية' : 'Settled & reversible via licensed institution'}
          </text>

          {/* Distributed Blockchain Ledger */}
          <rect
            x="370"
            y="22"
            width="285"
            height="136"
            rx="10"
            fill={activeNode === 'right' ? '#ECFDF5' : '#F8FAFC'}
            stroke={activeNode === 'right' ? '#059669' : '#CBD5E1'}
            strokeWidth={activeNode === 'right' ? '2' : '1'}
          />
          <text x="512" y="48" textAnchor="middle" fill="#10243A" fontSize="13" fontWeight="700">
            {isAr ? 'عملة مشفرة على البلوكتشين' : 'Cryptocurrency Network'}
          </text>
          <line x1="455" y1="74" x2="570" y2="74" stroke="#059669" strokeWidth="1.5" />
          <line x1="455" y1="74" x2="512" y2="112" stroke="#059669" strokeWidth="1.5" />
          <line x1="570" y1="74" x2="512" y2="112" stroke="#059669" strokeWidth="1.5" />
          <circle cx="455" cy="74" r="10" fill="#059669" />
          <circle cx="570" cy="74" r="10" fill="#059669" />
          <circle cx="512" cy="112" r="10" fill="#10243A" />
          <text x="512" y="140" textAnchor="middle" fill="#475569" fontSize="11">
            {isAr ? 'تحقق مشترك عبر عقد موزعة غير مركزي' : 'Validated by nodes via cryptography (irreversible)'}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'coin-vs-token') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
        <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
          {isAr ? 'الهيكل التقني: العملة الأصلية مقابل الرمز الذكي' : 'Architecture: Native Coin vs. Host-Chain Smart Contract Token'}
        </p>
        <svg viewBox="0 0 680 175" className="w-full h-auto bg-white rounded-lg border border-slate-200">
          <rect x="24" y="20" width="290" height="135" rx="10" fill="#F8FAFC" stroke="#10243A" strokeWidth="1.5" />
          <text x="169" y="46" textAnchor="middle" fill="#10243A" fontSize="13" fontWeight="700">
            {isAr ? 'العملة الأصلية (Coin)' : 'Native Coin (e.g. BTC, ETH, SOL)'}
          </text>
          <rect x="54" y="64" width="230" height="42" rx="6" fill="#10243A" />
          <text x="169" y="89" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="600">
            {isAr ? 'طبقة البلوكتشين المستقلة + رسوم الشبكة' : 'Independent L1 Chain + Validator Gas'}
          </text>
          <text x="169" y="135" textAnchor="middle" fill="#475569" fontSize="11">
            {isAr ? 'تمتلك شبكتها الخاصة ومدققيها' : 'Secures its own consensus network'}
          </text>

          <rect x="366" y="20" width="290" height="135" rx="10" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
          <text x="511" y="46" textAnchor="middle" fill="#10243A" fontSize="13" fontWeight="700">
            {isAr ? 'الرمز المميز (Token)' : 'Issued Token (e.g. ERC-20, SPL)'}
          </text>
          <rect x="396" y="60" width="230" height="32" rx="6" fill="#059669" />
          <text x="511" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
            {isAr ? 'عقد ذكي للتطبيق (ERC-20 / SPL)' : 'Smart Contract Token Logic'}
          </text>
          <rect x="396" y="98" width="230" height="24" rx="5" fill="#10243A" />
          <text x="511" y="114" textAnchor="middle" fill="#E2E8F0" fontSize="10">
            {isAr ? 'يعمل فوق شبكة مضيفة قائمة' : 'Depends on Host Chain Security & Gas'}
          </text>
          <text x="511" y="142" textAnchor="middle" fill="#065F46" fontSize="11">
            {isAr ? 'لا يمتلك شبكة بلوكتشين مستقلة' : 'Does not operate its own blockchain'}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'wallet-custody') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
        <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
          {isAr ? 'أمان المفاتيح: العنوان العام مقابل المفتاح الخاص' : 'Cryptographic Boundary: Shareable Address vs. Secret Keys'}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-white border border-emerald-200 rounded-lg p-4 space-y-1.5">
            <p className="font-bold text-emerald-800">
              {isAr ? 'العنوان العام (Public Address) — قابل للمشاركة' : 'Public Address — Safe to Share'}
            </p>
            <p className="font-mono text-[11px] bg-slate-50 border border-slate-200 rounded px-2 py-1 text-navy-900">
              <bdi>0x71C...9A4e (Example Only)</bdi>
            </p>
            <p className="text-slate-600">
              {isAr ? 'يُستخدم لاستلام الأصول ومراجعة الرصيد على مستكشف الكتل.' : 'Used only to receive assets and inspect balances on block explorers.'}
            </p>
          </div>
          <div className="bg-white border border-rose-200 rounded-lg p-4 space-y-1.5">
            <p className="font-bold text-rose-800">
              {isAr ? 'المفتاح الخاص وعبارة الاسترداد — سري تماماً' : 'Private Key & Seed Phrase — NEVER SHARE'}
            </p>
            <p className="font-mono text-[11px] bg-rose-50 border border-rose-200 rounded px-2 py-1 text-rose-900">
              <bdi>[12 / 24 Secret Words] — Offline Only</bdi>
            </p>
            <p className="text-slate-600">
              {isAr ? 'يوقّع المعاملات الصادرة؛ أي طرف يحصل عليه يستحوذ على الأموال فوراً.' : 'Signs outgoing transfers; anyone holding it controls all assets irreversibly.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'platform-boundaries') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
        <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
          {isAr ? 'تمييز الأدوار: منصة التداول ≠ مجمّع البيانات' : 'Functional Boundary: Trading Exchange vs. Market Data Indexer'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
            <p className="font-bold text-navy-900">{isAr ? '1. منصة التداول (CEX / DEX)' : '1. Exchange (CEX / DEX)'}</p>
            <p className="text-slate-600">{isAr ? 'تطابق المشترين والبائعين وتنفذ الصفقات الفعلية.' : 'Executes real trades via order books or AMM pools.'}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
            <p className="font-bold text-amber-900">{isAr ? '2. CoinMarketCap / CoinGecko' : '2. CMC / CoinGecko'}</p>
            <p className="text-slate-600">{isAr ? 'تفهرس الأسعار والحجم للعرض فقط ولا تنفذ تداولاً.' : 'Data trackers only — do NOT match orders or hold assets.'}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
            <p className="font-bold text-emerald-800">{isAr ? '3. المحافظ ومجمّعات DEX' : '3. Wallets & Aggregators'}</p>
            <p className="text-slate-600">{isAr ? 'تحفظ المفاتيح أو توجه الأوامر عبر مجمّعات قائمة.' : 'Sign keys or route swaps through existing external pools.'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Default informative schematic for orderbook-vs-amm, token-launch-lifecycle, cost-structure, scam-defense
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
      <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
        {type === 'orderbook-vs-amm'
          ? isAr ? 'آليتا التسعير: دفتر الأوامر (CLOB) مقابل مجمّع السيولة (AMM)' : 'Matching Mechanics: Order Book (CLOB) vs. Liquidity Pool (AMM)'
          : type === 'cost-structure'
            ? isAr ? 'فصل التكاليف: النفقات المباشرة مقابل رأس مال السيولة' : 'Budget Separation: Direct Cash Burn vs. Working Liquidity Capital'
            : type === 'scam-defense'
              ? isAr ? 'خط الدفاع الأول: التحقق المباشر من النطاق الرسمي للمنصة' : 'Primary Defense: Direct Official Portal & Contract Verification'
              : isAr ? 'الفرق الجوهري: نشر العقد ≠ القبول ≠ السيولة' : 'Separation Principle: Contract Deployed != Listed != Liquid'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="font-bold text-navy-900">
            {type === 'cost-structure'
              ? isAr ? 'مصروفات مباشرة' : 'Direct Expenses'
              : isAr ? 'المرحلة التقنية' : 'Technical Readiness'}
          </p>
          <p className="text-slate-600 mt-1">
            {type === 'cost-structure'
              ? isAr ? 'تدقيق أمني + قانوني + رسوم دمج غير مستردة.' : 'Audits + legal memos + integration fees (sunk spend).'
              : isAr ? 'عقد ذكي موثق + تدقيق أمني + شبكة متوافقة.' : 'Audited contract + explorer verification + compatible chain.'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="font-bold text-navy-900">
            {type === 'cost-structure'
              ? isAr ? 'رأس مال السيولة' : 'Liquidity Inventory'
              : isAr ? 'التقييم والامتثال' : 'Compliance & Listing'}
          </p>
          <p className="text-slate-600 mt-1">
            {type === 'cost-structure'
              ? isAr ? 'احتياطي USDT + رموز في السوق (رأس مال عامل).' : 'Order-book or AMM reserve capital (remains asset).'
              : isAr ? 'KYB + موافقة المنصة الرسمية + تفعيل الزوج.' : 'Official portal review + KYB approval + live trading pair.'}
          </p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-lg p-3.5">
          <p className="font-bold text-emerald-800">
            {type === 'cost-structure'
              ? isAr ? 'الرسوم غير المعلنة' : 'Undisclosed Schedules'
              : isAr ? 'السيولة والاستمرارية' : 'Active Market Quality'}
          </p>
          <p className="text-slate-600 mt-1">
            {type === 'cost-structure'
              ? isAr ? 'تُوسم بوضوح كغير معلنة دون تخمين سعري.' : 'Marked "Not publicly disclosed" — never fabricated.'
              : isAr ? 'فروق أسعار ضيقة + عمق حقيقي + التزام مستمر.' : 'Tight spreads + ±2% depth + ongoing uptime.'}
          </p>
        </div>
      </div>
    </div>
  );
}
