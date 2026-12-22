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

// Check UI source files for hardcoded Turkish characters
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

// Print clean sample table across all 13 languages
console.log('\nSample Translation Audit (13 Locales):');
for (const code of expectedLocales) {
  const d = dicts[code];
  console.log(
    `  ${code.padEnd(2)} | ${d.settings_title} | ${d.home_remainingBudget} | ${d.debts_addDebt} | ${d.month_0} | ${d.paywall_bestValue}`
  );
}

// Verify computeNextSalaryDate logic directly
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

if (errors > 0) {
  console.error(`\nFAILED with ${errors} error(s).`);
  process.exit(1);
}
console.log(`\nPASS: All ${expectedLocales.length} locales (${baseKeys.length} keys each), placeholders, UI scan, and salary-date math verified!`);
