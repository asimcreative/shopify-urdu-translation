import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixture = (name) => path.join(root, 'test', 'fixtures', name);
const run = (...args) => spawnSync(process.execPath, [path.join(root, 'scripts', 'check.mjs'), ...args], { encoding: 'utf8' });

test('exits 0 for a valid translation checked against an English source', () => {
  const result = run('--target', fixture('ur.sample.json'), '--source', fixture('en.sample.json'));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /6\/6 strings, 0 error\(s\)/);
});

test('exits 1 and lists errors for a broken translation', () => {
  const result = run('--target', fixture('ur.broken.json'), '--source', fixture('en.sample.json'));
  assert.equal(result.status, 1);
  assert.match(result.stdout, /general\.page\s+\[placeholder\]/);
  assert.match(result.stdout, /cart\.empty\s+\[missing\]/);
});

test('--json prints a machine readable report', () => {
  const result = run('--target', fixture('ur.broken.json'), '--source', fixture('en.sample.json'), '--json');
  const report = JSON.parse(result.stdout);
  assert.ok(report.errors.length > 0);
});

test('--missing-out writes the untranslated keys in English', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ur-check-'));
  try {
    const out = path.join(dir, 'todo.json');
    run('--target', fixture('ur.broken.json'), '--source', fixture('en.sample.json'), '--missing-out', out);
    const todo = JSON.parse(readFileSync(out, 'utf8'));
    assert.deepEqual(todo, { cart: { count: { one: '{{ count }} item' }, empty: 'Your cart is empty' } });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("--source accepts a theme file with Shopify's auto-generated comment header", () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ur-check-'));
  try {
    const source = path.join(dir, 'en.default.json');
    const header = '/*\n * IMPORTANT: The contents of this file are auto-generated.\n */\n';
    writeFileSync(source, header + readFileSync(fixture('en.sample.json'), 'utf8'));
    const result = run('--target', fixture('ur.sample.json'), '--source', source);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('exits 2 when the file cannot be read', () => {
  const result = run('--target', fixture('does-not-exist.json'));
  assert.equal(result.status, 2);
});
