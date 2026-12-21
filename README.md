# Shopify Urdu Translation for Dawn Themes (ur.json)

Shopify Urdu Translation is a free, open-source **Urdu translation for Shopify's Dawn theme** and Dawn-based Online Store 2.0 themes, for stores selling in Pakistan: a complete `ur.json` storefront locale with all 387 strings in natural, everyday Urdu, plus a right-to-left (RTL) setup and a checker that keeps every key, Liquid placeholder, HTML tag and plural form in sync with Dawn's English file. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

[![CI](https://github.com/asimcreative/shopify-urdu-translation/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/shopify-urdu-translation/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Dawn 16.2.0](https://img.shields.io/badge/Dawn-16.2.0-008060.svg)](source/dawn-keys.json) [![Strings: 387/387](https://img.shields.io/badge/strings-387%2F387-brightgreen.svg)](locales/ur.json) [![Language: Urdu (ur)](https://img.shields.io/badge/language-Urdu%20(ur)-informational.svg)](locales/ur.json) [![Node 20+](https://img.shields.io/badge/node-20%2B-339933.svg)](package.json)

**Live preview:** see the translation in a right-to-left store, check your own file and browse every string at **https://asimcreative.github.io/shopify-urdu-translation/**

**Install with Shopify CLI** (after adding Urdu under **Settings > Languages**), from your theme folder:

```bash
curl -o locales/ur.json https://raw.githubusercontent.com/asimcreative/shopify-urdu-translation/main/locales/ur.json
shopify theme push --only locales/ur.json
```

Then turn on right to left as shown in [Quick start](#quick-start).

[![Shopify Urdu Translation live preview: a Dawn-style store rendered right to left in Urdu with product cards, cart and announcement bar](docs/screenshot.png)](https://asimcreative.github.io/shopify-urdu-translation/)

Dawn ships translations for many languages, but none for Urdu or any other right-to-left language. This repository fills that gap for stores selling in Pakistan: upload one file, add two lines to your theme, and customers see the storefront in Urdu.

## Contents

- [Features](#features)
- [What's included](#whats-included)
- [Quick start](#quick-start)
- [Examples](#examples)
- [Check the file against your theme](#check-the-file-against-your-theme)
- [Keeping up with new Dawn releases](#keeping-up-with-new-dawn-releases)
- [What the checker verifies](#what-the-checker-verifies)
- [FAQ](#faq)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Complete:** all 387 storefront strings of Dawn 16.2.0, including the cart, product page, filters, search, customer accounts, gift cards and the password page.
- **Natural Urdu, not word-for-word:** the e-commerce words Pakistani shoppers already use (کارٹ، چیک آؤٹ، آرڈر، ڈسکاؤنٹ), polite "آپ" forms, gender-neutral wording and Urdu word order. See the [style guide and glossary](docs/glossary.md).
- **Safe to upload:** every key, `{{ placeholder }}`, HTML tag and plural form matches Dawn's English file exactly, verified by `npm test`.
- **Correct Urdu letters:** Urdu ی، ک and ہ, never the Arabic lookalikes that break search; Urdu punctuation (۔ ؟ ،).
- **Right-to-left setup:** a scoped stylesheet and snippet that switch Dawn to RTL for Urdu only, fix letter spacing and line height for Nastaliq, and keep Dawn's sliders working. See the [RTL guide](docs/rtl.md).
- **A checker you can use on any theme:** compare `ur.json` with your own theme's `en.default.json`, list the missing keys and export them in English, ready to translate.
- **No dependencies:** Node's standard library only. The browser preview uses the same checker code.

## What's included

| Path | What it is |
| --- | --- |
| `locales/ur.json` | The Urdu storefront locale. Upload it to your theme's `locales/` folder. |
| `extras/assets/ur-rtl.css` | RTL and Urdu typography fixes for Dawn, scoped to the Urdu storefront. |
| `extras/snippets/urdu-rtl.liquid` | Loads the stylesheet (and optional self-hosted fonts) only when the language is Urdu. |
| `docs/rtl.md` | Step-by-step install, RTL setup and test checklist. |
| `docs/glossary.md` | Style rules and the English to Urdu glossary used in the file. |
| `source/dawn-keys.json` | Dawn's key structure: key paths, placeholders, HTML tags and plural groups (no English text). |
| `scripts/check.mjs` | The checker CLI. |
| `index.html` | The live preview page. |

## Quick start

1. **Add Urdu** in Shopify admin: **Settings > Languages > Add language > Urdu**, then publish it for your market.
2. **Upload the file** on a duplicate of your theme: **Edit code > locales > Add a new locale > Urdu**, paste [`locales/ur.json`](locales/ur.json) and save. Or with Shopify CLI:

   ```bash
   cp locales/ur.json path/to/your-theme/locales/ur.json
   cd path/to/your-theme && shopify theme push --only locales/ur.json
   ```

3. **Turn on right to left** in `layout/theme.liquid`:

   ```liquid
   <html class="js" lang="{{ request.locale.iso_code }}"{% if request.locale.iso_code == 'ur' %} dir="rtl"{% endif %}>
   ...
   {{ 'base.css' | asset_url | stylesheet_tag }}
   {% render 'urdu-rtl' %}
   ```

   after uploading `extras/assets/ur-rtl.css` to `assets/` and `extras/snippets/urdu-rtl.liquid` to `snippets/`.

The full walkthrough, with fonts and a test checklist, is in [docs/rtl.md](docs/rtl.md).

## Examples

A few strings as customers see them:

| Key | Urdu |
| --- | --- |
| `products.product.add_to_cart` | کارٹ میں شامل کریں |
| `products.product.inventory_low_stock_show_count` | اسٹاک کم ہے: صرف {{ quantity }} باقی |
| `sections.cart.empty` | آپ کی کارٹ خالی ہے |
| `sections.cart.taxes_included_shipping_at_checkout_with_policy_html` | ٹیکس شامل ہے۔ ڈسکاؤنٹ اور &lt;a href="{{ link }}"&gt;شپنگ&lt;/a&gt; کا حساب چیک آؤٹ پر ہو گا۔ |
| `sections.header.cart_count.one` / `.other` | {{ count }} آئٹم / {{ count }} آئٹمز |
| `customer.login_page.forgot_password` | پاس ورڈ بھول گئے؟ |
| `accessibility.star_reviews_info` | {{ rating_max }} میں سے {{ rating_value }} ستارے |

Placeholders move to where Urdu grammar needs them, but their names never change.

## Check the file against your theme

Themes built on Dawn (and older or newer Dawn versions) can have a few extra or renamed keys. Compare `ur.json` with your theme's English file:

```bash
git clone https://github.com/asimcreative/shopify-urdu-translation.git
cd shopify-urdu-translation

node scripts/check.mjs --source path/to/your-theme/locales/en.default.json --missing-out missing.json
```

```text
Checking locales/ur.json against path/to/your-theme/locales/en.default.json
  error    sections.cart.free_shipping  [missing] Missing key
  error    products.product.pre_order  [missing] Missing key
387/389 strings, 2 error(s), 0 warning(s)
Missing keys written to missing.json
```

`missing.json` holds the English text of each missing key in the same nested structure. Translate those values (the [glossary](docs/glossary.md) keeps the wording consistent), merge them into `ur.json` and run the check again until it reports 0 errors. Theme files with Shopify's comment block ("The contents of this file are auto-generated"), `//` comments or trailing commas can be used as they are.

Other options:

```bash
node scripts/check.mjs                        # ur.json vs the bundled Dawn 16.2.0 manifest
node scripts/check.mjs --target my/ur.json    # check another file
node scripts/check.mjs --json                 # machine readable report
node scripts/check.mjs --help
```

The exit code is `0` when there are no errors, `1` when there are, and `2` when a file cannot be read or parsed, so the check works in CI or a pre-commit hook.

You can also paste a file into the [checker on the live preview](https://asimcreative.github.io/shopify-urdu-translation/#check). It runs in your browser; nothing is uploaded.

## Keeping up with new Dawn releases

```bash
npm run check:upstream
```

downloads the current `en.default.json` from the [Shopify/dawn](https://github.com/Shopify/dawn) repository into `.cache/` (ignored by git) and checks `ur.json` against it. When Dawn adds keys, translate them, then refresh the bundled manifest:

```bash
node scripts/build-manifest.mjs .cache/en.default.json --version 16.3.0 --commit <sha>
npm test
```

Dawn's files are never committed here. The manifest stores only key names, placeholder names, HTML tags and plural groups.

## What the checker verifies

| Check | Level |
| --- | --- |
| Same keys as the source: nothing missing, nothing extra | error |
| Same `{{ placeholder }}` names in every string, no malformed braces | error |
| Same HTML tags and attributes in `_html` keys, no HTML in other keys | error |
| Plural groups have Urdu's CLDR forms `one` and `other` (an explicit `zero` is allowed; `two`, `few`, `many` are not) | error |
| No empty values, no leading, trailing or double spaces, only string values | error |
| No Arabic lookalike letters (ي ى ك ه) | error |
| No letter shapes left over from a PDF or design file (`U+FB50` to `U+FEFC`); the message shows the normal letters | error |
| No Urdu or Arabic-Indic digits (Shopify prints numbers as 0-9) | error |
| No untranslated Latin words outside [`config/latin-allowlist.json`](config/latin-allowlist.json) | error |
| Urdu punctuation after Urdu text (۔ ؟ ،) | error |
| Invisible direction marks | warning |
| Key order differs from the source | warning |

Run the test suite with `npm test` (Node 20 or later, no install step).

## FAQ

### Is this Urdu translation for Shopify free?

Yes. The `ur.json` file, the right-to-left stylesheet and snippet, and the checker are free and open source under the MIT licence (see [NOTICE.md](NOTICE.md) for Dawn's licence).

### Does Dawn come with Urdu?

No. Dawn's `locales` folder has no Urdu file and no right-to-left language at all, which is why this repository exists.

### Will it work with Sense, Craft, Refresh, Studio, Origin or my purchased theme?

Shopify's free themes and many paid themes are built on Dawn and share most of its keys. Run the checker with `--source` against your theme's `en.default.json` to see exactly which keys you need to add.

### Will the checkout be in Urdu?

Checkout, Shop Pay and the new customer accounts are rendered by Shopify, not by your theme, so this file does not change them. Their text comes from Shopify's own translations.

### How do I change a word without editing JSON?

In Shopify admin, open **Online Store > Themes > ... > Edit default theme content**, choose Urdu, and edit any string. Those edits are saved on top of the file.

### Does Urdu need to be my default language?

No. Add Urdu next to English and customers can switch with the language selector. If you make Urdu the default language in **Settings > Languages**, keep `en.default.json` in the theme; it is only used as a fallback.

### Why not Nastaliq everywhere?

Nastaliq is beautiful for headings but hard to read at the small sizes used for prices, buttons and form labels. The RTL stylesheet uses Naskh for body text and Nastaliq for headings; you can swap them in two variables.

### Is Roman Urdu included?

No. Shopify has no separate Roman Urdu language, so Roman Urdu text would have to replace your English file. This repository covers Urdu script only.

### Are the translations reviewed?

Every string was written by hand for a shopping context and checked automatically for structure and script errors. If a phrase sounds off for your audience, please open an issue or a pull request.

## Contributing

Improvements to the wording are very welcome.

1. Edit `locales/ur.json` (keep the key order and the two-space indentation).
2. Follow [docs/glossary.md](docs/glossary.md) so terms stay consistent.
3. Run `npm test` and make sure it reports no failures.
4. In the pull request, explain the change with the English context of the string.

## License

The code, docs, preview page and translation are released under the [MIT License](LICENSE). Copyright (c) 2026 Muhammad Asim Saleem.

`locales/ur.json` is a translation that follows the key structure of Shopify's Dawn theme, and is intended for use in Shopify themes. See [NOTICE.md](NOTICE.md) for Dawn's license. This project is not affiliated with or endorsed by Shopify.

---

Built by [Asim Saleem](https://www.asimsaleem.dev)
