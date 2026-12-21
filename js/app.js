// Preview page: renders a Dawn-style storefront from locales/ur.json, checks
// pasted locale files with the same checker as `npm test`, and lists every
// string. No dependencies, nothing leaves the browser.
import { checkLocale, flatten, getPath, parseLocaleText } from '../lib/locale-check.mjs';
import { urduScriptCheck } from '../lib/urdu-script.mjs';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const state = {
  dict: null,
  repoText: '',
  manifest: null,
  script: null,
  candidate: null,
  count: 3,
};

const SAMPLE_VALUES = {
  price: 'Rs.2,999.00',
  link: '#preview',
  quantity: '3',
  product: 'کڑھائی والا لان سوٹ',
  location_name: 'ڈی ایچ اے، کراچی',
  terms: 'لان',
};

const plural = new Intl.PluralRules('ur');

/* ---------- Theme toggle ---------- */

function setupTheme() {
  const button = $('#theme-toggle');
  const sync = () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  button.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('sut-theme', next); } catch { /* private mode */ }
    sync();
  });
  sync();
}

/* ---------- Translation helpers ---------- */

function lookup(dict, key, count) {
  const value = getPath(dict, key);
  if (value && typeof value === 'object') {
    if (count === 0 && typeof value.zero === 'string') return value.zero;
    return value[plural.select(count)] ?? value.other;
  }
  return typeof value === 'string' ? value : null;
}

function fill(text, vars) {
  return text.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

// Keeps a small set of inline tags from *_html values and drops everything else.
const ALLOWED_TAGS = new Set(['A', 'SPAN', 'STRONG', 'EM', 'B', 'I', 'BR']);
function safeFragment(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const clean = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!ALLOWED_TAGS.has(child.tagName)) {
          child.replaceWith(document.createTextNode(child.textContent));
          continue;
        }
        for (const attr of [...child.attributes]) {
          if (attr.name !== 'class') child.removeAttribute(attr.name);
        }
        if (child.tagName === 'A') child.setAttribute('href', '#preview');
        clean(child);
      } else if (child.nodeType !== Node.TEXT_NODE) {
        child.remove();
      }
    }
  };
  clean(template.content);
  return template.content;
}

function renderStore() {
  if (!state.dict) return;
  const count = state.count;
  for (const el of $$('[data-t]', $('#store'))) {
    const key = el.dataset.t;
    const vars = { ...SAMPLE_VALUES, count };
    const text = lookup(state.dict, key, count);
    const attr = el.dataset.tAttr;
    el.classList.toggle('is-missing', text === null);
    if (text === null) {
      if (attr) el.setAttribute(attr, `[missing] ${key}`);
      else el.textContent = `[missing] ${key}`;
      continue;
    }
    const value = fill(text, vars);
    if (attr) {
      el.setAttribute(attr, value);
    } else if (key.endsWith('_html')) {
      el.replaceChildren(safeFragment(value));
    } else {
      el.textContent = value;
    }
  }
  for (const el of $$('[data-count-text]')) el.textContent = String(count);
}

/* ---------- All strings table ---------- */

function renderStrings() {
  const body = $('#strings-body');
  const rows = [];
  for (const [key, value] of flatten(state.dict).strings) {
    const tr = document.createElement('tr');
    const keyCell = document.createElement('td');
    const code = document.createElement('code');
    code.textContent = key;
    keyCell.append(code);
    const valueCell = document.createElement('td');
    valueCell.lang = 'ur';
    valueCell.dir = 'rtl';
    for (const part of value.split(/(\{\{\s*[A-Za-z0-9_.-]+\s*\}\}|<\/?[A-Za-z][^<>]*>)/)) {
      if (!part) continue;
      if (part.startsWith('{{') || part.startsWith('<')) {
        const ph = document.createElement('code');
        ph.className = part.startsWith('<') ? 'tag-code' : 'ph';
        ph.dir = 'ltr';
        ph.textContent = part;
        valueCell.append(ph);
      } else {
        valueCell.append(part);
      }
    }
    tr.append(keyCell, valueCell);
    tr.dataset.search = `${key} ${value}`.toLowerCase();
    rows.push(tr);
  }
  body.replaceChildren(...rows);
  applyFilter();
}

function applyFilter() {
  const query = $('#filter').value.trim().toLowerCase();
  let shown = 0;
  for (const tr of $$('#strings-body tr')) {
    const match = !query || tr.dataset.search.includes(query);
    tr.hidden = !match;
    if (match) shown++;
  }
  $('#filter-count').textContent = `${shown} of ${$$('#strings-body tr').length} strings`;
}

/* ---------- Checker ---------- */

function parseJson(text) {
  try {
    return { value: parseLocaleText(text.replace(/^\u{FEFF}/u, '')) };
  } catch (error) {
    return { error: error.message };
  }
}

function runCheck() {
  const report = $('#check-report');
  const text = $('#check-input').value;
  state.candidate = null;
  $('#check-preview').disabled = true;
  report.replaceChildren();
  if (!text.trim()) {
    report.append(line('Paste a locale file or open one first.', 'muted'));
    return;
  }
  const parsed = parseJson(text);
  if (parsed.error) {
    report.append(line(`Not valid JSON: ${parsed.error}`, 'bad'));
    return;
  }
  const result = checkLocale(parsed.value, state.manifest, { locale: 'ur', script: state.script });
  state.candidate = parsed.value;
  $('#check-preview').disabled = false;

  const { translated, expected } = result.stats;
  const summary = `${translated}/${expected} strings, ${result.errors.length} error(s), ${result.warnings.length} warning(s)`;
  report.append(line(summary, result.errors.length ? 'bad' : 'ok'));

  // Mistakes in translated strings first; "missing" is usually just a partial file.
  const problems = [
    ...result.errors.map((p) => ({ ...p, level: 'error' })),
    ...result.warnings.map((p) => ({ ...p, level: 'warning' })),
  ].sort((a, b) => (a.code === 'missing') - (b.code === 'missing'));
  if (!problems.length) return;
  const list = document.createElement('ul');
  list.className = 'problems';
  for (const p of problems.slice(0, 300)) {
    const li = document.createElement('li');
    li.className = p.level;
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = `${p.level} · ${p.code}`;
    const key = document.createElement('code');
    key.textContent = p.key || '(file)';
    li.append(tag, key, document.createTextNode(` ${p.message}`));
    list.append(li);
  }
  report.append(list);
  if (problems.length > 300) report.append(line(`...and ${problems.length - 300} more. Run the CLI for the full list.`, 'muted'));
}

function line(text, kind) {
  const p = document.createElement('p');
  p.className = `report-line ${kind}`;
  p.textContent = text;
  return p;
}

function setupChecker() {
  $('#check-run').addEventListener('click', runCheck);
  $('#check-sample').addEventListener('click', () => {
    $('#check-input').value = state.repoText;
    runCheck();
  });
  $('#check-file').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    $('#check-input').value = await file.text();
    runCheck();
  });
  $('#check-preview').addEventListener('click', () => {
    if (!state.candidate) return;
    state.dict = state.candidate;
    $('#source-label').textContent = 'Showing: your file (reload to go back)';
    renderStore();
    renderStrings();
    $('#preview').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}

/* ---------- Start ---------- */

function setupPreviewControls() {
  $('#show-keys').addEventListener('change', (event) => {
    $('#store').classList.toggle('show-keys', event.target.checked);
  });
  $('#plural-count').addEventListener('input', (event) => {
    const n = Number.parseInt(event.target.value, 10);
    state.count = Number.isFinite(n) && n >= 0 ? Math.min(n, 999) : 0;
    renderStore();
  });
  $('#filter').addEventListener('input', applyFilter);
}

async function start() {
  setupTheme();
  setupPreviewControls();
  setupChecker();
  try {
    const [urResponse, manifestResponse, allowResponse] = await Promise.all([
      fetch('locales/ur.json'),
      fetch('source/dawn-keys.json'),
      fetch('config/latin-allowlist.json'),
    ]);
    if (!urResponse.ok || !manifestResponse.ok || !allowResponse.ok) throw new Error('Could not load the locale files');
    state.repoText = await urResponse.text();
    state.dict = JSON.parse(state.repoText);
    state.manifest = await manifestResponse.json();
    state.script = urduScriptCheck((await allowResponse.json()).words);
  } catch {
    $('#file-banner').hidden = false;
    return;
  }

  const result = checkLocale(state.dict, state.manifest, { locale: 'ur', script: state.script });
  const setStat = (name, value) => $$(`[data-stat="${name}"]`).forEach((el) => { el.textContent = value; });
  setStat('keys', String(state.manifest.keyCount));
  setStat('plurals', String(Object.keys(state.manifest.plurals).length));
  setStat('version', `Dawn ${state.manifest.version}`);
  setStat('version-short', state.manifest.version);
  setStat('errors', String(result.errors.length));

  renderStore();
  renderStrings();
}

start();
