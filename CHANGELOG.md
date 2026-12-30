# Changelog

All notable changes to this project are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- The checker reported HTML entities such as `&nbsp;` or `&amp;` in `_html` strings as untranslated Latin text ("nbsp", "amp"). They are now ignored in those keys. In other keys Shopify escapes them, so they are still reported.

## 1.1.0 - 2026-12-21

### Fixed

- `scripts/check.mjs`: an optional plural form that the source does not have (an explicit `zero` in Urdu) was counted as an extra translated string, so the summary could show more strings translated than expected. It is still checked, but no longer counted.
- Theme files that Shopify itself writes were rejected as invalid JSON by `scripts/check.mjs --source`, `scripts/build-manifest.mjs` and the checker on the preview page: the admin language editor puts a comment block ("The contents of this file are auto-generated") before the JSON, and Horizon's `en.default.json` also has `//` comments and trailing commas. All of these are now accepted.

### Added

- The checker reports Arabic presentation forms (`U+FB50` to `U+FEFC`): letter shapes that are left behind when Urdu text is copied from a PDF or a design file. They look right but do not match when a customer searches, and passed the check before. The message shows the same text in normal Urdu letters.

## 1.0.0 - 2026-12-16

### Added

- `locales/ur.json`: Urdu storefront locale covering all 387 strings of Dawn 16.2.0, with Urdu plural forms (`one`, `other`) for all 12 plural groups.
- `source/dawn-keys.json`: Dawn's key structure (keys, placeholders, HTML tags and plural groups, without the English text) and `scripts/build-manifest.mjs` to rebuild it.
- `scripts/check.mjs`: checks keys, placeholders, HTML, plural forms, Urdu letters, digits, untranslated text and punctuation; compares against any theme's `en.default.json` with `--source` and exports missing keys with `--missing-out`.
- `scripts/fetch-dawn.mjs` and `npm run check:upstream` to compare with the latest Dawn release.
- `extras/assets/ur-rtl.css` and `extras/snippets/urdu-rtl.liquid`: right-to-left layout, Urdu fonts, letter spacing and line height fixes, scoped to the Urdu storefront.
- Docs: install and RTL guide (`docs/rtl.md`), style guide and glossary (`docs/glossary.md`).
- Live preview page with a right-to-left storefront mock, an in-browser checker and a searchable list of every string.
- Tests for the checker, the Urdu script rules, the CLI, the locale file, the RTL extras and the preview page (`npm test`).
