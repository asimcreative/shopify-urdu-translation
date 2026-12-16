import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const app = readFileSync(new URL('js/app.js', root), 'utf8');

test('the preview page has its SEO and sharing tags', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/asimcreative\.github\.io\/shopify-urdu-translation\/">/);
  assert.match(html, /<meta name="description" content="[^"]{80,}">/);
  assert.match(html, /<meta property="og:title"/);
  assert.match(html, /<meta name="viewport"/);
  assert.ok(existsSync(new URL('.nojekyll', root)));
});

test('the preview page loads only local files', () => {
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^https?:/.test(url)) {
      assert.match(url, /^https:\/\/(asimcreative\.github\.io|github\.com\/asimcreative|www\.asimsaleem\.dev)/, url);
      continue;
    }
    if (url.startsWith('#') || url === './') continue;
    assert.ok(existsSync(new URL(url, root)), `missing file: ${url}`);
  }
  for (const [, url] of app.matchAll(/fetch\('([^']+)'\)/g)) {
    assert.ok(existsSync(new URL(url, root)), `missing file: ${url}`);
  }
});

test('every data-t key in the storefront mock exists in ur.json', async () => {
  const { getPath } = await import('../lib/locale-check.mjs');
  const ur = JSON.parse(readFileSync(new URL('locales/ur.json', root), 'utf8'));
  const keys = [...html.matchAll(/data-t="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 30);
  for (const key of keys) assert.notEqual(getPath(ur, key), undefined, key);
});

test('the footer credits the author and links the source', () => {
  assert.match(html, /Built by <a href="https:\/\/www\.asimsaleem\.dev">Asim Saleem<\/a>/);
  assert.match(html, /https:\/\/github\.com\/asimcreative\/shopify-urdu-translation/);
});
