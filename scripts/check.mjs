#!/usr/bin/env node
// Checks locales/ur.json against the Dawn key manifest, or against any
// English en.default.json you pass with --source.
//
//   node scripts/check.mjs                                   # ur.json vs source/dawn-keys.json
//   node scripts/check.mjs --source path/to/en.default.json  # vs your theme's English file
//   node scripts/check.mjs --source en.default.json --missing-out todo.json
//   node scripts/check.mjs --target other/ur.json --json
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildManifest, checkLocale, missingFromSource, parseLocaleText } from '../lib/locale-check.mjs';
import { urduScriptCheck } from '../lib/urdu-script.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const { values } = parseArgs({
  options: {
    target: { type: 'string', default: path.join(root, 'locales', 'ur.json') },
    manifest: { type: 'string', default: path.join(root, 'source', 'dawn-keys.json') },
    source: { type: 'string' },
    locale: { type: 'string', default: 'ur' },
    'missing-out': { type: 'string' },
    'no-script': { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

if (values.help) {
  console.log(`Usage: node scripts/check.mjs [options]

  --target <file>       translated locale to check (default: locales/ur.json)
  --manifest <file>     key manifest (default: source/dawn-keys.json)
  --source <file>       compare with an English en.default.json instead of the manifest
  --locale <code>       language for plural rules (default: ur)
  --missing-out <file>  with --source: write the missing keys, in English, to translate
  --no-script           skip the Urdu script and punctuation checks
  --json                print the report as JSON`);
  process.exit(0);
}

const readJson = async (file) => {
  const text = await readFile(file, 'utf8');
  if (text.charCodeAt(0) === 0xfeff) throw new Error(`${file} starts with a byte order mark; save it as UTF-8 without BOM`);
  try {
    return parseLocaleText(text);
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${error.message}`);
  }
};

try {
  const target = await readJson(values.target);
  let manifest;
  let source;
  if (values.source) {
    source = await readJson(values.source);
    manifest = buildManifest(source);
  } else {
    manifest = await readJson(values.manifest);
  }

  let script;
  if (!values['no-script'] && values.locale.toLowerCase().startsWith('ur')) {
    const allow = await readJson(path.join(root, 'config', 'latin-allowlist.json'));
    script = urduScriptCheck(allow.words);
  }

  const report = checkLocale(target, manifest, { locale: values.locale, script });

  if (values['missing-out']) {
    if (!source) throw new Error('--missing-out needs --source');
    const missing = missingFromSource(target, source);
    await writeFile(values['missing-out'], JSON.stringify(missing, null, 2) + '\n');
  }

  const rel = (file) => path.relative(process.cwd(), file) || file;
  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const against = values.source ? rel(values.source) : `${manifest.theme || 'manifest'} ${manifest.version || ''}`.trim();
    console.log(`Checking ${rel(values.target)} against ${against}`);
    for (const e of report.errors) console.log(`  error    ${e.key || '(file)'}  [${e.code}] ${e.message}`);
    for (const w of report.warnings) console.log(`  warning  ${w.key || '(file)'}  [${w.code}] ${w.message}`);
    const { expected, translated } = report.stats;
    console.log(`${translated}/${expected} strings, ${report.errors.length} error(s), ${report.warnings.length} warning(s)`);
    if (values['missing-out']) console.log(`Missing keys written to ${rel(values['missing-out'])}`);
  }
  process.exitCode = report.errors.length ? 1 : 0;
} catch (error) {
  console.error(`check failed: ${error.message}`);
  process.exitCode = 2;
}
