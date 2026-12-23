import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tr, type TranslationKey, type TranslationMap } from './locales/tr';
import { en } from './locales/en';
import { de } from './locales/de';
import { fr } from './locales/fr';
import { es } from './locales/es';
import { it } from './locales/it';
import { nl } from './locales/nl';
import { sv } from './locales/sv';
import { nb } from './locales/nb';
import { da } from './locales/da';
import { ja } from './locales/ja';
import { ko } from './locales/ko';
import { pt } from './locales/pt';
import type { CurrencyCode, CurrencyMeta, LanguageCode, LanguageMeta, TranslationParams } from './types';

export type { CurrencyCode, CurrencyMeta, LanguageCode, LanguageMeta, TranslationKey, TranslationParams };

const STORAGE_LANG_KEY = '@mobilcuzdanim_lang';

export const LOCALES: Record<LanguageCode, TranslationMap> = {
  tr,
  en,
  de,
  fr,
  es,
  it,
  nl,
  sv,
  nb,
  da,
  ja,
  ko,
  pt,
};

export const LANGUAGES: LanguageMeta[] = [
  {
    code: 'tr',
    nativeName: 'Türkçe',
    englishName: 'Turkish',
    regionLabel: 'Türkiye',
    flag: '🇹🇷',
    bcp47: 'tr-TR',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'prefix',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    regionLabel: 'US / UK / CA / AU / NZ',
    flag: '🇺🇸',
    bcp47: 'en-US',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    percentFormat: 'suffix',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    regionLabel: 'DE / AT / CH',
    flag: '🇩🇪',
    bcp47: 'de-DE',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    regionLabel: 'FR / CA / CH / BE',
    flag: '🇫🇷',
    bcp47: 'fr-FR',
    decimalSeparator: ',',
    thousandsSeparator: ' ',
    percentFormat: 'suffix',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    regionLabel: 'ES / US',
    flag: '🇪🇸',
    bcp47: 'es-ES',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
  {
    code: 'it',
    nativeName: 'Italiano',
    englishName: 'Italian',
    regionLabel: 'Italia',
    flag: '🇮🇹',
    bcp47: 'it-IT',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
  {
    code: 'nl',
    nativeName: 'Nederlands',
    englishName: 'Dutch',
    regionLabel: 'NL / BE',
    flag: '🇳🇱',
    bcp47: 'nl-NL',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
  {
    code: 'sv',
    nativeName: 'Svenska',
    englishName: 'Swedish',
    regionLabel: 'Sverige',
    flag: '🇸🇪',
    bcp47: 'sv-SE',
    decimalSeparator: ',',
    thousandsSeparator: ' ',
    percentFormat: 'suffix',
  },
  {
    code: 'nb',
    nativeName: 'Norsk',
    englishName: 'Norwegian',
    regionLabel: 'Norge',
    flag: '🇳🇴',
    bcp47: 'nb-NO',
    decimalSeparator: ',',
    thousandsSeparator: ' ',
    percentFormat: 'suffix',
  },
  {
    code: 'da',
    nativeName: 'Dansk',
    englishName: 'Danish',
    regionLabel: 'Danmark',
    flag: '🇩🇰',
    bcp47: 'da-DK',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
  {
    code: 'ja',
    nativeName: '日本語',
    englishName: 'Japanese',
    regionLabel: '日本',
    flag: '🇯🇵',
    bcp47: 'ja-JP',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    percentFormat: 'suffix',
  },
  {
    code: 'ko',
    nativeName: '한국어',
    englishName: 'Korean',
    regionLabel: '대한민국',
    flag: '🇰🇷',
    bcp47: 'ko-KR',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    percentFormat: 'suffix',
  },
  {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese',
    regionLabel: 'PT / BR',
    flag: '🇵🇹',
    bcp47: 'pt-PT',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    percentFormat: 'suffix',
  },
];

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'TRY', symbol: '₺', label: 'TRY (₺)', decimals: 2, symbolPosition: 'suffix', spaceBetween: true, presets: [30000, 50000, 70000], defaultSalary: 50000 },
  { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2, symbolPosition: 'prefix', spaceBetween: false, presets: [3000, 5000, 8000], defaultSalary: 5000 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2, symbolPosition: 'suffix', spaceBetween: true, presets: [2500, 4000, 6500], defaultSalary: 4000 },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2, symbolPosition: 'prefix', spaceBetween: false, presets: [2500, 4000, 6000], defaultSalary: 4000 },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', decimals: 2, symbolPosition: 'prefix', spaceBetween: false, presets: [3500, 5500, 8500], defaultSalary: 5500 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2, symbolPosition: 'prefix', spaceBetween: false, presets: [4000, 6000, 9000], defaultSalary: 6000 },
  { code: 'CHF', symbol: 'CHF', label: 'CHF', decimals: 2, symbolPosition: 'prefix', spaceBetween: true, presets: [4500, 7000, 10000], defaultSalary: 7000 },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)', decimals: 0, symbolPosition: 'prefix', spaceBetween: false, presets: [250000, 400000, 600000], defaultSalary: 400000 },
  { code: 'KRW', symbol: '₩', label: 'KRW (₩)', decimals: 0, symbolPosition: 'prefix', spaceBetween: false, presets: [2500000, 4000000, 6000000], defaultSalary: 4000000 },
  { code: 'SEK', symbol: 'kr', label: 'SEK (kr)', decimals: 2, symbolPosition: 'suffix', spaceBetween: true, presets: [25000, 40000, 60000], defaultSalary: 40000 },
  { code: 'NOK', symbol: 'kr', label: 'NOK (kr)', decimals: 2, symbolPosition: 'suffix', spaceBetween: true, presets: [30000, 45000, 65000], defaultSalary: 45000 },
  { code: 'DKK', symbol: 'kr', label: 'DKK (kr)', decimals: 2, symbolPosition: 'suffix', spaceBetween: true, presets: [22000, 35000, 50000], defaultSalary: 35000 },
];

export function getLanguageMeta(code: LanguageCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  params?: TranslationParams
): string {
  const dict = LOCALES[lang] ?? tr;
  const raw = dict[key] ?? tr[key];
  let value = typeof raw === 'string' ? raw : String(key);
  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      const safeStr = paramValue === undefined || paramValue === null ? '' : String(paramValue);
      value = value.split(`{{${paramKey}}}`).join(safeStr);
    }
  }
  return value;
}

export function formatNumber(
  value: number,
  lang: LanguageCode,
  decimals = 2
): string {
  const meta = getLanguageMeta(lang);
  const safeVal = Number.isFinite(value) ? value : 0;
  const isNegative = safeVal < 0;
  const fixed = Math.abs(safeVal).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, meta.thousandsSeparator);
  const formatted = decimals > 0 ? `${grouped}${meta.decimalSeparator}${decPart}` : grouped;
  return isNegative ? `-${formatted}` : formatted;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  lang: LanguageCode,
  hidden = false,
  forceDecimals?: number
): string {
  if (hidden) {
    return '••••••';
  }
  const cur = getCurrencyMeta(currency);
  const decimals = forceDecimals !== undefined ? forceDecimals : cur.decimals;
  const isNegative = amount < 0;
  const absFormatted = formatNumber(Math.abs(amount), lang, decimals);
  const sep = cur.spaceBetween ? ' ' : '';
  const body =
    cur.symbolPosition === 'prefix'
      ? `${cur.symbol}${sep}${absFormatted}`
      : `${absFormatted}${sep}${cur.symbol}`;
  return isNegative ? `-${body}` : body;
}

export function formatPercent(percent: number, lang: LanguageCode, decimals = 0): string {
  const safeVal = Number.isFinite(percent) ? Math.max(0, percent) : 0;
  const numStr = decimals > 0 ? formatNumber(safeVal, lang, decimals) : String(Math.round(safeVal));
  return translate(lang, 'common_percent', { percent: numStr });
}

export function formatDate(isoOrDate: string | Date, lang: LanguageCode): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoOrDate);
  }
  const day = date.getDate();
  const year = date.getFullYear();
  const monthKey = `month_${date.getMonth()}` as TranslationKey;
  const monthName = translate(lang, monthKey);

  switch (lang) {
    case 'ja':
      return `${year}年${date.getMonth() + 1}月${day}日`;
    case 'ko':
      return `${year}년 ${date.getMonth() + 1}월 ${day}일`;
    case 'en':
      return `${monthName} ${day}, ${year}`;
    case 'de':
    case 'nb':
    case 'da':
      return `${day}. ${monthName} ${year}`;
    case 'es':
    case 'pt':
      return `${day} de ${monthName} de ${year}`;
    default:
      return `${day} ${monthName} ${year}`;
  }
}

export function formatShortDate(isoOrDate: string | Date, lang: LanguageCode): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoOrDate);
  }
  const day = date.getDate();
  const year = date.getFullYear();
  const shortMonth = translate(lang, `monthShort_${date.getMonth()}` as TranslationKey);
  if (lang === 'ja') return `${year}/${date.getMonth() + 1}/${day}`;
  if (lang === 'ko') return `${year}.${date.getMonth() + 1}.${day}`;
  if (lang === 'en') return `${shortMonth} ${day}, ${year}`;
  return `${day} ${shortMonth} ${year}`;
}

export function formatShortMonth(monthIndex: number, lang: LanguageCode): string {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  return translate(lang, `monthShort_${safeMonth}` as TranslationKey);
}

export function formatShortMonthYear(year: number, monthIndex: number, lang: LanguageCode): string {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  const shortMonth = translate(lang, `monthShort_${safeMonth}` as TranslationKey);
  if (lang === 'ja') return `${year}年${safeMonth + 1}月`;
  if (lang === 'ko') return `${year}년 ${safeMonth + 1}월`;
  return `${shortMonth} ${year}`;
}

export function formatDayMonth(isoOrDate: string | Date, lang: LanguageCode): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoOrDate);
  }
  const day = date.getDate();
  const monthName = translate(lang, `month_${date.getMonth()}` as TranslationKey);
  if (lang === 'ja') return `${date.getMonth() + 1}月${day}日`;
  if (lang === 'ko') return `${date.getMonth() + 1}월 ${day}일`;
  if (lang === 'en') return `${monthName} ${day}`;
  if (lang === 'de' || lang === 'nb' || lang === 'da') return `${day}. ${monthName}`;
  if (lang === 'es' || lang === 'pt') return `${day} de ${monthName}`;
  return `${day} ${monthName}`;
}

export function formatMonthYear(year: number, monthIndex: number, lang: LanguageCode): string {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  const monthName = translate(lang, `month_${safeMonth}` as TranslationKey);
  if (lang === 'ja') return `${year}年${safeMonth + 1}月`;
  if (lang === 'ko') return `${year}년 ${safeMonth + 1}월`;
  return `${monthName} ${year}`;
}

export const PAYWALL_TRY_PRICES = {
  weekly: 199.99,
  monthly: 599.99,
  yearly: 2999.99,
} as const;

// TRY per 1 unit of foreign currency (mid-market / TCMB fallback rates)
export const FALLBACK_TRY_RATES: Record<CurrencyCode, number> = {
  TRY: 1,
  USD: 51.47,
  EUR: 55.06,
  GBP: 65.8,
  CAD: 36.1,
  AUD: 33.51,
  CHF: 58.2,
  JPY: 0.34,
  KRW: 0.036,
  SEK: 4.78,
  NOK: 4.66,
  DKK: 7.38,
};

export function getPaywallPrices(currency: CurrencyCode, customTryPerUnit?: number) {
  if (currency === 'TRY') {
    return { ...PAYWALL_TRY_PRICES };
  }
  const rate =
    customTryPerUnit && Number.isFinite(customTryPerUnit) && customTryPerUnit > 0
      ? customTryPerUnit
      : FALLBACK_TRY_RATES[currency];
  const convert = (tryAmount: number) => {
    const raw = tryAmount / rate;
    if (currency === 'JPY' || currency === 'KRW') {
      return Math.round(raw);
    }
    return Math.round(raw * 100) / 100;
  };
  return {
    weekly: convert(PAYWALL_TRY_PRICES.weekly),
    monthly: convert(PAYWALL_TRY_PRICES.monthly),
    yearly: convert(PAYWALL_TRY_PRICES.yearly),
  };
}

interface I18nContextValue {
  language: LanguageCode;
  languageMeta: LanguageMeta;
  setLanguage: (code: LanguageCode) => Promise<void>;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  formatCurrency: (amount: number, currency: CurrencyCode, hidden?: boolean, forceDecimals?: number) => string;
  formatDate: (isoOrDate: string | Date) => string;
  formatShortDate: (isoOrDate: string | Date) => string;
  formatShortMonth: (monthIndex: number) => string;
  formatShortMonthYear: (year: number, monthIndex: number) => string;
  formatDayMonth: (isoOrDate: string | Date) => string;
  formatMonthYear: (year: number, monthIndex: number) => string;
  formatPercent: (percent: number, decimals?: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>('tr');

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_LANG_KEY)
      .then((saved) => {
        if (!mounted || !saved) return;
        if (saved in LOCALES) {
          setLanguageState(saved as LanguageCode);
        }
      })
      .catch(() => {
        // Ignore storage read errors and keep default Turkish locale
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = async (code: LanguageCode) => {
    setLanguageState(code);
    try {
      await AsyncStorage.setItem(STORAGE_LANG_KEY, code);
    } catch {
      // Ignore write error; state is already updated
    }
  };

  const value = useMemo<I18nContextValue>(() => {
    const languageMeta = getLanguageMeta(language);
    return {
      language,
      languageMeta,
      setLanguage,
      t: (key, params) => translate(language, key, params),
      formatCurrency: (amount, currency, hidden = false, forceDecimals) =>
        formatCurrency(amount, currency, language, hidden, forceDecimals),
      formatDate: (isoOrDate) => formatDate(isoOrDate, language),
      formatShortDate: (isoOrDate) => formatShortDate(isoOrDate, language),
      formatShortMonth: (monthIndex) => formatShortMonth(monthIndex, language),
      formatShortMonthYear: (year, monthIndex) => formatShortMonthYear(year, monthIndex, language),
      formatDayMonth: (isoOrDate) => formatDayMonth(isoOrDate, language),
      formatMonthYear: (year, monthIndex) => formatMonthYear(year, monthIndex, language),
      formatPercent: (percent, decimals = 0) => formatPercent(percent, language, decimals),
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
