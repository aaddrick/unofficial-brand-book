<p align="center">
  <img src=".github/assets/social-preview.png" alt="Unofficial Brand Book" width="640">
</p>

<p align="center">
  <strong>Unofficial Brand Book</strong><br>
  <em>Reverse-engineer a brand book from any public website, with every claim cited.</em>
</p>

<p align="center">
  <a href="UNLICENSE"><img src="https://img.shields.io/github/license/aaddrick/unofficial-brand-book?style=flat" alt="License"></a>
  <a href=".github/workflows/checks.yml"><img src="https://img.shields.io/github/actions/workflow/status/aaddrick/unofficial-brand-book/checks.yml?label=checks&style=flat" alt="Checks"></a>
  <a href=".github/workflows/plugin-load-check.yml"><img src="https://img.shields.io/github/actions/workflow/status/aaddrick/unofficial-brand-book/plugin-load-check.yml?label=plugin%20loads&style=flat" alt="Plugin loads"></a>
</p>

<p align="center">
  <a href="https://www.linkedin.com/in/aaddrick/">Connect on LinkedIn!</a>
</p>

A Claude plugin that builds an **unofficial brand book** for any public website, delivered as a designed PDF in the brand's own style: foundations, principles, logo, color, typography, layout, imagery, components, signature moves, voice, do & don't, applications and legal. Optionally it proves the system transfers by designing pages for a fictional business in the same style.

It does not pretend to know the company's rules. Every claim is tagged:

- **Stated:** the company said it publicly, with the URL.
- **Observed:** measured from the live site (computed CSS, logo placements, copy).
- **Inferred:** a pattern drawn from the evidence above, labeled as a reading, not a rule.

Sections with no public evidence stay empty and say so.

## Install

<details open>
<summary><strong>Claude Code</strong></summary>

```bash
claude plugin marketplace add aaddrick/unofficial-brand-book
```

```bash
claude plugin install unofficial-brand-book@unofficial-brand-book
```

Or, inside a session on Claude Code 2.1.275 or later, in one step:

```
/plugin install unofficial-brand-book --marketplace aaddrick/unofficial-brand-book
```

Check that it installed:

```bash
claude plugin list
```

This adds the `/unofficial-brand-book:brand-book` command (also reachable as `/brand-book` when no other plugin claims the name), the `brand-book-template` skill, and seven research and design subagents.

To update later:

```bash
claude plugin marketplace update unofficial-brand-book
```

</details>

<details>
<summary><strong>Claude Desktop, Cowork, and claude.ai</strong></summary>

**Step 1.** Open **Customize > Plugins**, select **Add**, then **Add marketplace**.

**Step 2.** Choose **Add from a repository**.

**Step 3.** Enter `aaddrick/unofficial-brand-book`. Leave **Sync automatically** on so the plugin updates when this repository does. Then select **Sync**.

**Step 4.** Select **Add** next to **Unofficial Brand Book**.

**Step 5.** Claude confirms the plugin is installed. It also appears in the desktop app and Cowork on the same account.

The full run needs a browser tool and a shell that can run Node, so it works best in Claude Code (CLI or the desktop app's Code tab) and Cowork. In a plain chat without those, the research and writing still run, but the visual measurements and the PDF are skipped, and the report says so.

</details>

## Requirements

| Needed for | What |
| --- | --- |
| Visual measurements (color, type, layout, components) | A browser tool in the session: Claude in Chrome, the desktop app's built-in browser, or a Playwright MCP server. |
| PDF rendering | Node 18+ and a Chromium browser: `npx playwright install chromium`, or set `CHROME_PATH` to an installed Chrome. The command runs `npm install` in the plugin's `render/` folder on first use. |
| Page previews (optional) | `pdftoppm` from poppler (`brew install poppler`, `apt install poppler-utils`). Lets the agent look at each page and fix layout problems. |
| Evidence checker | Python 3.10+. Standard library only. |

## Use

Run it from the folder you want the output in:

```
/brand-book https://example.com
```

| Option | What it does | Default |
| --- | --- | --- |
| `--apply "<kind of business>"` | Adds 2–3 pages for a fictional business of that kind, designed in the measured style. | off |
| `--out <dir>` | Where to write the book. | `./brand-book/<domain>/` |
| `--sections <list>` | Comma list from `foundations,principles,logo,color,type,layout,imagery,components,signatures,voice,rules,applications,legal`. | all |
| `--paper letter\|a4` | PDF paper size. | `letter` |

Examples:

```
/brand-book https://example.com --apply "a snowboard rental shop"
/brand-book https://example.com --out ./research/example --sections color,type,voice --paper a4
```

You can also just ask: "build an unofficial brand book for example.com". Claude picks up the skill and the agents from there.

A full run launches several agents in parallel and visits many pages, so expect it to take a while and use a fair amount of tokens. Narrow it with `--sections` when you only need part of the book.

## What it does

1. **Checks for an official brand book** first, and defers to it if one exists.
2. **Runs five research agents in parallel:**

   | Agent | Covers |
   | --- | --- |
   | `visual-surveyor` | color, type, layout per page type, shape, texture, motion, signature moves; writes `tokens.json` and `theme.json` |
   | `copy-analyst` | voice traits, vocabulary, writing mechanics, say/not pairs |
   | `foundations-researcher` | stated mission, vision, values, audience, dated history |
   | `asset-surveyor` | official brand pages, press kits, observed logo usage |
   | `legal-checker` | legal entity, trademarks, terms, licensing, contacts |

   It surveys at least three page types (home, category, listing, detail), not just the home page.
3. **Draws the components** (`component-builder`): header, buttons, cards, rows and so on, each rebuilt from the measured tokens with an anatomy note.
4. **Names the system and writes principles and do/don't rules**, all tagged inferred with the evidence they rest on.
5. **Optionally applies it** (`demo-designer`, with `--apply`): 2–3 pages for a fictional business, with placeholders for every fact and no company marks.
6. **Assembles** `brand-book.md` from a 13-section template, with a coverage table.
7. **Verifies** every citation against the evidence ledger (`scripts/check_evidence.py`).
8. **Renders `brand-book.pdf`** in the brand's own measured look: its colors, its fonts (open-licensed substitutes where the originals aren't), its corner radius and border style. Cover; key-facts strip and coverage table; principle and signature-move cards; color swatches with contrast ratios and usage counts; type specimens set in real site copy; a spacing scale; component drawings; do & don't in two columns; the applied pages; evidence marks colored by kind; and a sources appendix. Every page footer says it is unofficial.

### PDF rendering

```bash
cd skills/brand-book-template/render
npm install                       # first run only
node render.mjs <out-dir>         # --paper a4, --print-friendly (white page, brand accents)
```

Needs a Chromium browser: `npx playwright install chromium`, or set `CHROME_PATH` to an installed Chrome. Fonts come from Fontsource packages (open licenses) and are cached in `render/.font-cache/`. If `pdftoppm` (poppler) is installed, page previews land in `<out>/build/` so the agent can check the layout.

## Output

```
brand-book/<domain>/
  brand-book.pdf    the designed book
  brand-book.md     the book, as markdown
  theme.json        which tokens play which role in the PDF, plus key facts
  components/       one drawing (.html) and note (.md) per component
  applied/          demo pages for a fictional brand (with --apply)
  tokens.json       design tokens
  sources.md        every source, grouped by section
  evidence.jsonl    one row per claim
  findings/         each agent's notes and raw captures
  assets/           official downloadable assets only, with origins
```

## Guardrails

- Never invents a mission, values or history.
- Never redraws, traces or rebuilds a logo or mascot; it links the company's own files.
- Marks every page "Unofficial. Not affiliated with or endorsed by <Company>."
- Public sources only: no sign-ins, paywalls or bot-check bypassing.
- Short quotes, mostly paraphrase.

## Re-rendering the PDF by hand

Edit `brand-book.md` or `theme.json` in the output folder, then re-render from a clone of this repository:

```bash
cd skills/brand-book-template/render
npm install                       # first run only
node render.mjs <out-dir>         # --paper a4, --print-friendly (white page, brand accents)
```

Fonts come from Fontsource packages (open licenses) and are cached in `render/.font-cache/`. If `pdftoppm` is installed, page previews land in `<out>/build/`.

## What is inside

| Path | What it is |
| --- | --- |
| `.claude-plugin/plugin.json` | Plugin manifest |
| `.claude-plugin/marketplace.json` | Marketplace that lists this one plugin |
| `commands/brand-book.md` | The `/brand-book` command: the orchestrator |
| `agents/*.md` | Seven subagents: five researchers, a component builder, a demo designer |
| `skills/brand-book-template/SKILL.md` | Evidence rules, guardrails, file formats, verification checklist |
| `skills/brand-book-template/template.md` | The 13-section book template |
| `skills/brand-book-template/scripts/extract-styles.js` | Pulls computed styles from a page through a browser tool |
| `skills/brand-book-template/scripts/check_evidence.py` | Checks the evidence ledger and every citation |
| `skills/brand-book-template/render/` | The PDF renderer (Node + Playwright) |
| `scripts/check_configs.py` | Repo checks: manifests, frontmatter, file references |

## Status

0.1.0. The renderer and checker are tested on a hand-built sample. The research agents have not yet run end to end, so expect rough edges and please [open an issue](https://github.com/aaddrick/unofficial-brand-book/issues) with the URL when a run goes wrong.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The most useful reports name the site, the section that went wrong, and the evidence row that should have stopped it.

## License

Public domain. See [UNLICENSE](UNLICENSE). The books it produces describe other companies' brands; they are yours to use, but the brands, marks and copy they document belong to those companies.
