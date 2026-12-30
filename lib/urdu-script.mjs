// Urdu-specific checks for translated values.
//
// The most common problem in Urdu text copied from the web or typed on an
// Arabic keyboard layout is Arabic letters that look like Urdu ones but are
// different code points. They break search, sorting and some fonts.
//
// Code points are written as \u{...} escapes so that every character is visible
// when this file is edited.

/** Arabic code points that should be their Urdu counterparts. */
export const ARABIC_LOOKALIKES = {
  '\u{064A}': { use: '\u{06CC}', name: 'Arabic yeh (U+064A), use Urdu choti yeh (U+06CC)' },
  '\u{0649}': { use: '\u{06CC}', name: 'Arabic alef maksura (U+0649), use Urdu choti yeh (U+06CC)' },
  '\u{0643}': { use: '\u{06A9}', name: 'Arabic kaf (U+0643), use Urdu kaf (U+06A9)' },
  '\u{0647}': { use: '\u{06C1}', name: 'Arabic heh (U+0647), use Urdu gol heh (U+06C1) or do-chashmi heh (U+06BE)' },
};

/**
 * Presentation forms: one code point per letter shape or ligature, left
 * behind when text is copied from a PDF or a design file. They look right but
 * do not match the normal letters. Single symbols with no normal spelling
 * (U+FDFA, U+FDFD, the ornate brackets and so on) are not included.
 */
const PRESENTATION_FORMS = /[\u{FB50}-\u{FBB1}\u{FBD3}-\u{FD3D}\u{FD50}-\u{FDC7}\u{FE70}-\u{FEFC}]+/gu;

/** Direction marks are rarely needed in a locale file and are invisible when editing. */
const BIDI_CONTROLS = /[\u{200E}\u{200F}\u{202A}-\u{202E}\u{2066}-\u{2069}]/u;

const URDU_LETTER = /[\u{0600}-\u{06FF}\u{0750}-\u{077F}\u{FB50}-\u{FDFF}\u{FE70}-\u{FEFF}]/u;
const PLACEHOLDER = /\{\{\s*[A-Za-z0-9_.-]+\s*\}\}/g;
const TAG = /<\/?[A-Za-z][^<>]*>/g;
const ENTITY = /&(?:[A-Za-z][A-Za-z0-9]*|#[0-9]+|#[xX][0-9A-Fa-f]+);/g;
/** Keys Shopify does not escape, including their plural forms ("x_html.one"). */
const HTML_KEY = /_html(?:\.(?:zero|one|two|few|many|other))?$/;

/** Removes Liquid placeholders and HTML tags, leaving only the visible text. */
export function visibleText(value) {
  return value.replace(PLACEHOLDER, ' ').replace(TAG, ' ');
}

/** Normal Urdu letters for a run of presentation forms, e.g. U+FED9 to U+06A9. */
function normalLetters(forms) {
  return [...forms.normalize('NFKC')].map((char) => ARABIC_LOOKALIKES[char]?.use ?? char).join('');
}

/**
 * Returns a check function for checkLocale's `script` option.
 * `allowedLatin` lists words that may stay in Latin letters (brand names,
 * "SKU", "3D", date formats). Matching is case sensitive.
 */
export function urduScriptCheck(allowedLatin = []) {
  const allowed = new Set(allowedLatin);
  return function check(value, key = '') {
    const problems = [];
    // "&nbsp;" in an _html string is markup, not the English word "nbsp".
    const text = HTML_KEY.test(key) ? visibleText(value).replace(ENTITY, ' ') : visibleText(value);

    for (const [char, info] of Object.entries(ARABIC_LOOKALIKES)) {
      if (text.includes(char)) problems.push({ code: 'arabic-letter', message: info.name });
    }

    const forms = [...new Set(text.match(PRESENTATION_FORMS) || [])];
    if (forms.length) {
      problems.push({
        code: 'presentation-form',
        message: `Letter shapes copied from a PDF or design file, use normal letters: ${forms.map((f) => `${f} \u{2192} ${normalLetters(f)}`).join(', ')}`,
      });
    }

    if (/[\u{0660}-\u{0669}\u{06F0}-\u{06F9}]/u.test(text)) {
      problems.push({
        code: 'digits',
        message: 'Use 0-9: Shopify prints placeholder numbers with Western digits, so mixed digits look inconsistent',
      });
    }

    const latinWords = text.match(/[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*/g) || [];
    const unknown = [...new Set(latinWords.filter((w) => !allowed.has(w)))];
    if (unknown.length) {
      problems.push({
        code: 'latin',
        message: `Latin text that looks untranslated: ${unknown.join(', ')} (add it to the allowlist if it is a name)`,
      });
    }

    if (URDU_LETTER.test(text)) {
      if (/[\u{0600}-\u{06FF}]\s*\.(\s|$)/u.test(text)) {
        problems.push({ code: 'punctuation', message: 'Use the Urdu full stop "\u{06D4}" (U+06D4) instead of "."' });
      }
      if (text.includes('?')) {
        problems.push({ code: 'punctuation', message: 'Use the Urdu question mark "\u{061F}" (U+061F) instead of "?"' });
      }
      if (/[\u{0600}-\u{06FF}]\s*,/u.test(text)) {
        problems.push({ code: 'punctuation', message: 'Use the Urdu comma "\u{060C}" (U+060C) instead of ","' });
      }
    }

    if (BIDI_CONTROLS.test(value)) {
      problems.push({ code: 'bidi', level: 'warning', message: 'Contains invisible direction marks' });
    }
    return problems;
  };
}
