# Installing the Urdu locale and setting up right-to-left

This guide covers three steps: adding Urdu to your store, uploading
`locales/ur.json`, and making the layout read right to left. Work on a
duplicate of your live theme first (**Online Store > Themes > ... > Duplicate**).

## 1. Add Urdu as a store language

1. In Shopify admin, open **Settings > Languages** and choose **Add language**.
2. Pick **Urdu** and add it. It starts unpublished.
3. Publish it, and make sure your Pakistan market (or the market you sell to)
   offers it. If Urdu should be the only language, make it the default
   language there.

The theme decides nothing about which languages exist. It only provides the
text for each one. `en.default.json` stays in the theme as the fallback for any
key that a locale file is missing, so you do not need to rename `ur.json`
even when Urdu is your default language.

## 2. Upload `locales/ur.json`

**From the code editor**

1. On the duplicate theme choose **... > Edit code**.
2. In the `locales` folder choose **Add a new locale**, select **Urdu**, and
   create it.
3. Replace the contents with `locales/ur.json` from this repository and save.

**With Shopify CLI**

```bash
cp locales/ur.json path/to/your-theme/locales/ur.json
cd path/to/your-theme
shopify theme push --only locales/ur.json
```

Before you upload, check the file against your theme's own English file. Themes
built on Dawn often add or rename a few keys:

```bash
node scripts/check.mjs --source path/to/your-theme/locales/en.default.json --missing-out missing.json
```

`missing.json` then contains, in English, every key your theme has and
`ur.json` lacks. Translate them, add them to `ur.json`, and run the check again.

## 3. Right to left

Dawn has no built-in right-to-left support. Urdu text still shows correctly
inside each line, because browsers handle the direction of Urdu letters on
their own. What changes with `dir="rtl"` is the page layout: text aligns to the
right, and flex and grid rows start from the right.

### 3a. Set the direction on the `<html>` tag

In `layout/theme.liquid` (and `layout/password.liquid` if you use the password
page), change the first tag:

```liquid
<html class="js" lang="{{ request.locale.iso_code }}"{% if request.locale.iso_code == 'ur' %} dir="rtl"{% endif %}>
```

Only the Urdu storefront changes. English visitors keep the normal layout.

### 3b. Add the Urdu fixes

1. Upload `extras/assets/ur-rtl.css` to the theme's `assets` folder.
2. Add `extras/snippets/urdu-rtl.liquid` as `snippets/urdu-rtl.liquid`.
3. In `layout/theme.liquid`, render it just after the line that loads
   `base.css`:

```liquid
{{ 'base.css' | asset_url | stylesheet_tag }}
{% render 'urdu-rtl' %}
```

What `ur-rtl.css` does, only when the language is Urdu:

| Fix | Why |
| --- | --- |
| Uses Urdu fonts for body text and headings | Latin theme fonts have no Urdu letters, so the browser picks a random fallback. |
| Resets `letter-spacing` | Dawn adds letter spacing to text and buttons, which breaks the joins between Urdu letters. |
| Increases line height | Nastaliq letters are tall; without room the dots of one line touch the next. |
| Keeps slider tracks left to right | Dawn's slider script uses `scrollLeft`, which is negative in right-to-left containers, so the arrows and counters stop working. The track stays left to right and each slide is laid out right to left. |
| Flips arrow icons | An arrow that means "go on" should point left in Urdu. |
| Keeps email, phone and password fields left to right | Addresses and numbers read left to right even inside Urdu pages. |

### 3c. Fonts (optional)

Without extra files, visitors see the Urdu fonts on their device (for example
Segoe UI or Urdu Typesetting on Windows, Noto Nastaliq Urdu on Apple devices,
Noto Naskh on Android). For the same look everywhere, self-host two free fonts from the
Noto project (SIL Open Font License):

1. Download **Noto Nastaliq Urdu** and **Noto Naskh Arabic** and convert the
   regular weight to `.woff2` if needed.
2. Upload them to the theme's `assets` folder as
   `NotoNastaliqUrdu-Regular.woff2` and `NotoNaskhArabic-Regular.woff2`.
3. In `snippets/urdu-rtl.liquid`, change `ur_self_hosted_fonts` to `true`.

The CSS uses Naskh for body text, prices and buttons (it stays readable at small
sizes) and Nastaliq for headings. Swap the two variables at the top of
`ur-rtl.css` if you prefer Nastaliq everywhere.

## 4. Test before you publish

Open the duplicate theme's preview with `/ur` in the URL (or switch the
language selector) and go through:

- Home page: announcement bar arrows, slideshow, featured collection slider.
- Collection page: filters drawer, sort, product count ("12 پروڈکٹس").
- Product page: variant picker, quantity buttons, "کارٹ میں شامل کریں",
  pickup availability, share button.
- Cart drawer and cart page: totals, "چیک آؤٹ کریں", the empty cart text.
- Search: results count and "no results" message.
- Account pages: login, register, addresses, order history.
- Phone screen sizes, where the header and menu drawer change layout.

## What the theme locale does not cover

- **Checkout, customer accounts and Shop Pay** are pages that Shopify renders,
  not your theme. Their text comes from Shopify's own translations.
- **Text you typed into sections** in the theme editor (headings, button
  labels, announcement text) is store content. Translate it in
  **Settings > Languages > Translate** or with the Translate & Adapt app.
- **Theme editor labels** (`*.schema.json`) are not included: they are only
  seen by staff in the admin, which stays in the admin's language.
- **Email and SMS notifications** are edited under
  **Settings > Notifications**.
