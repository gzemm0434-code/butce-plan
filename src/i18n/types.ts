export type LanguageCode =
  | 'tr'
  | 'en'
  | 'de'
  | 'fr'
  | 'es'
  | 'it'
  | 'nl'
  | 'sv'
  | 'nb'
  | 'da'
  | 'ja'
  | 'ko'
  | 'pt';

export type CurrencyCode =
  | 'TRY'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'CHF'
  | 'JPY'
  | 'KRW'
  | 'SEK'
  | 'NOK'
  | 'DKK';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  regionLabel: string;
  flag: string;
  bcp47: string;
  decimalSeparator: ',' | '.';
  thousandsSeparator: '.' | ',' | ' ';
  percentFormat: 'prefix' | 'suffix';
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
  symbolPosition: 'prefix' | 'suffix';
  spaceBetween: boolean;
  presets: [number, number, number];
  defaultSalary: number;
}

export type TranslationParams = Record<string, string | number>;
