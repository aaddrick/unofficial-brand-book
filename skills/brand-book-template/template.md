# {{Company}}: unofficial brand book

> **Unofficial.** Not affiliated with or endorsed by {{Company}}. Compiled from public sources on {{date}} by the `unofficial-brand-book` plugin. Corrections: {{contact or repo issues link}}.

{{If an official brand book exists: "{{Company}} publishes official brand guidelines at {{url}}. They take precedence. This book records only what they leave out and where the live site differs."}}

## How to read this

{{One or two sentences naming the system, e.g. "We call the style **Industrial Clarity**: a black frame, white work surface and one action color." The name is ours, not the company's; say so.}}

Each claim ends with evidence ids, listed in the sources appendix. **Stated:** the company said it publicly. **Observed:** measured from the live site. **Inferred:** a reading of the evidence, not a rule. Pages surveyed: {{list of page types and URLs}}.

## Coverage

| Section | Stated | Observed | Inferred | Status |
| --- | ---: | ---: | ---: | --- |
| 1. Foundations | | | | |
| 2. Principles | | | | |
| 3. Logo | | | | |
| 4. Color | | | | |
| 5. Typography | | | | |
| 6. Layout & spacing | | | | |
| 7. Imagery & graphics | | | | |
| 8. Components | | | | |
| 9. Signature moves | | | | |
| 10. Voice & messaging | | | | |
| 11. Do & don't | | | | |
| 12. Applications | | | | |
| 13. Legal & housekeeping | | | | |

Status is `strong` (stated or observed evidence throughout), `thin` (mostly inferred) or `empty`.

---

## 1. Foundations

Only stated material. Write "Not published" for anything missing.

- **Mission / purpose:**
- **Vision:**
- **Values:**
- **Audience:** (stated if the company names it; else inferred from copy, labeled)
- **Personality:** 3–5 adjectives, labeled inferred unless stated, each with an example line from the site.
- **History:** dated timeline (founding, launches, renames, funding) from dated sources.

## 2. Principles

3–5 short rules that explain most of what follows. All inferred: each cites the observed evidence it rests on. Write each as a numbered item with a bold, memorable title (2–5 words) and one or two sentences.

1. **{{Title}}.** {{What the site consistently does, and the evidence.}} [ids]

## 3. Logo

- **Official guidance:** link, or "None published".
- **Versions observed:** where each appears (nav, footer, favicon, social preview), on which grounds.
- **Spacing and size in use:** measured clear space and smallest rendered size. Label as observed practice, not a rule.
- **Files:** links to the company's own logo files. Never a redrawn copy.

## 4. Color

<!-- render:swatches -->

One sentence on how the palette is spent, with counts: e.g. "Black text on ~1,000 elements, yellow on 14, all of them actions."

- **Each core color:** value as written in CSS, a hex conversion, its role, and how many elements use it.
- **Neutrals, lines and surfaces.**
- **Secondary or status colors**, and what they mean.
- **Contrast:** which text pairs pass or fail WCAG, with ratios.

## 5. Typography

<!-- render:type -->

- **Families:** name, source (Google Fonts, self-hosted, system), weights loaded.
- **Scale:** each style with family, size / line height, weight, tracking, case, where it's used, and a real line of site copy set in it.
- **Pairing logic:** which family does which job.

## 6. Layout & spacing

<!-- render:spacing -->

- **Content width** and margins at a stated viewport.
- **Per page type:** the grid each surveyed page type uses (e.g. "category tiles 4-up, 20 px gutter"; "listing: 230 px filter rail + fluid results"; "product page: 60/40 gallery and buy box").
- **Spacing scale:** the steps actually used, and the base unit.
- **Fixed chrome:** header and nav heights.
- **Breakpoints:** what changes on a phone.

## 7. Imagery & graphics

- **Shape language:** corner radius, borders, shadows.
- **Texture and effects:** backgrounds, gradients, glows, motion (animation names and what they do).
- **Iconography:** set used, stroke or fill, monochrome or color.
- **Photography and illustration:** style, crop, subject, if any.

## 8. Components

<!-- render:components -->

The recurring parts, each drawn as a replica in the brand's tokens with a note on its anatomy: header, buttons, form controls, tabs, cards, list rows, breadcrumbs, footers. Notes live in `components/*.md`; the drawings in `components/*.html`.

## 9. Signature moves

2–4 distinctive one-off devices that make the site recognizable: a crop, a rule, an effect, a rationed use of color. Write each as a numbered item with a bold title and the evidence.

1. **{{Name}}.** {{What it is, where it appears, and its measurements.}} [ids]

## 10. Voice & messaging

- **Voice traits** (inferred), each with 2–3 short example lines and their URLs.
- **Recurring vocabulary** and naming patterns.
- **Mechanics:** sentence length, reading level, capitalization, punctuation habits, link and button wording.
- **Say / not:** pairs built from real site copy versus generic alternatives.

## 11. Do & don't

The rules a faithful imitation would follow. All inferred from the evidence above; the company has not published them unless a row says stated. Cover visual and verbal rules.

### Do

- {{Rule.}} [ids]

### Don't

- {{Rule, with the reason or ratio where there is one, e.g. "yellow text on white is 1.5:1".}} [ids]

## 12. Applications

Real instances of the brand in use, each with URL and capture date: home page hero, a listing, a product or docs page, the social preview image, email or app screens if public. Describe and link.

<!-- render:applied -->

{{Only if --apply was used: "The pages that follow apply this system to **{{fictional brand}}**, a made-up {{business}}. They are illustrations, not evidence: every fact on them is a placeholder."}}

## 13. Legal & housekeeping

- **Legal name and copyright line** (stated, from footer or terms).
- **Trademarks:** registrations found (office, number, mark, status, owner). "None found" is a valid result; say which databases were searched.
- **Terms and licensing** that affect use of the name, logo or content.
- **Official contacts** for press or brand questions, if published.
- **This book:** run date, plugin version, pages surveyed, how to report corrections.

---

*Unofficial. Not affiliated with or endorsed by {{Company}}. Compiled {{date}}.*
