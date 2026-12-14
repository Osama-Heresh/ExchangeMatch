export type Language = 'en' | 'ar';
export type Direction = 'ltr' | 'rtl';

export interface I18nContextValue {
  language: Language;
  direction: Direction;
  isRTL: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  formatDate: (date: string | Date | number, options?: Intl.DateTimeFormatOptions) => string;
  formatPercent: (value: number, decimals?: number) => string;
  bidi: (text: string) => string;
}

export interface GlossaryTerm {
  en: string;
  ar: string;
  abbreviation?: string;
  definitionEn: string;
  definitionAr: string;
}

export interface BilingualEmailTemplate {
  templateId: string;
  subjectEn: string;
  subjectAr: string;
  bodyEn: (data: Record<string, any>) => string;
  bodyAr: (data: Record<string, any>) => string;
}
