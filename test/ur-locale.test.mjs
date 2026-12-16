import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLocale, flatten } from '../lib/locale-check.mjs';
import { urduScriptCheck } from '../lib/urdu-script.mjs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const raw = read('locales/ur.json');
const ur = JSON.parse(raw);
const manifest = JSON.parse(read('source/dawn-keys.json'));
const allow = JSON.parse(read('config/latin-allowlist.json'));

test('locales/ur.json is UTF-8 JSON without a byte order mark, two-space indented', () => {
  assert.notEqual(raw.charCodeAt(0), 0xfeff);
  assert.equal(raw, JSON.stringify(ur, null, 2) + '\n');
});

test('locales/ur.json matches every Dawn key, placeholder, HTML tag and plural form', () => {
  const report = checkLocale(ur, manifest, { locale: 'ur', script: urduScriptCheck(allow.words) });
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.stats.translated, manifest.keyCount);
});

test('every value is translated: nothing is left identical to a key name or empty', () => {
  const { strings } = flatten(ur);
  for (const [key, value] of strings) {
    assert.notEqual(value.trim(), '', key);
    assert.notEqual(value, key.split('.').pop(), key);
  }
});

test('the manifest is internally consistent', () => {
  assert.equal(Object.keys(manifest.keys).length, manifest.keyCount);
  for (const [group, forms] of Object.entries(manifest.plurals)) {
    for (const form of forms) assert.ok(`${group}.${form}` in manifest.keys, `${group}.${form}`);
  }
});

test('the Latin allowlist only holds words that are actually used', () => {
  const text = JSON.stringify(ur);
  for (const word of allow.words) assert.match(text, new RegExp(`\\b${word}\\b`), word);
});
