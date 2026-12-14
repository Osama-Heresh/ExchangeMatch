import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Direction, I18nContextValue, Language } from './types';
import { ar } from './translations/ar';
import { en } from './translations/en';

const LANGUAGE_STORAGE_KEY = 'exchangematch.language';

const I18nContext = createContext<I18nContextValue | null>(null);

function resolveNestedKey(obj: any, path: string): string | undefined {
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === undefined || current === null) return undefined;
    current = current[part];
  }
  return typeof current === 'string' ? current : undefined;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored === 'ar' || stored === 'en') return stored;
    }
    return 'en';
  });

  const direction: Direction = language === 'ar' ? 'rtl' : 'ltr';
  const isRTL = language === 'ar';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = direction;
      if (isRTL) {
        document.documentElement.classList.add('rtl');
      } else {
        document.documentElement.classList.remove('rtl');
      }
    }
  }, [language, direction, isRTL]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      } catch {
        // Safe fallback in sandboxed frames
      }
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  }, [language, setLanguage]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const dict = language === 'ar' ? ar : en;
      let text = resolveNestedKey(dict, key);
      if (!text && language === 'ar') {
        text = resolveNestedKey(en, key);
      }
      if (!text) {
        return key;
      }
      if (params) {
        for (const [paramKey, paramVal] of Object.entries(params)) {
          const valStr = String(paramVal);
          text = text.replace(new RegExp(`\\{\\{${paramKey}\\}\\}`, 'g'), valStr);
          text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), valStr);
        }
      }
      return text;
    },
    [language]
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions): string => {
      try {
        const locale = language === 'ar' ? 'ar-EG' : 'en-US';
        return new Intl.NumberFormat(locale, options).format(value);
      } catch {
        return String(value);
      }
    },
    [language]
  );

  const formatCurrency = useCallback(
    (amount: number, currency: string = 'USD'): string => {
      try {
        const locale = language === 'ar' ? 'ar-EG' : 'en-US';
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency,
          maximumFractionDigits: 2,
        }).format(amount);
      } catch {
        return `$${amount.toFixed(2)}`;
      }
    },
    [language]
  );

  const formatDate = useCallback(
    (date: string | Date | number, options?: Intl.DateTimeFormatOptions): string => {
      try {
        const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
        if (Number.isNaN(d.getTime())) return String(date);
        const locale = language === 'ar' ? 'ar-EG' : 'en-US';
        return new Intl.DateTimeFormat(locale, options ?? { dateStyle: 'medium' }).format(d);
      } catch {
        return String(date);
      }
    },
    [language]
  );

  const formatPercent = useCallback(
    (value: number, decimals: number = 1): string => {
      try {
        const locale = language === 'ar' ? 'ar-EG' : 'en-US';
        return new Intl.NumberFormat(locale, {
          style: 'percent',
          minimumFractionDigits: 0,
          maximumFractionDigits: decimals,
        }).format(value / 100);
      } catch {
        return `${value.toFixed(decimals)}%`;
      }
    },
    [language]
  );

  const bidi = useCallback((text: string): string => {
    // Wrap technical/isolated text in Unicode First Strong Isolate / Pop Directional Isolate
    return `\u2068${text}\u2069`;
  }, []);

  const value = useMemo(
    () => ({
      language,
      direction,
      isRTL,
      setLanguage,
      toggleLanguage,
      t,
      formatNumber,
      formatCurrency,
      formatDate,
      formatPercent,
      bidi,
    }),
    [
      language,
      direction,
      isRTL,
      setLanguage,
      toggleLanguage,
      t,
      formatNumber,
      formatCurrency,
      formatDate,
      formatPercent,
      bidi,
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
