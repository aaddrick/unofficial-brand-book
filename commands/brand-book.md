---
description: Build an unofficial, evidence-tagged brand book for a public website, rendered as a PDF in the brand's own style
argument-hint: <url> [--apply "<kind of business>"] [--out <dir>] [--sections <list>] [--paper letter|a4]
---

# /brand-book

Build an unofficial brand book for the site at `$ARGUMENTS`.

Load the `brand-book-template` skill first. Its rules (evidence kinds, guardrails, page-type sampling, file formats, output layout) apply to every step below and to every agent you launch.

## 1. Set up

1. Parse the arguments:
   - `<url>` (required). Normalize to the site's root origin. Ask for it if missing.
   - `--apply "<kind of business>"` (optional). Adds an applied demo: 2–3 pages for a fictional business of that kind, in this style.
   - `--out <dir>` (optional). Default: `./brand-book/<domain>/`.
   - `--sections <list>` (optional). Comma list from: `foundations,principles,logo,color,type,layout,imagery,components,signatures,voice,rules,applications,legal`. Default: all.
   - `--paper letter|a4` (optional). Default: letter.
2. Create the output folder with `findings/`, `components/` and `assets/` subfolders (and `applied/` with `--apply`), and an empty `evidence.jsonl`.
3. Record the run start time (ISO 8601). Every agent uses it as `captured` unless it captures later.

## 2. Check for an official brand book

Before any research, launch the `asset-surveyor` agent in **official-check** mode. It looks for a published brand, press or media-kit page.

- If an official brand book exists, tell the user and ask whether to continue. Default when nobody answers: continue, but every section that the official book covers links to it and records only the delta.

## 3. Research in parallel

Launch these agents in parallel. Pass each one: the URL, the output folder, the run start time, the sections it owns, and the official brand page URL if one was found.

| Agent | Sections | Writes |
| --- | --- | --- |
| `visual-surveyor` | color, type, layout, imagery, signatures, applications | `findings/visual.md`, `findings/pages.md`, `tokens.json`, `theme.json` |
| `copy-analyst` | voice | `findings/voice.md` |
| `foundations-researcher` | foundations | `findings/foundations.md` |
| `asset-surveyor` (full mode) | logo | `findings/logo.md`, `assets/` |
| `legal-checker` | legal | `findings/legal.md` |

Every agent appends its claims to `evidence.jsonl`. Skip agents whose sections were excluded by `--sections`.

## 4. Components

When the visual-surveyor has finished, launch `component-builder` with the output folder. It writes `components/NN-name.md` and `NN-name.html` and appends `E-CMP-` evidence.

## 5. Assemble

1. Read every `findings/*.md`, `components/*.md` and `evidence.jsonl`.
2. **Name the system.** Give the style a short descriptive name (two or three words) and say in "How to read this" that the name is ours.
3. **Write principles** (3–5) and **do/don't rules** (5–8 of each kind at most) from the candidates in `findings/visual.md` and `findings/voice.md`. Append each to `evidence.jsonl` as `inferred` (section `principles` or `rules`, id prefix `E-ASM-`) with its `basis`.
4. Write `brand-book.md` from the skill's `template.md`, filling each section from the findings. Every factual sentence ends with its evidence id(s), e.g. `[E-VIS-0042]`. Keep the `<!-- render:... -->` markers where the template has them.
5. Write `sources.md`: every evidence row grouped by section, with URL, capture date and method.
6. Fill the coverage table: for each section, how many claims are stated, observed and inferred, and its status.

## 6. Applied demo (only with --apply)

Launch `demo-designer` with the output folder and the `--apply` brief. It writes `applied/README.md` and 2–3 pages. Then fill the applied paragraph in section 12 of `brand-book.md` from `applied/README.md`.

## 7. Verify

Run the checks in the skill's **Verification** section, starting with `python3 ${CLAUDE_PLUGIN_ROOT}/skills/brand-book-template/scripts/check_evidence.py <out>`. Fix or remove anything that fails. Do not skip this step.

## 8. Render the PDF

1. If `${CLAUDE_PLUGIN_ROOT}/skills/brand-book-template/render/node_modules` is missing, run `npm install` there.
2. Run `node ${CLAUDE_PLUGIN_ROOT}/skills/brand-book-template/render/render.mjs <out>` with `--paper` if given.
3. Fix every `WARN` it prints (missing evidence ids, low contrast, components or demo pages that failed to draw) and render again.
4. Open the page previews in `<out>/build/` and look at every page. Fix overflow, clipped text, empty pages or unreadable pairs by adjusting `theme.json`, the component fragments or the demo pages, then render again. If no previews were made, say so in the report.

## 9. Report

Tell the user in a few lines:
- where `brand-book.pdf` and the output folder are;
- the system's name and its principles in one line each;
- the coverage table (sections strong, thin, or empty), and the page types surveyed;
- anything the guardrails stopped (for example, an official logo guide that was linked rather than copied).
