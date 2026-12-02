---
name: brand-book-template
description: Rules, evidence format and template for writing an unofficial brand book about a company you do not represent. Use with /brand-book, or whenever documenting another organization's brand from public sources.
---

# Unofficial brand book: rules

An unofficial brand book documents how a brand presents itself in public. It never claims to state the company's rules. Every sentence must be traceable to evidence.

## Evidence kinds

Every claim is exactly one of these:

| Kind | Meaning | Example | Allowed confidence |
| --- | --- | --- | --- |
| `stated` | The company said it, in public, in its own channel. | Mission sentence on the About page. | high |
| `observed` | Measured from what the company ships. | `#05df72` is the most-used accent, from computed styles. | high or medium |
| `inferred` | A pattern you derived from stated or observed evidence. | "Voice is gamified and confident", from copy analysis. | medium or low |

- Third-party descriptions (press articles, reviews, directories) are never `stated`. They count as `inferred` at most, or go in `sources.md` as context.
- An `inferred` claim must name the evidence ids it rests on in `basis`.
- Write inferred claims with hedged wording in the book ("appears to", "consistently uses"). Write stated claims as quotes or close paraphrase with the source.

## evidence.jsonl schema

One JSON object per line. Append-only. Ids are unique across all agents. Use the prefix in your agent file plus a 4-digit counter (`E-VIS-0001`).

```json
{"id":"E-VIS-0001","section":"color","claim":"Primary accent is green-400 (oklch(0.792 0.209 151.711), about #05df72).","kind":"observed","confidence":"high","source":"https://example.com/","captured":"2026-12-01T22:30:00Z","method":"computed-style","basis":[],"note":"294 elements use it as text color."}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | `E-<AGENT>-<NNNN>` |
| `section` | yes | `foundations`, `principles`, `logo`, `color`, `type`, `layout`, `imagery`, `components`, `signatures`, `voice`, `rules`, `applications`, `legal` |
| `claim` | yes | One factual sentence. |
| `kind` | yes | `stated`, `observed` or `inferred` |
| `confidence` | yes | `high`, `medium` or `low`, within the limits above |
| `source` | yes | A URL. For an inferred claim, the main page it rests on. |
| `captured` | yes | ISO 8601 time the evidence was read. |
| `method` | yes | `page-text`, `computed-style`, `search`, `trademark-db`, `asset-survey`, `copy-analysis` or `manual` |
| `basis` | for inferred | Ids of the evidence the inference uses. |
| `quote` | optional | Exact wording for a stated claim, under 25 words. |
| `note` | optional | Counts, caveats, viewport, etc. |

## Guardrails

1. **Never invent foundations.** No mission, values, vision or history unless a `stated` source exists. An empty section is correct output. Write "Not published" and move on.
2. **Never redraw, trace, recolor or rebuild a logo or mascot.** Reference the company's own files by URL. Save copies only if the site offers them as downloads (press kit, brand page), and record where they came from.
3. **Defer to an official brand book.** If one exists, link it and document only what it leaves out or what the live site does differently.
4. **Label it unofficial.** The cover and the footer of every page say: "Unofficial. Not affiliated with or endorsed by <Company>. Compiled from public sources on <date>."
5. **Public sources only.** Do not sign in, bypass paywalls or scrape behind bot checks. Respect robots.txt for any crawling beyond a handful of pages.
6. **No private people.** Name only people the company names publicly in a brand role (founders, spokespeople). Leave out personal details.
7. **Quotes stay short.** Under 25 words per quote, and mostly paraphrase.
8. **Principles and do/don't rules are inferred.** They describe what a faithful imitation would follow. Each cites its basis. Never present them as the company's policy unless a stated source says so.
9. **Applied demos are fiction, and look it.** A demo brand gets an invented name and a plain typographic mark, never the company's logo, product names or photos. Every price, date, rating or count on a demo page is a bracketed placeholder like `[DAY RATE]`.

## Sampling page types

Survey at least one page of each type the site has, not only the home page:

| Type | Examples |
| --- | --- |
| Home | `/` |
| Category or hub | a product category, docs index, blog index |
| Listing | search results, a filtered list, pricing table |
| Detail | one product, one article, one docs page |
| Utility | sign-in, contact, 404 (only if public) |

Record the page type in each evidence row's `note`. Layout claims are per page type.

## theme.json (for the PDF)

The visual-surveyor writes `theme.json`, which maps measured tokens to the fixed roles the PDF renderer uses. Every value must come from `tokens.json`; the theme only chooses which token plays which role.

```json
{
  "company": "Swamp Club",
  "site": "https://swamp-club.com",
  "runDate": "2026-12-01",
  "mode": "dark",
  "color": {
    "ground": "#080b09", "surface": "rgba(255,255,255,0.03)", "ink": "#ffffff",
    "muted": "#9ca3af", "line": "rgba(255,255,255,0.12)",
    "accent": "#05df72", "accent2": "#00d3f2", "accent3": "#fb64b6"
  },
  "fonts": {
    "display": {"family": "Orbitron", "weight": 900},
    "heading": {"family": "Chakra Petch", "weight": 600},
    "body":    {"family": "Inter", "weight": 400}
  },
  "shape":  {"radius": "0px", "border": "1px"},
  "labels": {"uppercase": true, "tracking": "0.2em"},
  "effects": {"glow": true},
  "swatches": ["swamp", "cyan", "pink-hot", "pink", "yellow", "rose", "ground", "void", "ink", "ink-muted", "line", "surface-raised"],
  "keyfacts": [
    {"label": "Display face", "value": "Orbitron 900", "ev": "E-VIS-0006"},
    {"label": "Action color", "value": "#05DF72", "ev": "E-VIS-0001"},
    {"label": "Content width", "value": "1280 px", "ev": "E-VIS-0013"},
    {"label": "Corner radius", "value": "0 px", "ev": "E-VIS-0009"}
  ]
}
```

- `accent` is the brand's lead color, `accent2` its second (labels, table heads), `accent3` a third used for observed-evidence marks and code. Pick three that read on `ground`.
- Use hex for `ground`, `ink` and `muted`, so the renderer can check contrast. Convert oklch values to hex for these.
- **Fonts must be openly licensed.** If a role's family is on Google Fonts / Fontsource, use it. If the site uses a proprietary face, pick the closest open family and add `"substituteFor": "<original name>"`; the colophon says so. Never embed a font file taken from the site.
- `swatches`: up to 12 token names from `tokens.json`, in the order the color page shows them. Lead with the brand's identity colors, then neutrals.
- `effects.glow` only if the site really uses glow on display type.
- `keyfacts`: 4–6 facts for the strip on the intro page, each with the evidence id it comes from: typically the headline face, body face, action color, content width, corner radius and base spacing unit.

## Extra token fields the renderer uses

All optional, all from measurement:

- Color tokens: `"count": 294` (elements using it). Shown under the swatch.
- Type styles: `"sample": "Built For The Work Ahead"` (a real line of site copy set in that style, under 60 characters) and `"lineHeight"`. The specimen shows the sample instead of the style's name.
- Spacing tokens: drawn as a scale at `<!-- render:spacing -->`.

## Components (component-builder)

One pair of files per component in `<out>/components/`, numbered for order:

- `NN-name.md`: a `#` title, then 2–5 sentences on anatomy and behavior, with evidence ids.
- `NN-name.html`: an HTML fragment that draws the component, using only the CSS variables the renderer provides: `--ground --surface --ink --muted --line --accent --accent2 --accent3`, `--font-display --font-heading --font-body`, `--radius --border`, and one `--<token-name>` per color token. No external images, scripts or fonts. Use `[LOGO]` or plain text where a logo would sit, and real site copy for labels.

## Applied demo (demo-designer, only with --apply)

`<out>/applied/` holds `README.md` (the fictional brand: name, business, one paragraph) and 2–3 full HTML pages, `NN-name.html` (home, listing, detail), each a complete document using the same CSS variables. The renderer injects fonts and variables into each page, screenshots it at 1440 px wide and lays it out on its own PDF page.

## Rendering the PDF

`render/render.mjs` turns the folder into `brand-book.pdf`: a cover; an intro page with the key-facts strip and coverage table; one opener per section; principles and signature moves as cards; color swatches with contrast ratios and usage counts, type specimens in real copy, and a spacing scale, all drawn from `tokens.json`; component replicas; do and don't in two columns; applied demo pages; evidence marks colored by kind; and the sources appendix. Every page carries the unofficial notice and a page number.

```bash
cd skills/brand-book-template/render && npm install   # first run only
node render.mjs <out> [--paper letter|a4] [--print-friendly]
```

- It needs a Chromium browser: Playwright's (`npx playwright install chromium`) or set `CHROME_PATH`.
- `--print-friendly` keeps the brand's accents and fonts on a white page, for paper.
- If `pdftoppm` is installed it writes page previews to `<out>/build/preview-*.png`. Look at them before reporting.

## Output layout

```
<out>/
  brand-book.pdf     # the designed deliverable
  brand-book.md      # the book, from template.md
  theme.json         # roles for the PDF (visual-surveyor)
  tokens.json        # design tokens (visual-surveyor)
  sources.md         # every evidence row, grouped by section
  evidence.jsonl     # the ledger
  components/        # NN-name.md + NN-name.html per component
  applied/           # demo pages for a fictional brand (only with --apply)
  findings/          # one file per agent
  assets/            # only official downloadable assets, with a README of origins
```

## Verification

Before reporting, check all of these. Fix or remove anything that fails.

- [ ] Every factual sentence in `brand-book.md` cites at least one evidence id that exists in `evidence.jsonl`.
- [ ] No `stated` claim cites a third-party domain.
- [ ] Every `inferred` row has a non-empty `basis`, and every id in it exists.
- [ ] Confidence is within the allowed range for each kind.
- [ ] The unofficial notice is on the cover and in the footer.
- [ ] Foundations contains nothing without a `stated` source.
- [ ] Every principle and every do/don't rule is `inferred` with a basis, unless stated.
- [ ] Demo pages carry no company logo, product name or real price; facts are placeholders.
- [ ] At least three page types were surveyed, or the book says why not.
- [ ] No file in `assets/` lacks an origin line in `assets/README.md`.
- [ ] The coverage table matches the counts in `evidence.jsonl`.

`scripts/check_evidence.py <out>` runs the mechanical checks (ids, kinds, confidence, basis, citations). Run it, then do the judgment checks by reading.

## Files in this skill

- `template.md`: the 13-section brand book skeleton.
- `scripts/extract-styles.js`: paste into a browser page (or run through a browser tool's JavaScript action) to pull computed styles as compact JSON.
- `scripts/check_evidence.py`: ledger and citation checker.
