#!/usr/bin/env node
// Rebuilds source/dawn-keys.json from an English en.default.json.
//
//   node scripts/build-manifest.mjs .cache/en.default.json --version 16.2.0 --commit <sha>
//
// The manifest stores key paths, placeholder names, HTML tags and plural
// groups only. The English text itself is not copied.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildManifest, parseLocaleText } from '../lib/locale-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    version: { type: 'string' },
    commit: { type: 'string' },
    out: { type: 'string', default: path.join(root, 'source', 'dawn-keys.json') },
  },
});

const input = positionals[0] || path.join(root, '.cache', 'en.default.json');
const source = parseLocaleText((await readFile(input, 'utf8')).replace(/^﻿/, ''));

const meta = {
  theme: 'Dawn',
  version: values.version || 'unknown',
  locale: 'en.default.json',
  source: values.commit
    ? `https://github.com/Shopify/dawn/blob/${values.commit}/locales/en.default.json`
    : 'https://github.com/Shopify/dawn/blob/main/locales/en.default.json',
  note: 'Structure only: key paths, Liquid placeholders, HTML tags and plural groups. No English text.',
};

const manifest = buildManifest(source, meta);

// One key per line keeps the manifest short and its diffs readable.
function formatManifest(m) {
  const lines = ['{'];
  for (const [k, v] of Object.entries(m)) {
    if (k === 'keys' || k === 'plurals') continue;
    lines.push(`  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  }
  const block = (name, obj, last) => {
    const entries = Object.entries(obj);
    lines.push(`  ${JSON.stringify(name)}: {`);
    entries.forEach(([k, v], i) => lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)}${i < entries.length - 1 ? ',' : ''}`));
    lines.push(last ? '  }' : '  },');
  };
  block('keys', m.keys, false);
  block('plurals', m.plurals, true);
  lines.push('}');
  return lines.join('\n') + '\n';
}

await writeFile(values.out, formatManifest(manifest));
console.log(`Wrote ${path.relative(process.cwd(), values.out)}: ${manifest.keyCount} keys, ${Object.keys(manifest.plurals).length} plural groups`);
