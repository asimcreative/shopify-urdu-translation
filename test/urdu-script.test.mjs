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

test('letter shapes copied from a PDF are reported with their normal letters', () => {
  // U+FB90 is kaf in its initial shape, U+FE8E final alef, U+FEAD isolated reh.
  const problems = check('\u{FB90}\u{FE8E}\u{FEAD}ٹ خالی ہے');
  assert.deepEqual(problems.map((p) => p.code), ['presentation-form']);
  assert.ok(problems[0].message.endsWith('\u{FB90}\u{FE8E}\u{FEAD} \u{2192} \u{06A9}\u{0627}\u{0631}'));
  // The suggestion uses Urdu yeh, not the Arabic yeh that NFKC gives.
  assert.ok(check('\u{FEF1}')[0].message.endsWith('\u{06CC}'));
  // Symbols that have no other spelling are fine.
  assert.deepEqual(codes('محمد \u{FDFA}'), []);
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

test('HTML entities in _html strings are not untranslated text', () => {
  const value = 'ٹیکس&nbsp;اور &amp; شپنگ &#x200F;';
  assert.deepEqual(check(value, 'cart.note_html'), []);
  assert.deepEqual(check(value, 'cart.items_html.other'), []);
  // Shopify escapes other keys, so there the entity shows up on screen as typed.
  assert.match(check(value, 'cart.note')[0].message, /nbsp, amp/);
  // A bare "&" hides nothing.
  assert.deepEqual(check('A&B', 'cart.note_html').map((p) => p.code), ['latin']);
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
