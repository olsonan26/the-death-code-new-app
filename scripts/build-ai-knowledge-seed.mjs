import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();

function read(filePath) {
  return fs.readFileSync(path.join(ROOT, filePath), 'utf8');
}

function ensureDir(dirPath) {
  fs.mkdirSync(path.join(ROOT, dirPath), { recursive: true });
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function shortSummary(text, max = 220) {
  const plain = stripHtml(text);
  if (plain.length <= max) return plain;
  return `${plain.slice(0, max).trimEnd()}...`;
}

function sqlEscape(value) {
  return String(value ?? '').replace(/'/g, "''");
}

function extractConstObject(source, constName) {
  const needle = `const ${constName} =`;
  const start = source.indexOf(needle);
  if (start === -1) throw new Error(`Could not find ${constName}`);

  const braceStart = source.indexOf('{', start);
  if (braceStart === -1) throw new Error(`Could not find opening brace for ${constName}`);

  let i = braceStart;
  let depth = 0;
  let quote = null;
  let escaping = false;
  let inTemplateExpr = 0;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (quote) {
      if (escaping) {
        escaping = false;
      } else if (ch === '\\') {
        escaping = true;
      } else if (quote === '`' && ch === '$' && next === '{') {
        inTemplateExpr += 1;
        i += 1;
      } else if (quote === '`' && ch === '}' && inTemplateExpr > 0) {
        inTemplateExpr -= 1;
      } else if (ch === quote && inTemplateExpr === 0) {
        quote = null;
      }
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      const nl = source.indexOf('\n', i + 2);
      i = nl === -1 ? source.length : nl + 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end === -1 ? source.length : end + 2;
      continue;
    }

    if (ch === '{') depth += 1;
    if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(braceStart, i + 1);
      }
    }

    i += 1;
  }

  throw new Error(`Could not extract ${constName}`);
}

function evaluateObjectLiteral(literal, exportName = '__result') {
  const sandbox = {};
  vm.createContext(sandbox);
  const code = `const VALUE = ${literal}; globalThis.${exportName} = VALUE;`;
  vm.runInContext(code, sandbox);
  return sandbox[exportName];
}

function evaluateNameDescriptions(source) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  return sandbox.window.NameDescriptions;
}

function loadKnowledge() {
  const scriptSource = read('script.js');
  const yearEssSource = read('year-ess.js');
  const nameSource = read('name-descriptions.js');
  const loveMatchSource = read('love-match-data.js');

  const PY_DESCRIPTIONS = evaluateObjectLiteral(extractConstObject(scriptSource, 'PY_DESCRIPTIONS'));
  const PM_DESCRIPTIONS = evaluateObjectLiteral(extractConstObject(scriptSource, 'PM_DESCRIPTIONS'));
  const YE_DESCRIPTIONS = evaluateObjectLiteral(extractConstObject(yearEssSource, 'YE_DESCRIPTIONS'));
  const LOVE_MATCH = evaluateObjectLiteral(extractConstObject(loveMatchSource, 'LOVE_MATCH'));
  const NameDescriptions = evaluateNameDescriptions(nameSource);

  return {
    PY_DESCRIPTIONS,
    PM_DESCRIPTIONS,
    YE_DESCRIPTIONS,
    LOVE_MATCH,
    NameDescriptions,
  };
}

function buildRows() {
  const {
    PY_DESCRIPTIONS,
    PM_DESCRIPTIONS,
    YE_DESCRIPTIONS,
    LOVE_MATCH,
    NameDescriptions,
  } = loadKnowledge();

  const rows = [];

  for (const [num, text] of Object.entries(PY_DESCRIPTIONS)) {
    rows.push({
      domain: 'personal_year',
      lookup_key: `personal_year:${num}`,
      title: `Personal Year ${num}`,
      summary_short: shortSummary(text),
      summary_full: stripHtml(text),
      metadata_json: { number: Number(num) },
      source_file: 'script.js',
    });
  }

  for (const [py, months] of Object.entries(PM_DESCRIPTIONS)) {
    for (const [monthName, text] of Object.entries(months)) {
      rows.push({
        domain: 'personal_month',
        lookup_key: `personal_month:${py}:${monthName}`,
        title: `Personal Year ${py} - ${monthName}`,
        summary_short: shortSummary(text),
        summary_full: stripHtml(text),
        metadata_json: { personal_year: Number(py), month_name: monthName },
        source_file: 'script.js',
      });
    }
  }

  for (const [num, html] of Object.entries(NameDescriptions.fullName || {})) {
    rows.push({
      domain: 'name_full',
      lookup_key: `name_full:${num}`,
      title: `Full Name ${num}`,
      summary_short: shortSummary(html),
      summary_full: stripHtml(html),
      metadata_json: { number: Number(num), field: 'fullName' },
      source_file: 'name-descriptions.js',
    });
  }

  for (const [num, html] of Object.entries(NameDescriptions.firstName || {})) {
    rows.push({
      domain: 'name_first',
      lookup_key: `name_first:${num}`,
      title: `First Name ${num}`,
      summary_short: shortSummary(html),
      summary_full: stripHtml(html),
      metadata_json: { number: Number(num), field: 'firstName' },
      source_file: 'name-descriptions.js',
    });
  }

  for (const [num, text] of Object.entries(YE_DESCRIPTIONS)) {
    rows.push({
      domain: 'year_essence',
      lookup_key: `year_essence:${num}`,
      title: `Year Essence ${num}`,
      summary_short: shortSummary(text),
      summary_full: stripHtml(text),
      metadata_json: { number: Number(num) },
      source_file: 'year-ess.js',
    });
  }

  for (const [a, matchMap] of Object.entries(LOVE_MATCH)) {
    for (const [b, text] of Object.entries(matchMap)) {
      rows.push({
        domain: 'love_match',
        lookup_key: `love_match:${a}:${b}`,
        title: `Love Match ${a} to ${b}`,
        summary_short: shortSummary(text),
        summary_full: stripHtml(text),
        metadata_json: { from: Number(a), to: Number(b) },
        source_file: 'love-match-data.js',
      });
    }
  }

  return rows;
}

function writeSeedSql(rows) {
  const outPath = path.join(ROOT, 'supabase', 'AI_KNOWLEDGE_SEED.sql');
  const values = rows.map((row) => {
    const metadata = sqlEscape(JSON.stringify(row.metadata_json));
    return `('${sqlEscape(row.domain)}','${sqlEscape(row.lookup_key)}','${sqlEscape(row.title)}','${sqlEscape(row.summary_short)}','${sqlEscape(row.summary_full)}','${metadata}'::jsonb,'${sqlEscape(row.source_file)}')`;
  });

  const sql = [
    '-- AUTO-GENERATED by scripts/build-ai-knowledge-seed.mjs',
    '-- Run this after AI_ASSISTANT_SCHEMA.sql',
    '',
    'truncate table assistant_meaning_library;',
    '',
    'insert into assistant_meaning_library (domain, lookup_key, title, summary_short, summary_full, metadata_json, source_file)',
    'values',
    values.join(',\n'),
    ';',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, sql, 'utf8');
}

function main() {
  ensureDir('supabase');
  const rows = buildRows();
  writeSeedSql(rows);
  fs.writeFileSync(
    path.join(ROOT, 'supabase', 'ai-knowledge-preview.json'),
    JSON.stringify(rows, null, 2),
    'utf8'
  );
  console.log(`Generated ${rows.length} meaning-library rows.`);
}

main();
