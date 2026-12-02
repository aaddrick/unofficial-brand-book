# Contributing

Bug reports, prompt fixes and renderer improvements are welcome.

## Report a bad run

A useful report has:

- the URL and the exact `/brand-book` arguments,
- the section that went wrong and what it said,
- what it should have said, and the evidence row (or missing row) in `evidence.jsonl` that would have caught it,
- the model, if the behaviour is model-specific.

Don't attach a whole output folder if the site's copy or assets are in it. A few lines from `evidence.jsonl` and a screenshot of the page are usually enough.

## Change the prompts

| What | Where |
| --- | --- |
| The run order, arguments and report | `commands/brand-book.md` |
| Evidence kinds, guardrails, file formats, verification | `skills/brand-book-template/SKILL.md` |
| What each researcher looks for | `agents/*.md` |
| The book's sections | `skills/brand-book-template/template.md` |

Rules every change keeps:

- Every claim stays traceable to a row in `evidence.jsonl`. `check_evidence.py` must still pass.
- No redrawing, tracing or rebuilding a company's logo or mascot.
- Every page still says it is unofficial.
- Public sources only.

Point at files inside the plugin with `${CLAUDE_PLUGIN_ROOT}/...`, never a bare relative path: the plugin runs from its install folder, not the user's working directory. `scripts/check_configs.py` fails if a `${CLAUDE_PLUGIN_ROOT}` path points at nothing.

Keep frontmatter short. Claude loads every skill and agent description at the start of each session, and frontmatter must stay under 1024 characters.

## Change the renderer

`skills/brand-book-template/render/render.mjs` turns an output folder into `brand-book.pdf`. Test against a real output folder and look at every page in `<out>/build/` before opening a pull request. Add dependencies to `package.json` and commit the updated `package-lock.json`.

## Release

Bump `version` in `.claude-plugin/plugin.json`. Installed copies update when the marketplace syncs.

## Before you open a pull request

```bash
python3 scripts/check_configs.py
claude plugin validate . --strict
claude plugin validate .claude-plugin/plugin.json --strict
```

The `plugin loads` workflow installs the plugin into a scratch Claude Code config and checks that the command, the skill and every agent are there. It runs on pull requests that touch a manifest, a prompt, or the skill.

## Social preview

`scripts/make_card.py` draws `.github/assets/social-preview.png` and `.github/assets/icon.png` (and the SVGs they render from) with `rsvg-convert`. GitHub reads the preview only from **Settings > General > Social preview**, so upload the new PNG there by hand after you regenerate it.
