// Checks a Shopify storefront locale file (for example locales/ur.json)
// against the key structure of an English source file (en.default.json).
//
// Everything here is pure: no file system and no network, so it can be used
// from the CLI, from tests and from the browser preview.

/** Plural categories that Shopify accepts inside a pluralized key. */
export const PLURAL_CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'];

/**
 * CLDR cardinal plural categories per language. Shopify picks the form with
 * the language's plural rules, so a translation must provide exactly these
 * (plus an optional explicit "zero").
 */
export const LOCALE_PLURALS = {
  ar: ['zero', 'one', 'two', 'few', 'many', 'other'],
  bn: ['one', 'other'],
  en: ['one', 'other'],
  fa: ['one', 'other'],
  hi: ['one', 'other'],
  pa: ['one', 'other'],
  ps: ['one', 'other'],
  sd: ['one', 'other'],
  ur: ['one', 'other'],
};

const PLACEHOLDER_RE = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;
const TAG_RE = /<\/?[A-Za-z][^<>]*>/g;

const STRING_OR_COMMENT_RE = /"(?:[^"\\]|\\.)*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const STRING_OR_TRAILING_COMMA_RE = /"(?:[^"\\]|\\.)*"|,(?=\s*[}\]])/g;

/**
 * Parses the text of a theme locale file. Shopify's own files are not always
 * strict JSON: the admin language editor puts a comment block before the
 * JSON, and Horizon's en.default.json also has // comments and trailing
 * commas. All of these are dropped here, never inside a string. The line
 * breaks of a comment stay, so line numbers in JSON errors still match.
 */
export function parseLocaleText(text) {
  const json = text
    .replace(STRING_OR_COMMENT_RE, (part) => (part[0] === '"' ? part : part.replace(/[^\n]+/g, ' ')))
    .replace(STRING_OR_TRAILING_COMMA_RE, (part) => (part === ',' ? '' : part));
  return JSON.parse(json);
}

/** True when an object is a pluralized key such as { one: '...', other: '...' }. */
export function isPluralGroup(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return (
    keys.length > 0 &&
    keys.includes('other') &&
    keys.every((k) => PLURAL_CATEGORIES.includes(k) && typeof value[k] === 'string')
  );
}

/**
 * Walks a nested locale object.
 * Returns { strings: Map<path, string>, plurals: Map<path, object>, invalid: [{ key, type }] }.
 * Plural forms are listed in `strings` too, as "path.one", "path.other".
 */
export function flatten(obj, prefix = '') {
  const strings = new Map();
  const plurals = new Map();
  const invalid = [];
  const walk = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      const full = path ? `${path}.${key}` : key;
      if (typeof value === 'string') {
        strings.set(full, value);
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        if (isPluralGroup(value)) plurals.set(full, value);
        walk(value, full);
      } else {
        invalid.push({ key: full, type: Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value });
      }
    }
  };
  walk(obj, prefix);
  return { strings, plurals, invalid };
}

/** Sorted, unique placeholder names: "Page {{ number }}" -> ["number"]. */
export function placeholders(text) {
  const names = new Set();
  for (const match of text.matchAll(PLACEHOLDER_RE)) names.add(match[1]);
  return [...names].sort();
}

/** Brace pairs that do not form a valid {{ name }} placeholder, e.g. "{{ count }" or "{ count }}". */
export function brokenPlaceholders(text) {
  const rest = text.replace(PLACEHOLDER_RE, '');
  return /\{\{|\}\}|\{\s*[A-Za-z_]+\s*\}/.test(rest);
}

/** HTML tags in order, with whitespace normalised: ['<a href="{{ link }}">', '</a>']. */
export function htmlTags(text) {
  return [...text.matchAll(TAG_RE)].map((m) => m[0].replace(/\s+/g, ' '));
}

/**
 * Builds the key manifest from an English source locale object.
 * The manifest keeps only structure: key paths, placeholder names, HTML tags
 * and plural groups. It never stores the English text.
 */
export function buildManifest(source, meta = {}) {
  const { strings, plurals, invalid } = flatten(source);
  if (invalid.length) {
    throw new Error(`Source has non-string values: ${invalid.map((i) => i.key).join(', ')}`);
  }
  const keys = {};
  for (const [key, value] of strings) {
    const entry = {};
    const names = placeholders(value);
    if (names.length) entry.placeholders = names;
    const tags = htmlTags(value);
    if (tags.length) entry.tags = tags;
    keys[key] = entry;
  }
  const pluralMap = {};
  for (const [key, value] of plurals) pluralMap[key] = Object.keys(value);
  return { ...meta, keyCount: strings.size, keys, plurals: pluralMap };
}

/** Allowed plural categories for a locale code such as "ur" or "ur-PK". */
export function pluralCategoriesFor(locale) {
  const lang = String(locale || '').toLowerCase().split(/[-_]/)[0];
  return LOCALE_PLURALS[lang] || ['one', 'other'];
}

const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * Compares a translated locale object with a manifest.
 * Returns { errors, warnings, stats } where each problem is { key, code, message }.
 *
 * Options:
 *   locale        target language, used for plural categories (default "ur")
 *   script        optional script check, e.g. urduScriptCheck(allowedLatinWords)
 */
export function checkLocale(target, manifest, options = {}) {
  const locale = options.locale || 'ur';
  const errors = [];
  const warnings = [];
  const add = (list, key, code, message) => list.push({ key, code, message });

  if (!target || typeof target !== 'object' || Array.isArray(target)) {
    add(errors, '', 'type', 'Locale file must contain a JSON object');
    return { errors, warnings, stats: { expected: manifest.keyCount, translated: 0 } };
  }

  const { strings, plurals, invalid } = flatten(target);
  for (const item of invalid) add(errors, item.key, 'type', `Value must be a string or an object, found ${item.type}`);

  const required = pluralCategoriesFor(locale);
  const allowed = new Set([...required, 'zero']);
  const pluralPaths = Object.keys(manifest.plurals || {});
  const isPluralLeaf = (key) => {
    const dot = key.lastIndexOf('.');
    return dot > 0 && pluralPaths.includes(key.slice(0, dot)) && PLURAL_CATEGORIES.includes(key.slice(dot + 1));
  };

  // Plural groups: the translation needs its own language's categories.
  for (const group of pluralPaths) {
    const value = getPath(target, group);
    if (value === undefined) {
      add(errors, group, 'missing', `Missing pluralized key (needs: ${required.join(', ')})`);
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      add(errors, group, 'plural', `Must be an object with plural forms: ${required.join(', ')}`);
      continue;
    }
    for (const category of required) {
      if (typeof value[category] !== 'string') {
        add(errors, `${group}.${category}`, 'plural', `Missing plural form "${category}" (${locale} uses: ${required.join(', ')})`);
      }
    }
    for (const category of Object.keys(value)) {
      if (!allowed.has(category)) {
        add(errors, `${group}.${category}`, 'plural', `Plural form "${category}" is not used by ${locale} (allowed: ${[...allowed].join(', ')})`);
      }
    }
  }

  // Regular keys: same set as the source.
  let translated = 0;
  for (const key of Object.keys(manifest.keys)) {
    if (isPluralLeaf(key)) continue;
    if (!strings.has(key)) add(errors, key, 'missing', 'Missing key');
  }
  for (const key of strings.keys()) {
    if (isPluralLeaf(key)) continue;
    if (!(key in manifest.keys)) add(errors, key, 'extra', 'Key does not exist in the source locale');
  }

  for (const [key, value] of strings) {
    const pluralLeaf = isPluralLeaf(key);
    let spec = manifest.keys[key];
    if (!spec && pluralLeaf) {
      // A form the source does not have (for example "zero"): compare with "other".
      spec = manifest.keys[`${key.slice(0, key.lastIndexOf('.'))}.other`];
    }
    if (!spec) continue;
    // An optional form ("zero" in Urdu) is checked but not counted, so the
    // count never goes above the expected total.
    if (manifest.keys[key] || required.includes(key.slice(key.lastIndexOf('.') + 1))) translated++;

    if (value.trim() === '') {
      add(errors, key, 'empty', 'Value is empty');
      continue;
    }
    if (value !== value.trim()) add(errors, key, 'whitespace', 'Leading or trailing whitespace');
    if (/ {2,}/.test(value)) add(errors, key, 'whitespace', 'Double space');

    const expected = spec.placeholders || [];
    const actual = placeholders(value);
    if (!sameList(expected, actual)) {
      const missing = expected.filter((p) => !actual.includes(p));
      const unexpected = actual.filter((p) => !expected.includes(p));
      const parts = [];
      if (missing.length) parts.push(`missing ${missing.map((p) => `{{ ${p} }}`).join(', ')}`);
      if (unexpected.length) parts.push(`unexpected ${unexpected.map((p) => `{{ ${p} }}`).join(', ')}`);
      add(errors, key, 'placeholder', `Placeholders differ from the source: ${parts.join('; ')}`);
    }
    if (brokenPlaceholders(value)) add(errors, key, 'placeholder', 'Malformed placeholder: keep {{ name }} exactly as in the source, with the name in English');

    const expectedTags = spec.tags || [];
    const actualTags = htmlTags(value);
    if (!sameList(expectedTags, actualTags)) {
      if (!key.endsWith('_html') && actualTags.length) {
        add(errors, key, 'html', 'HTML is only allowed in keys that end in _html (Shopify escapes the others)');
      } else {
        add(errors, key, 'html', `HTML tags differ from the source: expected ${JSON.stringify(expectedTags)}, found ${JSON.stringify(actualTags)}`);
      }
    }

    if (options.script) {
      for (const problem of options.script(value, key)) {
        add(problem.level === 'warning' ? warnings : errors, key, problem.code, problem.message);
      }
    }
  }

  // Key order only affects diffs, so it is a warning.
  const sourceOrder = Object.keys(manifest.keys).filter((k) => strings.has(k));
  const targetOrder = [...strings.keys()].filter((k) => k in manifest.keys);
  const firstDiff = sourceOrder.findIndex((k, i) => targetOrder[i] !== k);
  if (firstDiff !== -1) {
    add(warnings, targetOrder[firstDiff] || '', 'order', `Key order differs from the source, first at "${sourceOrder[firstDiff]}"`);
  }

  const expectedCount = Object.keys(manifest.keys).filter((k) => !isPluralLeaf(k)).length +
    pluralPaths.length * required.length;
  return { errors, warnings, stats: { expected: expectedCount, translated, plurals: plurals.size } };
}

/** Reads "a.b.c" from a nested object. */
export function getPath(obj, path) {
  return path.split('.').reduce((node, key) => (node && typeof node === 'object' ? node[key] : undefined), obj);
}

/** Writes "a.b.c" into a nested object, creating objects on the way. */
export function setPath(obj, path, value) {
  const parts = path.split('.');
  let node = obj;
  for (const part of parts.slice(0, -1)) {
    if (!node[part] || typeof node[part] !== 'object') node[part] = {};
    node = node[part];
  }
  node[parts[parts.length - 1]] = value;
  return obj;
}

/**
 * Keys of `source` (a full English locale object) that `target` lacks,
 * returned as a nested object with the English text, ready to translate.
 */
export function missingFromSource(target, source) {
  const out = {};
  const { strings } = flatten(source);
  const have = flatten(target).strings;
  for (const [key, value] of strings) {
    if (!have.has(key)) setPath(out, key, value);
  }
  return out;
}
