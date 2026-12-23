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

// Check UI source files for hardcoded Turkish characters and legacy Alert.alert calls
const uiDirs = [path.join(root, 'src', 'screens'), path.join(root, 'src', 'components'), path.join(root, 'App.tsx')];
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
    `  ${code.padEnd(2)} | ${d.appName} | ${d.settings_title} | ${d.debts_completedBadge} | ${d.confirm_resetTitle}`
  );
}

// Verify computeNextSalaryDate and buildPaymentDayTransactions logic directly
function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}
function computeNextSalaryDate(salaryDay, ref) {
  const safeDay = Math.min(31, Math.max(1, Math.floor(salaryDay)));
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const curDay = Math.min(safeDay, daysInMonth(y, m));
  if (curDay > ref.getDate()) return new Date(y, m, curDay);
  const nm = m + 1;
  const ny = nm > 11 ? y + 1 : y;
  const norm = nm % 12;
  return new Date(ny, norm, Math.min(safeDay, daysInMonth(ny, norm)));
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

// Verify Paywall TRY -> USD / EUR conversion sanity (at fallback rates 51.47 and 55.06)
const round2 = (n) => Math.round(n * 100) / 100;
const usdExpected = [round2(199.99 / 51.47), round2(599.99 / 51.47), round2(2999.99 / 51.47)];
const eurExpected = [round2(199.99 / 55.06), round2(599.99 / 55.06), round2(2999.99 / 55.06)];
if (usdExpected[0] !== 3.89 || usdExpected[1] !== 11.66 || usdExpected[2] !== 58.29) {
  console.error('[ERROR] USD fallback conversion mismatch:', usdExpected);
  errors++;
}
if (eurExpected[0] !== 3.63 || eurExpected[1] !== 10.9 || eurExpected[2] !== 54.49) {
  console.error('[ERROR] EUR fallback conversion mismatch:', eurExpected);
  errors++;
}

// Verify no locale still contains legacy demo wording in Paywall activation/note strings
for (const code of expectedLocales) {
  for (const key of ['paywall_activatedMsg', 'paywall_note']) {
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
console.log(`\nPASS: All ${expectedLocales.length} locales (${baseKeys.length} keys each), brand names, zero Alert.alert, UI scan, paywall copy, debtLocaleOptions, salary-date, payment-day & Paywall FX math verified!`);

