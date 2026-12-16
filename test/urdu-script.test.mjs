import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urduScriptCheck, visibleText } from '../lib/urdu-script.mjs';

const check = urduScriptCheck(['SKU', '3D']);
const codes = (value) => check(value).map((p) => p.code);

test('clean Urdu text passes', () => {
  assert.deepEqual(codes('آپ کی کارٹ خالی ہے۔'), []);
  assert.deepEqual(codes('کیا آپ کا اکاؤنٹ ہے؟'), []);
  assert.deepEqual(codes('ٹیکس، ڈسکاؤنٹ اور شپنگ'), []);
});

test('Arabic lookalike letters are reported', () => {
  const arabicYeh = String.fromCodePoint(0x064a);
  const arabicKaf = String.fromCodePoint(0x0643);
  const arabicHeh = String.fromCodePoint(0x0647);
  assert.deepEqual(codes(`کارٹ ${arabicYeh}`), ['arabic-letter']);
  assert.deepEqual(codes(`${arabicKaf}ارٹ`), ['arabic-letter']);
  assert.deepEqual(codes(`صفح${arabicHeh}`), ['arabic-letter']);
});

test('Eastern Arabic and Urdu digits are reported', () => {
  assert.deepEqual(codes('صفحہ \u{06F1}'), ['digits']);
  assert.deepEqual(codes('صفحہ \u{0661}'), ['digits']);
});

test('Latin words are reported unless allowlisted', () => {
  assert.deepEqual(codes('Add to cart'), ['latin']);
  assert.deepEqual(codes('SKU'), []);
  assert.deepEqual(codes('3D ماڈل'), []);
  assert.match(check('Add کارٹ')[0].message, /Add/);
});

test('placeholders and HTML attributes are not treated as untranslated text', () => {
  assert.equal(visibleText('<a href="{{ link }}" class="link">لاگ ان</a>').includes('href'), false);
  assert.deepEqual(codes('<a href="{{ link }}" class="link underlined-link">لاگ ان کریں</a>۔'), []);
});

test('ASCII punctuation after Urdu text is reported', () => {
  assert.deepEqual(codes('آپ کی کارٹ خالی ہے.'), ['punctuation']);
  assert.deepEqual(codes('پاس ورڈ بھول گئے?'), ['punctuation']);
  assert.deepEqual(codes('ٹیکس, شپنگ'), ['punctuation']);
  assert.deepEqual(codes('لوڈ ہو رہا ہے...'), []);
});

test('direction marks are a warning, not an error', () => {
  const problems = check('کارٹ\u{200F}');
  assert.equal(problems.length, 1);
  assert.equal(problems[0].level, 'warning');
});
