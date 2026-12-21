#!/usr/bin/env node
// Downloads Dawn's English storefront locale into .cache/ (ignored by git),
// so you can compare locales/ur.json with the latest Dawn release:
//
//   npm run check:upstream            # fetch main, then check
//   node scripts/fetch-dawn.mjs --ref v15.4.0
//
// Dawn's files are never committed to this repository.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseLocaleText } from '../lib/locale-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({
  options: {
    ref: { type: 'string', default: 'main' },
    out: { type: 'string', default: path.join(root, '.cache', 'en.default.json') },
  },
});

const base = `https://raw.githubusercontent.com/Shopify/dawn/${encodeURIComponent(values.ref)}`;

async function get(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'shopify-urdu-translation-checker' } });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return response.text();
}

try {
  const locale = await get(`${base}/locales/en.default.json`);
  parseLocaleText(locale);
  let version = 'unknown';
  try {
    const schema = JSON.parse(await get(`${base}/config/settings_schema.json`));
    version = schema.find((s) => s.name === 'theme_info')?.theme_version || version;
  } catch {
    // The version is only informational.
  }
  await mkdir(path.dirname(values.out), { recursive: true });
  await writeFile(values.out, locale);
  console.log(`Saved Dawn ${version} (${values.ref}) en.default.json to ${path.relative(process.cwd(), values.out)}`);
} catch (error) {
  console.error(`Could not download Dawn's locale: ${error.message}`);
  process.exitCode = 1;
}
