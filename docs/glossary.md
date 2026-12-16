# Urdu style guide and glossary

These are the choices behind `locales/ur.json`. Use them when you translate
your own theme's extra strings (for example with `--missing-out`), so the
storefront reads as one voice.

## Style

- **Everyday Urdu that Pakistani shoppers already use online.** Common
  e-commerce loanwords stay as loanwords, written in Urdu script: کارٹ (cart),
  چیک آؤٹ (checkout), آرڈر (order), ڈسکاؤنٹ (discount), شپنگ (shipping),
  پروڈکٹ (product). Forcing pure Urdu words such as "خریداری کی ٹوکری" makes a
  store feel like a government form.
- **Polite "آپ" form** everywhere: آپ کی کارٹ، آپ کا پاس ورڈ.
- **Buttons are polite imperatives** ending in "کریں" or "ہوں":
  کارٹ میں شامل کریں، لاگ ان کریں، سبسکرائب کریں، داخل ہوں.
- **Gender-neutral wording.** The customer's gender is unknown, so avoid verb
  forms such as "چاہتا ہوں / چاہتی ہوں". The gift checkbox is
  "اسے تحفے کے طور پر بھیجیں" (Send this as a gift), not "I want to send...".
- **Word order follows Urdu**, so placeholders move: "Page {{ number }}" is
  "صفحہ {{ number }}", but "{{ rating_value }} out of {{ rating_max }} stars" is
  "{{ rating_max }} میں سے {{ rating_value }} ستارے".
- **Next / previous, not right / left.** Dawn's English slider labels say
  "Slide right" and "Slide left". In a right-to-left layout the arrows swap
  sides, so the Urdu labels say اگلی سلائیڈ (next) and پچھلی سلائیڈ (previous).

## Letters, digits and punctuation

| Use | Not | Why |
| --- | --- | --- |
| ی (U+06CC, Urdu yeh) | ي (U+064A) or ى (U+0649) | Arabic letters look the same in some fonts but break search and sorting. |
| ک (U+06A9, Urdu kaf) | ك (U+0643) | Same reason. |
| ہ (U+06C1, gol heh) and ھ (U+06BE, do-chashmi heh) | ه (U+0647) | Same reason. |
| ۔ (U+06D4) | `.` | Urdu full stop. |
| ؟ (U+061F) | `?` | Urdu question mark. |
| ، (U+060C) | `,` | Urdu comma. |
| Straight quotes `"..."` | Curly quotes `“...”` | Curly quotes look reversed in a right-to-left line; straight quotes look the same both ways. Used around the search term. |
| 0-9 | ۰-۹ or ٠-٩ | Shopify prints prices, counts and dates in placeholders with Western digits, so typed numbers use them too. |

`npm test` and `npm run check` report every one of these.

## Placeholders and HTML

- Keep every `{{ placeholder }}` exactly as in English, including the English
  name inside the braces. `{{ تعداد }}` instead of `{{ count }}` would print
  nothing.
- Keys ending in `_html` may contain HTML. Keep the tags and attributes
  (`<a href="{{ link }}" class="link underlined-link">`), translate only the
  text between them.
- Other keys are escaped by Shopify, so they must not contain HTML.

## Plural forms

Urdu has two plural categories in Unicode CLDR: `one` and `other`. Shopify
picks `one` for a count of 1 and `other` for everything else, including 0.

```json
"comments": {
  "one": "{{ count }} تبصرہ",
  "other": "{{ count }} تبصرے"
}
```

An explicit `zero` form is allowed by Shopify and by the checker if you want
"کوئی تبصرہ نہیں" for zero; `few`, `many` and `two` are not used in Urdu.

## Glossary

| English | Urdu | Notes |
| --- | --- | --- |
| Account | اکاؤنٹ | |
| Add to cart | کارٹ میں شامل کریں | |
| Address | پتہ (plural: پتے) | |
| Cancel | منسوخ کریں | |
| Cart | کارٹ | feminine: آپ کی کارٹ |
| Check out (button) | چیک آؤٹ کریں | |
| Checkout (noun) | چیک آؤٹ | "calculated at checkout": کا حساب چیک آؤٹ پر ہو گا |
| Collection | کلیکشن | |
| Comment | تبصرہ (plural: تبصرے) | contact form "Comment" is پیغام (message) |
| Country/region | ملک/علاقہ | |
| Default (address) | بنیادی | |
| Delete | حذف کریں | |
| Discount | ڈسکاؤنٹ | |
| Duties | ڈیوٹی | |
| Edit | ترمیم کریں | |
| Email | ای میل | |
| Estimated total | اندازاً کل رقم | |
| Filter / Sort | فلٹر / ترتیب | |
| Fulfillment status | ترسیل کی صورتحال | |
| Gift card | گفٹ کارڈ | |
| Item | آئٹم (plural: آئٹمز) | |
| Log in / Log out | لاگ ان کریں / لاگ آؤٹ کریں | |
| Low stock | اسٹاک کم ہے | |
| Order | آرڈر | |
| Out of stock | اسٹاک ختم | |
| Password | پاس ورڈ | |
| Payment status | ادائیگی کی صورتحال | |
| Pickup | پک اپ | |
| Price / Regular price / Sale price | قیمت / اصل قیمت / سیل قیمت | |
| Product | پروڈکٹ (plural: پروڈکٹس) | |
| Province | صوبہ | |
| Quantity | تعداد | |
| Remove | ہٹائیں | |
| Reset password | پاس ورڈ ری سیٹ کریں | |
| Sale (badge) | سیل | |
| Search | تلاش کریں | |
| Shipping | شپنگ | |
| Sold out | فروخت ہو چکا | |
| Subscribe | سبسکرائب کریں | |
| Subtotal | سب ٹوٹل | |
| Tax / Taxes included | ٹیکس / ٹیکس شامل ہے | |
| Total | کل | |
| Tracking number | ٹریکنگ نمبر | carrier: کورئیر کمپنی |
| Variant | قسم (plural: اقسام) | |
| Vendor | فروخت کنندہ | |
| View all | سب دیکھیں | |

## Words kept in Latin letters

`config/latin-allowlist.json` lists the only Latin words allowed in the file:
`SKU`, `X` (the social network), `3D`, `QR`, `Apple Wallet` and the date hint
`YYYY-MM-DD` (it is the placeholder of a date input, so it must stay as is).
Other brand names are written in Urdu script, as Pakistani sites usually do:
فیس بک، انسٹاگرام، یوٹیوب، ٹک ٹاک.
