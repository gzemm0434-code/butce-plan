import { getLanguageMeta, type LanguageCode } from '../i18n';

const MAX_INTEGER_DIGITS = 12;

function escapeRegex(ch: string): string {
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function groupDigits(digits: string, thousandsSeparator: string): string {
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSeparator);
}

/**
 * Formats user text input live with locale-appropriate thousands and decimal separators.
 * Examples (tr): "1000" -> "1.000", "1250,5" -> "1.250,5", "1000." -> "1.000,"
 * Examples (en): "1000" -> "1,000", "1250.5" -> "1,250.5", "1000," -> "1,000."
 * Examples (fr): "1000" -> "1 000", "1250,5" -> "1 250,5"
 * Examples (ja/ko, maxDecimals=0): "10000" -> "10,000"
 */
export function formatAmountInput(
  rawInput: string,
  lang: LanguageCode,
  maxDecimals = 2,
  prevFormatted = ''
): string {
  if (!rawInput) return '';
  const { thousandsSeparator, decimalSeparator } = getLanguageMeta(lang);

  if (maxDecimals <= 0) {
    const digits = rawInput.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
    return groupDigits(digits, thousandsSeparator);
  }

  const altDecimal = decimalSeparator === ',' ? '.' : ',';
  const prevHasDecimal = prevFormatted.includes(decimalSeparator);
  const isDeleting = prevFormatted.length > 0 && rawInput.length < prevFormatted.length;

  let splitIndex = rawInput.indexOf(decimalSeparator);

  // Allow tapping either '.' or ',' on mobile numeric keypads as decimal separator
  if (splitIndex === -1 && !prevHasDecimal) {
    if (
      rawInput === `${prevFormatted}${altDecimal}` &&
      prevFormatted.length > 0
    ) {
      splitIndex = rawInput.length - 1;
    } else if (rawInput === altDecimal) {
      return `0${decimalSeparator}`;
    } else if (!isDeleting && rawInput.includes(altDecimal)) {
      const parts = rawInput.split(altDecimal);
      // Treat pasted value with single alternate decimal and 1-2 trailing digits as decimal (e.g. "1250.50")
      if (
        parts.length === 2 &&
        parts[1].length >= 1 &&
        parts[1].length <= maxDecimals &&
        /^[0-9]+$/.test(parts[0].replace(/\s/g, '')) &&
        /^[0-9]+$/.test(parts[1]) &&
        !(altDecimal === thousandsSeparator && parts[1].length === 3)
      ) {
        splitIndex = rawInput.indexOf(altDecimal);
      }
    }
  }

  // User deleted a character when no decimal separator is active (e.g. "1.000" -> "1.00" -> "100")
  if (splitIndex === -1) {
    const digits = rawInput.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
    return groupDigits(digits, thousandsSeparator);
  }

  const rawInt = rawInput.slice(0, splitIndex);
  const rawDec = rawInput.slice(splitIndex + 1);

  let intDigits = rawInt.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
  if (!intDigits) {
    intDigits = '0';
  }
  const decDigits = rawDec.replace(/[^0-9]/g, '').slice(0, maxDecimals);
  return `${groupDigits(intDigits, thousandsSeparator)}${decimalSeparator}${decDigits}`;
}

/**
 * Parses a locale-formatted amount string back into a non-negative number.
 * Returns 0 for empty or invalid input.
 */
export function parseAmountInput(formatted: string, lang: LanguageCode): number {
  if (!formatted) return 0;
  const { thousandsSeparator, decimalSeparator } = getLanguageMeta(lang);

  let cleaned = formatted.trim();
  if (thousandsSeparator === ' ') {
    cleaned = cleaned.replace(/[\s\u00A0\u202F]+/g, '');
  } else {
    cleaned = cleaned.replace(new RegExp(escapeRegex(thousandsSeparator), 'g'), '');
  }

  if (decimalSeparator !== '.') {
    cleaned = cleaned.replace(new RegExp(escapeRegex(decimalSeparator), 'g'), '.');
  }

  cleaned = cleaned.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot !== -1) {
    cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
  }

  if (!cleaned || cleaned === '.') return 0;
  const val = parseFloat(cleaned);
  return Number.isFinite(val) && val >= 0 ? val : 0;
}

/**
 * Converts a numeric value into a locale-formatted editable input string without trailing zero decimals.
 * Examples (tr): 50000 -> "50.000", 1250.5 -> "1.250,5", 0 -> ""
 * Examples (en): 50000 -> "50,000", 1250.5 -> "1,250.5", 0 -> ""
 */
export function numberToAmountInput(
  value: number,
  lang: LanguageCode,
  maxDecimals = 2
): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const { thousandsSeparator, decimalSeparator } = getLanguageMeta(lang);

  const factor = maxDecimals > 0 ? 10 ** maxDecimals : 1;
  const rounded = maxDecimals > 0 ? Math.round(value * factor) / factor : Math.round(value);
  const [intPart, decPart] = String(rounded).split('.');
  const grouped = groupDigits(intPart, thousandsSeparator);

  if (maxDecimals > 0 && decPart && Number(decPart) > 0) {
    return `${grouped}${decimalSeparator}${decPart.slice(0, maxDecimals)}`;
  }
  return grouped;
}
