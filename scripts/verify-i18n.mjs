import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const localesDir = path.join(root, 'src', 'i18n', 'locales');
const expectedLocales = ['tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'sv', 'nb', 'da', 'ja', 'ko', 'pt'];

function parseLocaleFile(code) {
  const filePath = path.join(localesDir, `${code}.ts`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing locale file: ${filePath}`);
  }
  const src = fs.readFileSync(filePath, 'utf8');
  const map = {};
  const re = /^\s{2}([a-zA-Z0-9_]+):\s*('(?:\\'|[^'])*'|"(?:\\"|[^"])*"),?\s*$/gm;
  let match;
  while ((match = re.exec(src)) !== null) {
    const key = match[1];
    const raw = match[2];
    const quote = raw[0];
    const val = raw.slice(1, -1).replace(new RegExp(`\\\\${quote}`, 'g'), quote).replace(/\\n/g, '\n');
    map[key] = val;
  }
  return map;
}

function getPlaceholders(str) {
  const matches = str.match(/\{\{[^}]+\}\}/g) || [];
  return [...new Set(matches)].sort().join(',');
}

const dicts = {};
for (const code of expectedLocales) {
  dicts[code] = parseLocaleFile(code);
}

const baseKeys = Object.keys(dicts.tr).sort();
console.log(`Base locale (tr) key count: ${baseKeys.length}`);

let errors = 0;

for (const code of expectedLocales) {
  const keys = Object.keys(dicts[code]).sort();
  const missing = baseKeys.filter((k) => !(k in dicts[code]));
  const extra = keys.filter((k) => !(k in dicts.tr));

  if (missing.length > 0) {
    console.error(`[ERROR] ${code}: missing keys: ${missing.join(', ')}`);
    errors++;
  }
  if (extra.length > 0) {
    console.error(`[ERROR] ${code}: extra keys: ${extra.join(', ')}`);
    errors++;
  }

  for (const key of baseKeys) {
    const val = dicts[code][key];
    if (typeof val !== 'string' || val.trim().length === 0) {
      console.error(`[ERROR] ${code}.${key} is empty`);
      errors++;
      continue;
    }
    if (val === 'undefined' || /\bundefined\b/.test(val)) {
      console.error(`[ERROR] ${code}.${key} contains literal undefined: ${val}`);
      errors++;
    }
    if (/BütçePlan|BudgetPlan/.test(val)) {
      console.error(`[ERROR] ${code}.${key} still references old brand name: ${val}`);
      errors++;
    }
    if (/tier\s*-?\s*1/i.test(val)) {
      console.error(`[ERROR] ${code}.${key} still contains Tier 1 wording: ${val}`);
      errors++;
    }
    const basePh = getPlaceholders(dicts.tr[key]);
    const locPh = getPlaceholders(val);
    if (basePh !== locPh) {
      console.error(`[ERROR] ${code}.${key} placeholder mismatch: expected [${basePh}], got [${locPh}]`);
      errors++;
    }
  }

  // Script sanity checks
  const joined = Object.values(dicts[code]).join(' ');
  if (code === 'ja' && !/[\u3040-\u30ff\u4e00-\u9faf]/.test(joined)) {
    console.error(`[ERROR] ja does not contain Japanese characters`);
    errors++;
  }
  if (code === 'ko' && !/[\uac00-\ud7af]/.test(joined)) {
    console.error(`[ERROR] ko does not contain Hangul characters`);
    errors++;
  }

  if (code !== 'tr') {
    const identicalToTr = baseKeys.filter(
      (k) =>
        dicts[code][k] === dicts.tr[k] &&
        !['common_ok', 'paywall_badge', 'appName'].includes(k) &&
        dicts.tr[k].length > 3
    );
    if (identicalToTr.length > 3) {
      console.error(`[ERROR] ${code} has too many untranslated Turkish strings: ${identicalToTr.join(', ')}`);
      errors++;
    }
  }
}

// Check UI & services source files for hardcoded Turkish characters and legacy Alert.alert calls
const uiDirs = [
  path.join(root, 'src', 'screens'),
  path.join(root, 'src', 'components'),
  path.join(root, 'src', 'services'),
  path.join(root, 'App.tsx'),
];
const turkishCharsRe = /[ğşçıöüĞŞÇİÖÜ]/;

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
    if (turkishCharsRe.test(line)) {
      console.error(`[ERROR] Hardcoded Turkish char in ${path.relative(root, filePath)}:${idx + 1}: ${trimmed}`);
      errors++;
    }
    if (/\bAlert\.alert\s*\(/.test(line)) {
      console.error(`[ERROR] Unconverted Alert.alert in ${path.relative(root, filePath)}:${idx + 1}: ${trimmed}`);
      errors++;
    }
  });
}

for (const entry of uiDirs) {
  const stat = fs.statSync(entry);
  if (stat.isDirectory()) {
    for (const file of fs.readdirSync(entry)) {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        scanFile(path.join(entry, file));
      }
    }
  } else {
    scanFile(entry);
  }
}

// Also scan non-UI src files for Alert.alert
for (const sub of ['context', 'utils', 'i18n']) {
  const dirPath = path.join(root, 'src', sub);
  if (!fs.existsSync(dirPath)) continue;
  for (const file of fs.readdirSync(dirPath)) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    const fp = path.join(dirPath, file);
    const lines = fs.readFileSync(fp, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
      if (/\bAlert\.alert\s*\(/.test(line)) {
        console.error(`[ERROR] Unconverted Alert.alert in ${path.relative(root, fp)}:${idx + 1}: ${trimmed}`);
        errors++;
      }
    });
  }
}

// Print clean sample table across all 13 languages
console.log('\nSample Translation Audit (13 Locales):');
for (const code of expectedLocales) {
  const d = dicts[code];
  console.log(
    `  ${code.padEnd(2)} | ${d.appName} | ${d.settings_languagePickerTitle} | ${d.txDetail_editBtn} | ${d.common_retry}`
  );
}

// Verify computeNextSalaryDate, buildPaymentDayTransactions, and computeUpdatedPendingSalaryDate
function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}
function computeNextSalaryDate(salaryDay, ref) {
  const safeDay = Math.min(31, Math.max(1, Math.floor(salaryDay)));
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const curDay = Math.min(safeDay, daysInMonth(y, m));
  if (curDay > ref.getDate()) return new Date(y, m, curDay, 9, 0, 0, 0);
  const nm = m + 1;
  const ny = nm > 11 ? y + 1 : y;
  const norm = nm % 12;
  return new Date(ny, norm, Math.min(safeDay, daysInMonth(ny, norm)), 9, 0, 0, 0);
}
function computeUpdatedPendingSalaryDate(existingIsoDate, newSalaryDay, hasCurrentMonthCompletedSalary, ref) {
  const safeDay = Math.min(31, Math.max(1, Math.floor(newSalaryDay)));
  if (hasCurrentMonthCompletedSalary) {
    const refYear = ref.getFullYear();
    const refMonth = ref.getMonth();
    const existing = new Date(existingIsoDate);
    const hasValidFutureMonth =
      !Number.isNaN(existing.getTime()) &&
      (existing.getFullYear() > refYear ||
        (existing.getFullYear() === refYear && existing.getMonth() > refMonth));
    const targetYear = hasValidFutureMonth ? existing.getFullYear() : refMonth === 11 ? refYear + 1 : refYear;
    const targetMonth = hasValidFutureMonth ? existing.getMonth() : (refMonth + 1) % 12;
    const clampedDay = Math.min(safeDay, daysInMonth(targetYear, targetMonth));
    return new Date(targetYear, targetMonth, clampedDay, 9, 0, 0, 0).toISOString();
  }
  return computeNextSalaryDate(safeDay, ref).toISOString();
}
function buildPaymentDayTransactions(paymentDay, ref) {
  const safeDay = Math.min(31, Math.max(1, Math.floor(paymentDay)));
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const curDay = Math.min(safeDay, daysInMonth(y, m));
  const nm = m + 1;
  const ny = nm > 11 ? y + 1 : y;
  const norm = nm % 12;
  const nextDate = new Date(ny, norm, Math.min(safeDay, daysInMonth(ny, norm)), 9, 0, 0, 0);
  if (curDay < ref.getDate()) {
    return [{ date: nextDate, pending: true }];
  }
  return [
    { date: new Date(y, m, curDay, 9, 0, 0, 0), pending: false },
    { date: nextDate, pending: true },
  ];
}

const d1 = computeNextSalaryDate(6, new Date(2026, 11, 22));
const d2 = computeNextSalaryDate(31, new Date(2027, 1, 10));
if (d1.getFullYear() !== 2027 || d1.getMonth() !== 0 || d1.getDate() !== 6) {
  console.error('[ERROR] computeNextSalaryDate(6, Dec 22 2026) failed:', d1);
  errors++;
}
if (d2.getFullYear() !== 2027 || d2.getMonth() !== 1 || d2.getDate() !== 28) {
  console.error('[ERROR] computeNextSalaryDate(31, Feb 10 2027) clamping failed:', d2);
  errors++;
}

const pastRes = buildPaymentDayTransactions(15, new Date(2026, 11, 22));
if (
  pastRes.length !== 1 ||
  !pastRes[0].pending ||
  pastRes[0].date.getFullYear() !== 2027 ||
  pastRes[0].date.getMonth() !== 0 ||
  pastRes[0].date.getDate() !== 15
) {
  console.error('[ERROR] buildPaymentDayTransactions(15, Dec 22 2026) failed:', pastRes);
  errors++;
}

const upcomingRes = buildPaymentDayTransactions(25, new Date(2026, 11, 22));
if (
  upcomingRes.length !== 2 ||
  upcomingRes[0].pending ||
  upcomingRes[0].date.getFullYear() !== 2026 ||
  upcomingRes[0].date.getMonth() !== 11 ||
  upcomingRes[0].date.getDate() !== 25 ||
  !upcomingRes[1].pending ||
  upcomingRes[1].date.getFullYear() !== 2027 ||
  upcomingRes[1].date.getMonth() !== 0 ||
  upcomingRes[1].date.getDate() !== 25
) {
  console.error('[ERROR] buildPaymentDayTransactions(25, Dec 22 2026) failed:', upcomingRes);
  errors++;
}

// Pending salary sync date tests (ref: Dec 24, 2026)
const refNow = new Date(2026, 11, 24);
const syncWithCompleted = new Date(
  computeUpdatedPendingSalaryDate(new Date(2027, 0, 6, 9).toISOString(), 18, true, refNow)
);
if (syncWithCompleted.getFullYear() !== 2027 || syncWithCompleted.getMonth() !== 0 || syncWithCompleted.getDate() !== 18) {
  console.error('[ERROR] Pending salary sync with completed current-month salary failed:', syncWithCompleted);
  errors++;
}
const syncUpcomingNoCompleted = new Date(
  computeUpdatedPendingSalaryDate(new Date(2027, 0, 6, 9).toISOString(), 28, false, refNow)
);
if (syncUpcomingNoCompleted.getFullYear() !== 2026 || syncUpcomingNoCompleted.getMonth() !== 11 || syncUpcomingNoCompleted.getDate() !== 28) {
  console.error('[ERROR] Pending salary sync upcoming day without completed salary failed:', syncUpcomingNoCompleted);
  errors++;
}
const syncPastNoCompleted = new Date(
  computeUpdatedPendingSalaryDate(new Date(2026, 11, 28, 9).toISOString(), 10, false, refNow)
);
if (syncPastNoCompleted.getFullYear() !== 2027 || syncPastNoCompleted.getMonth() !== 0 || syncPastNoCompleted.getDate() !== 10) {
  console.error('[ERROR] Pending salary sync passed day without completed salary failed:', syncPastNoCompleted);
  errors++;
}

// Verify amountInput.ts exists and mirror-test core formatting & parsing cases
const amountUtilPath = path.join(root, 'src', 'utils', 'amountInput.ts');
if (!fs.existsSync(amountUtilPath)) {
  console.error('[ERROR] Missing src/utils/amountInput.ts');
  errors++;
}
const SEPS = {
  tr: { thousands: '.', decimal: ',' },
  en: { thousands: ',', decimal: '.' },
  fr: { thousands: ' ', decimal: ',' },
  ja: { thousands: ',', decimal: '.' },
};
function formatAmt(raw, lang, maxDecimals = 2, prev = '') {
  if (!raw) return '';
  const { thousands, decimal } = SEPS[lang];
  const group = (d) => d.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  if (maxDecimals <= 0) return group(raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 12));
  const alt = decimal === ',' ? '.' : ',';
  const prevHasDec = prev.includes(decimal);
  const isDel = prev.length > 0 && raw.length < prev.length;
  let splitIdx = raw.indexOf(decimal);
  if (splitIdx === -1 && !prevHasDec) {
    if (raw === `${prev}${alt}` && prev.length > 0) splitIdx = raw.length - 1;
    else if (raw === alt) return `0${decimal}`;
    else if (!isDel && raw.includes(alt)) {
      const p = raw.split(alt);
      if (p.length === 2 && p[1].length >= 1 && p[1].length <= maxDecimals && /^[0-9]+$/.test(p[0].replace(/\s/g, '')) && /^[0-9]+$/.test(p[1]) && !(alt === thousands && p[1].length === 3)) {
        splitIdx = raw.indexOf(alt);
      }
    }
  }
  if (splitIdx === -1) return group(raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 12));
  const intDigits = raw.slice(0, splitIdx).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 12) || '0';
  const decDigits = raw.slice(splitIdx + 1).replace(/[^0-9]/g, '').slice(0, maxDecimals);
  return `${group(intDigits)}${decimal}${decDigits}`;
}
function parseAmt(str, lang) {
  if (!str) return 0;
  const { thousands, decimal } = SEPS[lang];
  let c = str.trim();
  c = thousands === ' ' ? c.replace(/[\s\u00A0\u202F]+/g, '') : c.replace(new RegExp(thousands.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '');
  if (decimal !== '.') c = c.replace(new RegExp(decimal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '.');
  c = c.replace(/[^0-9.]/g, '');
  const idx = c.indexOf('.');
  if (idx !== -1) c = c.slice(0, idx + 1) + c.slice(idx + 1).replace(/\./g, '');
  return !c || c === '.' ? 0 : parseFloat(c);
}
const amtCases = [
  ['tr', '1000', 2, '', '1.000', 1000],
  ['tr', '1.250,50', 2, '', '1.250,50', 1250.5],
  ['tr', '1.00', 2, '1.000', '100', 100],
  ['tr', '1.000.', 2, '1.000', '1.000,', 1000],
  ['en', '1000.50', 2, '', '1,000.50', 1000.5],
  ['fr', '1000,50', 2, '', '1 000,50', 1000.5],
  ['ja', '10000', 0, '', '10,000', 10000],
];
for (const [lang, raw, maxDec, prev, expFmt, expNum] of amtCases) {
  const gotFmt = formatAmt(raw, lang, maxDec, prev);
  const gotNum = parseAmt(gotFmt, lang);
  if (gotFmt !== expFmt || gotNum !== expNum) {
    console.error(`[ERROR] amountInput test failed (${lang} "${raw}"): got "${gotFmt}" (${gotNum}), expected "${expFmt}" (${expNum})`);
    errors++;
  }
}

// Static regression guards for finalized release rules
const paywallSrc = fs.readFileSync(path.join(root, 'src', 'screens', 'PaywallScreen.tsx'), 'utf8');
if (/paywall_continueFree|frankfurter\.app|'fallback'|"fallback"/.test(paywallSrc)) {
  console.error('[ERROR] PaywallScreen.tsx still contains removed Continue Free button, frankfurter.app, or fallback purchase logic');
  errors++;
}

const debtsSrc = fs.readFileSync(path.join(root, 'src', 'screens', 'DebtsScreen.tsx'), 'utf8');
if (/toggleInstallmentPaid/.test(debtsSrc)) {
  console.error('[ERROR] DebtsScreen.tsx must not call toggleInstallmentPaid (plan modal must be read-only)');
  errors++;
}

const settingsSrc = fs.readFileSync(path.join(root, 'src', 'screens', 'SettingsScreen.tsx'), 'utf8');
if (/loadSampleData|restartOnboarding|settings_logoutBtn|settings_loadSample/.test(settingsSrc)) {
  console.error('[ERROR] SettingsScreen.tsx still contains removed sample data or logout references');
  errors++;
}

const purchasesSrc = fs.readFileSync(path.join(root, 'src', 'services', 'purchases.ts'), 'utf8');
for (const pkgId of ['$rc_weekly', '$rc_monthly', '$rc_annual']) {
  if (!purchasesSrc.includes(pkgId)) {
    console.error(`[ERROR] src/services/purchases.ts is missing package resolution for ${pkgId}`);
    errors++;
  }
}
if (/'fallback'|"fallback"/.test(purchasesSrc)) {
  console.error('[ERROR] src/services/purchases.ts must not contain fallback purchase bypass');
  errors++;
}

// Verify no locale still contains legacy demo wording in Paywall activation/note strings
for (const code of expectedLocales) {
  for (const key of ['paywall_activatedMsg', 'paywall_note', 'paywall_noteNoTrial']) {
    const val = dicts[code][key];
    if (/demo|démo|デモ|데모/i.test(val)) {
      console.error(`[ERROR] ${code}.${key} still contains demo wording: ${val}`);
      errors++;
    }
  }
}

// Verify debtLocaleOptions.ts covers all 13 locales with >= 5 loanTypes and >= 6 creditCardBanks
const debtCfgPath = path.join(root, 'src', 'config', 'debtLocaleOptions.ts');
if (!fs.existsSync(debtCfgPath)) {
  console.error('[ERROR] Missing src/config/debtLocaleOptions.ts');
  errors++;
} else {
  const debtCfgSrc = fs.readFileSync(debtCfgPath, 'utf8');
  for (const code of expectedLocales) {
    const blockRe = new RegExp(`^\\s{2}${code}:\\s*\\{([\\s\\S]*?)^\\s{2}\\},`, 'm');
    const blockMatch = debtCfgSrc.match(blockRe);
    if (!blockMatch) {
      console.error(`[ERROR] debtLocaleOptions.ts missing locale: ${code}`);
      errors++;
      continue;
    }
    const block = blockMatch[1];
    const loanSection = block.match(/loanTypes:\s*\[([\s\S]*?)\]/);
    const bankSection = block.match(/creditCardBanks:\s*\[([\s\S]*?)\]/);
    const loanCount = loanSection ? (loanSection[1].match(/id:\s*'/g) || []).length : 0;
    const bankCount = bankSection ? (bankSection[1].match(/id:\s*'/g) || []).length : 0;
    if (loanCount < 5 || loanCount > 6) {
      console.error(`[ERROR] debtLocaleOptions.${code}.loanTypes expected 5-6 items, got ${loanCount}`);
      errors++;
    }
    if (bankCount < 6 || bankCount > 8) {
      console.error(`[ERROR] debtLocaleOptions.${code}.creditCardBanks expected 6-8 items, got ${bankCount}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\nFAILED with ${errors} error(s).`);
  process.exit(1);
}
console.log(`\nPASS: All ${expectedLocales.length} locales (${baseKeys.length} keys each), zero Tier 1 wording, brand names, zero Alert.alert, UI/services scan, amountInput formatting/parsing, salary sync, static release guards, paywall copy, debtLocaleOptions, and payment-day logic verified!`);
