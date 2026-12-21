import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildManifest,
  checkLocale,
  flatten,
  htmlTags,
  isPluralGroup,
  missingFromSource,
  parseLocaleText,
  placeholders,
  pluralCategoriesFor,
  brokenPlaceholders,
} from '../lib/locale-check.mjs';

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const en = load('en.sample.json');
const manifest = buildManifest(en, { theme: 'Sample' });
const codes = (report, key) => report.errors.filter((e) => !key || e.key === key).map((e) => e.code);

test('placeholders returns sorted unique names and ignores spacing', () => {
  assert.deepEqual(placeholders('{{ b }} and {{a}} and {{  b  }}'), ['a', 'b']);
  assert.deepEqual(placeholders('No placeholders'), []);
});

test('brokenPlaceholders spots unbalanced or single braces', () => {
  assert.equal(brokenPlaceholders('Page {{ number }}'), false);
  assert.equal(brokenPlaceholders('Page {{ number }'), true);
  assert.equal(brokenPlaceholders('Page { number }'), true);
});

test('htmlTags keeps tags in order with normalised whitespace', () => {
  assert.deepEqual(htmlTags('<a  href="x"\n class="y">Hi</a>'), ['<a href="x" class="y">', '</a>']);
});

test('isPluralGroup needs plural categories only, including "other"', () => {
  assert.equal(isPluralGroup({ one: 'a', other: 'b' }), true);
  assert.equal(isPluralGroup({ one: 'a' }), false);
  assert.equal(isPluralGroup({ other: 'b', title: 'c' }), false);
});

test('flatten lists strings, plural groups and invalid values', () => {
  const { strings, plurals, invalid } = flatten({ a: { b: 'x', n: { one: '1', other: '2' } }, bad: 3 });
  assert.deepEqual([...strings.keys()], ['a.b', 'a.n.one', 'a.n.other']);
  assert.deepEqual([...plurals.keys()], ['a.n']);
  assert.deepEqual(invalid, [{ key: 'bad', type: 'number' }]);
});

test('buildManifest stores structure but never the English text', () => {
  assert.equal(manifest.keyCount, 6);
  assert.deepEqual(manifest.keys['general.page'], { placeholders: ['number'] });
  assert.deepEqual(manifest.keys['general.login_html'].tags, ['<a href="{{ link }}" class="link">', '</a>']);
  assert.deepEqual(manifest.plurals, { 'cart.count': ['one', 'other'] });
  assert.equal(JSON.stringify(manifest).includes('Your cart is empty'), false);
});

test('pluralCategoriesFor uses CLDR rules and region codes', () => {
  assert.deepEqual(pluralCategoriesFor('ur'), ['one', 'other']);
  assert.deepEqual(pluralCategoriesFor('ur-PK'), ['one', 'other']);
  assert.equal(pluralCategoriesFor('ar').length, 6);
});

test('a correct translation passes', () => {
  const report = checkLocale(load('ur.sample.json'), manifest);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.stats.translated, 6);
  assert.equal(report.stats.expected, 6);
});

test('a broken translation reports every problem', () => {
  const report = checkLocale(load('ur.broken.json'), manifest);
  assert.deepEqual(codes(report, 'general.page'), ['placeholder', 'placeholder']);
  assert.deepEqual(codes(report, 'general.login_html'), ['placeholder', 'html']);
  assert.deepEqual(codes(report, 'general.typo'), ['extra']);
  assert.deepEqual(codes(report, 'cart.empty'), ['missing']);
  assert.deepEqual(codes(report, 'cart.count.one'), ['plural']);
});

test('placeholder message names the missing and unexpected placeholders', () => {
  const report = checkLocale(load('ur.broken.json'), manifest);
  const message = report.errors.find((e) => e.key === 'general.page').message;
  assert.match(message, /missing \{\{ number \}\}/);
});

test('plural forms the language does not use are rejected, an explicit zero is allowed', () => {
  const ur = load('ur.sample.json');
  ur.cart.count.few = '{{ count }} آئٹمز';
  ur.cart.count.zero = 'کوئی آئٹم نہیں {{ count }}';
  const report = checkLocale(ur, manifest);
  assert.deepEqual(report.errors.map((e) => `${e.key}:${e.code}`), ['cart.count.few:plural']);
});

test('an optional zero form is checked but does not push translated above expected', () => {
  const ur = load('ur.sample.json');
  ur.cart.count.zero = 'کوئی آئٹم نہیں {{ count }}';
  const report = checkLocale(ur, manifest);
  assert.deepEqual(report.errors, []);
  assert.equal(report.stats.translated, 6);
  assert.equal(report.stats.expected, 6);
  ur.cart.count.zero = 'کوئی آئٹم نہیں';
  assert.deepEqual(codes(checkLocale(ur, manifest), 'cart.count.zero'), ['placeholder']);
});

test('a pluralized key written as a plain string is an error', () => {
  const ur = load('ur.sample.json');
  ur.cart.count = '{{ count }} آئٹمز';
  const report = checkLocale(ur, manifest);
  assert.ok(report.errors.some((e) => e.key === 'cart.count' && e.code === 'plural'));
});

test('HTML in a key without the _html suffix is an error', () => {
  const ur = load('ur.sample.json');
  ur.cart.empty = '<b>آپ کی کارٹ خالی ہے</b>';
  assert.deepEqual(codes(checkLocale(ur, manifest), 'cart.empty'), ['html']);
});

test('empty values, stray whitespace and non-string values are errors', () => {
  const ur = load('ur.sample.json');
  ur.general.search = '  ';
  ur.cart.empty = ' آپ کی  کارٹ خالی ہے';
  ur.general.page = 7;
  const report = checkLocale(ur, manifest);
  assert.deepEqual(codes(report, 'general.search'), ['empty']);
  assert.deepEqual(codes(report, 'cart.empty'), ['whitespace', 'whitespace']);
  assert.ok(codes(report, 'general.page').includes('type'));
});

test('key order differences are only a warning', () => {
  const ur = load('ur.sample.json');
  const reordered = { cart: ur.cart, general: ur.general };
  const report = checkLocale(reordered, manifest);
  assert.deepEqual(report.errors, []);
  assert.equal(report.warnings[0].code, 'order');
});

test('a file that is not an object fails early', () => {
  assert.equal(checkLocale([], manifest).errors[0].code, 'type');
});

test('missingFromSource returns the English text of untranslated keys', () => {
  const ur = load('ur.sample.json');
  delete ur.cart.empty;
  assert.deepEqual(missingFromSource(ur, en), { cart: { empty: 'Your cart is empty' } });
});

test('comments and trailing commas in theme files are accepted', () => {
  const header = '/*\n * IMPORTANT: The contents of this file are "auto-generated".\n */\n';
  assert.deepEqual(parseLocaleText(`${header}{ "general": { "search": "/* kept */ a, } \\" , ]", }, }`), {
    general: { search: '/* kept */ a, } " , ]' },
  });
  assert.deepEqual(parseLocaleText('{\n  // for screen readers, "main"\n  "a": "https://b", // last\n}'), { a: 'https://b' });
});

test('locale text with a real syntax error still fails', () => {
  assert.throws(() => parseLocaleText('{ "a": }'), SyntaxError);
  assert.throws(() => parseLocaleText('{ "a": "b",, }'), SyntaxError);
  assert.throws(() => parseLocaleText('{ "a": "b" "c": "d" }'), SyntaxError);
});
