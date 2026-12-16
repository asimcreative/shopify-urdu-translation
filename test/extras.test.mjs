import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const css = read('extras/assets/ur-rtl.css');
const snippet = read('extras/snippets/urdu-rtl.liquid');

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');

test('ur-rtl.css has balanced braces', () => {
  const body = stripComments(css);
  assert.equal((body.match(/\{/g) || []).length, (body.match(/\}/g) || []).length);
});

test('every ur-rtl.css rule is scoped to the Urdu storefront', () => {
  const selectors = stripComments(css)
    .split('}')
    .map((block) => block.split('{')[0].trim())
    .filter(Boolean);
  assert.ok(selectors.length > 5);
  for (const group of selectors) {
    for (const selector of group.split(/,(?![^(]*\))/)) {
      assert.match(selector.trim(), /^html\[(lang="ur"|dir="rtl")\]/, selector.trim());
    }
  }
});

test('ur-rtl.css loads nothing from other sites', () => {
  assert.doesNotMatch(css, /https?:|@import/);
});

test('the urdu-rtl snippet only outputs on the Urdu storefront', () => {
  const code = snippet.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/, '');
  assert.match(code, /\{%-?\s*if request\.locale\.iso_code == 'ur'\s*-?%\}/);
  const opens = (code.match(/\{%-?\s*if\b/g) || []).length;
  const closes = (code.match(/\{%-?\s*endif\b/g) || []).length;
  assert.equal(opens, closes);
  assert.match(code, /'ur-rtl\.css' \| asset_url \| stylesheet_tag/);
});
