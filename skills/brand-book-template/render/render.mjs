#!/usr/bin/env node
// Render an unofficial brand book folder to a PDF themed with the brand's own measured look.
//
// Usage: node render.mjs <out-dir> [--paper letter|a4] [--print-friendly] [--html-only] [--preview N]
//
// Reads:  <out>/brand-book.md, theme.json, tokens.json, evidence.jsonl, sources.md,
//         components/NN-name.{md,html}, applied/README.md + applied/NN-name.html
// Writes: <out>/brand-book.pdf, <out>/build/brand-book.html, <out>/build/*.png

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';

const HERE = dirname(fileURLToPath(import.meta.url));
const FONT_CACHE = join(HERE, '.font-cache');
const VERSION = JSON.parse(readFileSync(join(HERE, '..', '..', '..', '.claude-plugin', 'plugin.json'), 'utf8')).version;

// ---------- args ----------
const argv = process.argv.slice(2);
if (!argv[0] || argv[0].startsWith('-')) {
  console.error('Usage: node render.mjs <out-dir> [--paper letter|a4] [--print-friendly] [--html-only] [--preview N]');
  process.exit(2);
}
const OUT = resolve(argv[0]);
const BUILD = join(OUT, 'build');
mkdirSync(BUILD, { recursive: true });
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const PAPER = opt('--paper', 'letter');
const PREVIEW = Number(opt('--preview', 40));
const read = (f, d = null) => (existsSync(join(OUT, f)) ? readFileSync(join(OUT, f), 'utf8') : d);
const warn = (m) => console.warn(`WARN: ${m}`);

// ---------- inputs ----------
const md = read('brand-book.md');
if (!md) { console.error(`No brand-book.md in ${OUT}`); process.exit(1); }
const themeRaw = JSON.parse(read('theme.json', '{}'));
const theme = withDefaults(themeRaw);
const tokens = JSON.parse(read('tokens.json', '{}'));
const evidence = new Map();
for (const line of (read('evidence.jsonl', '') || '').split('\n')) {
  if (!line.trim()) continue;
  try { const r = JSON.parse(line); evidence.set(r.id, r); } catch { /* checker reports bad rows */ }
}
const sourcesMd = read('sources.md', '');
const listDir = (d, re) => (existsSync(join(OUT, d)) ? readdirSync(join(OUT, d)).filter((n) => re.test(n)).sort() : []);

function withDefaults(t) {
  const dark = (t.mode || 'dark') === 'dark';
  const c = {
    ground: dark ? '#0b0b0c' : '#ffffff', surface: dark ? '#151517' : '#f5f5f4',
    ink: dark ? '#ffffff' : '#111111', muted: dark ? '#a1a1aa' : '#555555',
    line: dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)',
    accent: '#3b82f6', accent2: '#f59e0b', accent3: '#10b981',
    ...(t.color || {}),
  };
  const f = (role, fam, w) => ({ family: fam, weight: w, source: 'google', ...((t.fonts || {})[role] || {}) });
  return {
    company: t.company || 'Company', site: t.site || '', mode: dark ? 'dark' : 'light',
    color: c,
    fonts: { display: f('display', 'Inter', 800), heading: f('heading', 'Inter', 600), body: f('body', 'Inter', 400) },
    shape: { radius: '0px', border: '1px', ...(t.shape || {}) },
    labels: { uppercase: true, tracking: '0.18em', ...(t.labels || {}) },
    effects: { glow: false, ...(t.effects || {}) },
    keyfacts: Array.isArray(t.keyfacts) ? t.keyfacts.slice(0, 6) : [],
    runDate: t.runDate || new Date().toISOString().slice(0, 10),
  };
}

if (flag('--print-friendly')) {
  Object.assign(theme.color, { ground: '#ffffff', surface: '#f4f4f5', ink: '#111111', muted: '#52525b', line: 'rgba(0,0,0,0.16)' });
  theme.mode = 'light';
  theme.effects.glow = false;
}
const C = theme.color;

// ---------- color math (hex, rgb(a), oklch -> sRGB; contrast) ----------
function parseColor(v) {
  const s = String(v || '').trim().toLowerCase();
  let m;
  if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) {
    let h = m[1]; if (h.length <= 4) h = [...h].map((x) => x + x).join('');
    const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    return [...n, h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  }
  if ((m = /^rgba?\(([^)]+)\)$/.exec(s))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  if ((m = /^oklch\(([^)]+)\)$/.exec(s))) {
    const p = m[1].split(/[\s/]+/).filter(Boolean);
    let L = parseFloat(p[0]); if (p[0].endsWith('%')) L /= 100;
    const Ch = parseFloat(p[1]); const H = (parseFloat(p[2]) || 0) * Math.PI / 180;
    const alpha = p[3] !== undefined ? (p[3].endsWith('%') ? parseFloat(p[3]) / 100 : parseFloat(p[3])) : 1;
    const a = Ch * Math.cos(H), b = Ch * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const ss = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    const lin = [
      4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * ss,
      -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * ss,
      -0.0041960863 * l - 0.7034186147 * mm + 1.7076147010 * ss,
    ];
    const enc = (x) => { x = Math.min(1, Math.max(0, x)); return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055); };
    return [...lin.map(enc), alpha];
  }
  return null;
}
const groundRgb = parseColor(C.ground) || [0, 0, 0, 1];
function flatten(v) { // composite any alpha over the ground
  const c = parseColor(v); if (!c) return null;
  const a = c[3] ?? 1;
  return [0, 1, 2].map((i) => c[i] * a + groundRgb[i] * (1 - a));
}
function lum(rgb) {
  const [r, g, b] = rgb.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const toHex = (rgb) => '#' + rgb.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();

// ---------- fonts (open-licensed Fontsource packages only) ----------
const fontNotes = [];
function fontLinks() {
  const links = [];
  const byFamily = new Map();
  for (const [role, f] of Object.entries(theme.fonts)) {
    const set = byFamily.get(f.family) || { weights: new Set([400]), source: f.source, substituteFor: f.substituteFor };
    set.weights.add(Number(f.weight) || 400);
    if (role === 'body') set.weights.add(600);
    byFamily.set(f.family, set);
  }
  // type styles may use extra weights of the same families
  for (const s of typeStyles(true)) {
    const fam = String(s.family || '').split(',')[0].replace(/["']/g, '').trim();
    if (byFamily.has(fam)) byFamily.get(fam).weights.add(Number(s.fontWeight) || 400);
  }
  const slugOf = (fam) => fam.toLowerCase().replace(/\s+/g, '-');
  const pkgDir = (fam) => join(FONT_CACHE, 'node_modules', '@fontsource', slugOf(fam));
  const toInstall = [...byFamily].filter(([fam, s]) => s.source !== 'system' && !existsSync(pkgDir(fam))).map(([fam]) => `@fontsource/${slugOf(fam)}`);
  if (toInstall.length) {
    try {
      mkdirSync(FONT_CACHE, { recursive: true });
      if (!existsSync(join(FONT_CACHE, 'package.json'))) writeFileSync(join(FONT_CACHE, 'package.json'), '{"private":true}');
      execFileSync('npm', ['install', '--no-audit', '--no-fund', ...toInstall], { cwd: FONT_CACHE, stdio: 'ignore' });
    } catch { /* individual families fall through to Google Fonts */ }
  }
  for (const [family, s] of byFamily) {
    if (s.substituteFor) fontNotes.push(`${family} stands in for ${s.substituteFor}, which is not openly licensed.`);
    if (s.source === 'system') continue;
    const pkg = pkgDir(family);
    if (existsSync(pkg)) {
      const available = readdirSync(pkg).filter((n) => /^\d{3}\.css$/.test(n)).map((n) => Number(n.slice(0, 3)));
      for (const w of s.weights) {
        const pick = available.length ? available.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)) : null;
        if (pick) links.push(pathToFileURL(join(pkg, `${pick}.css`)).href);
      }
    } else {
      const ws = [...s.weights].sort((a, b) => a - b).join(';');
      links.push(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@${ws}&display=block`);
      fontNotes.push(`${family} loaded from Google Fonts (Fontsource package unavailable).`);
    }
  }
  return [...new Set(links)].map((h) => `<link rel="stylesheet" href="${h}">`).join('\n');
}

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const stack = (role) => `"${theme.fonts[role].family}", ${role === 'body' ? 'system-ui, sans-serif' : 'sans-serif'}`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function evidenceMarks(html) {
  return html.replace(/\[((?:E-[A-Z]+-\d{4}(?:\s*,\s*)?)+)\]/g, (_, list) => {
    const ids = list.split(/\s*,\s*/).filter(Boolean);
    return `<span class="ev">${ids.map((id) => {
      const kind = evidence.get(id)?.kind || 'missing';
      return `<span class="ev-${kind}" title="${esc(kind)}">${esc(id.replace(/^E-/, ''))}</span>`;
    }).join('')}</span>`;
  });
}

function colorTokensAll() {
  return (tokens?.color?.tokens || []).map((t) => ({
    name: t.name, value: typeof t.value === 'object' ? Object.values(t.value)[0] : t.value, usage: t.usage || '', count: t.count,
  }));
}
function colorTokens() {
  let list = colorTokensAll();
  if (Array.isArray(themeRaw.swatches)) list = themeRaw.swatches.map((n) => list.find((t) => t.name === n)).filter(Boolean);
  return list.slice(0, 12);
}
function typeStyles(all = false) {
  const out = [];
  const t = tokens?.type || {};
  const fams = t.families || {};
  for (const g of t.groups || []) for (const s of g.styles || []) out.push({ ...s, family: s.family || fams[g.family] || g.family });
  for (const s of t.styles || []) out.push({ ...s, family: fams[s.family] || s.family });
  return all ? out : out.slice(0, 6);
}

// CSS variables shared by component fragments and demo pages
function cssVars() {
  const v = {
    ground: C.ground, surface: C.surface, ink: C.ink, muted: C.muted, line: C.line,
    accent: C.accent, accent2: C.accent2, accent3: C.accent3,
    'font-display': stack('display'), 'font-heading': stack('heading'), 'font-body': stack('body'),
    radius: theme.shape.radius, border: theme.shape.border,
  };
  for (const t of colorTokensAll()) if (/^[a-z0-9-]+$/i.test(t.name) && !(t.name in v)) v[t.name] = t.value;
  return `:root{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}`;
}

// ---------- page html builders ----------
const swatchesHtml = () => {
  const list = colorTokens();
  if (!list.length) return '';
  return `<div class="swatches">${list.map((s) => {
    const rgb = flatten(s.value);
    let chipText = '';
    if (rgb) {
      const onWhite = ratio(rgb, [255, 255, 255]); const onBlack = ratio(rgb, [0, 0, 0]);
      const useWhite = onWhite >= onBlack;
      chipText = `<span class="aa" style="color:${useWhite ? '#fff' : '#000'}">Aa ${(useWhite ? onWhite : onBlack).toFixed(1).replace(/\.0$/, '')}:1</span>`;
    }
    const hex = rgb && !/^#/.test(s.value) ? ` · ≈${toHex(rgb)}` : '';
    const count = s.count ? `<span class="count">on ${Number(s.count).toLocaleString('en-US')} elements</span>` : '';
    return `<figure class="swatch">
      <div class="chip" style="background:${esc(s.value)}">${chipText}</div>
      <figcaption><b>${esc(s.name)}</b><code>${esc(s.value)}${esc(hex)}</code>${count}<span>${esc(s.usage.length > 64 ? s.usage.slice(0, 62) + '…' : s.usage)}</span></figcaption>
    </figure>`;
  }).join('')}</div>`;
};

const typeHtml = () => {
  const roles = ['display', 'heading', 'body'].map((r) => {
    const f = theme.fonts[r];
    return `<div class="specimen">
      <div class="aa" style="font-family:${esc(stack(r))};font-weight:${esc(f.weight)}">Aa</div>
      <div class="meta"><span class="label">${r}</span><b>${esc(f.family)} ${esc(f.weight)}${f.substituteFor ? ` <i>(for ${esc(f.substituteFor)})</i>` : ''}</b>
      <span style="font-family:${esc(stack(r))};font-weight:${esc(f.weight)}">ABCDEFGHIJKLM abcdefghijklm 0123456789</span></div></div>`;
  }).join('');
  const styles = typeStyles();
  const scale = styles.length ? `<table class="scale"><tbody>${styles.map((s) => {
    const px = parseFloat(s.fontSize) || 16;
    const shown = Math.min(px, 30);
    const fam = String(s.family || '').replace(/"/g, "'");
    const text = s.sample || s.name;
    const lh = s.lineHeight ? `/${String(s.lineHeight).replace('px', '')}` : '';
    return `<tr><td class="label">${esc(s.name)}</td><td><span style="font-family:${esc(fam)};font-size:${shown}px;font-weight:${esc(s.fontWeight || 400)};letter-spacing:${esc(s.letterSpacing || 'normal')};text-transform:${esc(s.textTransform || 'none')};line-height:1.1">${esc(text)}</span></td><td class="dim">${esc(String(s.fontSize).replace('px', ''))}${esc(lh)} · ${esc(s.fontWeight)}${s.letterSpacing && s.letterSpacing !== 'normal' ? ' · ' + esc(s.letterSpacing) : ''}${s.textTransform && s.textTransform !== 'none' ? ' · ' + esc(s.textTransform) : ''}</td></tr>`;
  }).join('')}</tbody></table>` : '';
  return `<div class="specimens">${roles}</div>${scale}`;
};

const spacingHtml = () => {
  const list = (tokens?.spacing?.tokens || []).map((t) => ({ name: t.name, px: parseFloat(t.value), value: t.value, usage: t.usage || '' }))
    .filter((t) => t.px > 0).sort((a, b) => a.px - b.px).slice(0, 10);
  if (!list.length) return '';
  const max = Math.max(...list.map((t) => t.px));
  return `<div class="spacing">${list.map((t) => `<div class="step"><div class="bar" style="width:${Math.max(3, (t.px / max) * 100)}%"></div><b>${esc(t.value)}</b><span>${esc(t.usage.length > 60 ? t.usage.slice(0, 58) + '…' : t.usage)}</span></div>`).join('')}</div>`;
};

// ---------- screenshots of components and demo pages ----------
let browser;
async function getBrowser() {
  if (browser) return browser;
  const { chromium } = await import('playwright');
  for (const launch of [
    () => process.env.CHROME_PATH && chromium.launch({ executablePath: process.env.CHROME_PATH }),
    () => chromium.launch(),
    () => chromium.launch({ channel: 'chrome' }),
  ]) {
    try { browser = await launch(); if (browser) return browser; } catch { /* try next */ }
  }
  console.error('No browser found. Run `npx playwright install chromium`, or set CHROME_PATH.');
  process.exit(1);
}

const FONTS = fontLinks();
const injectHead = `${FONTS}<style>${cssVars()}</style>`;

async function shootFragment(name, fragment) {
  const doc = `<!doctype html><html><head><meta charset="utf-8">${injectHead}<style>
    body{margin:0;background:var(--ground);color:var(--ink);font-family:var(--font-body)}
    #root{display:inline-block;padding:20px;max-width:1400px}</style></head><body><div id="root">${fragment}</div></body></html>`;
  const file = join(BUILD, `cmp-${name}.html`); writeFileSync(file, doc);
  const page = await (await getBrowser()).newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const png = join(BUILD, `cmp-${name}.png`);
  const box = await page.locator('#root').boundingBox();
  await page.locator('#root').screenshot({ path: png });
  await page.close();
  return { png, w: box.width, h: box.height };
}

async function shootPage(name, html) {
  const doc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${injectHead}`) : `<!doctype html><html><head>${injectHead}</head><body>${html}</body></html>`;
  const file = join(BUILD, `applied-${name}.html`); writeFileSync(file, doc);
  const page = await (await getBrowser()).newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const full = join(BUILD, `applied-${name}-full.png`);
  const top = join(BUILD, `applied-${name}-top.png`);
  await page.screenshot({ path: full, fullPage: true });
  await page.screenshot({ path: top, clip: { x: 0, y: 0, width: 1440, height: 1000 } });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.close();
  return { full, top, height };
}

const titleOf = (mdText, fallback) => (/^#\s+(.+)$/m.exec(mdText || '')?.[1] || fallback).trim();
const prettyName = (file) => file.replace(/^\d+-/, '').replace(/\.(md|html)$/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

async function componentsHtml() {
  const files = listDir('components', /\.html$/);
  if (!files.length) return '';
  const cards = [];
  for (const f of files) {
    const base = f.replace(/\.html$/, '');
    const notes = read(`components/${base}.md`, '');
    try {
      const shot = await shootFragment(base, read(`components/${f}`));
      const wide = shot.w > 720;
      cards.push(`<figure class="cmp${wide ? ' wide' : ''}"><div class="shot"><img src="${pathToFileURL(shot.png).href}" style="max-width:${Math.min(shot.w, wide ? 1100 : 700) * 0.62}px"></div>
        <figcaption><b>${esc(titleOf(notes, prettyName(base)))}</b>${evidenceMarks(marked.parse((notes || '').replace(/^#.*\n/, '')))}</figcaption></figure>`);
    } catch (e) { warn(`component ${f} failed to draw: ${e.message.split('\n')[0]}`); }
  }
  return `<div class="cmps">${cards.join('')}</div>`;
}

async function appliedHtml() {
  const files = listDir('applied', /\.html$/);
  if (!files.length) return '';
  const readme = read('applied/README.md', '');
  const brand = titleOf(readme, 'Applied demo');
  const pages = [];
  for (const f of files) {
    const base = f.replace(/\.html$/, '');
    try {
      const s = await shootPage(base, read(`applied/${f}`));
      if (s.height > 4000) warn(`applied/${f} is ${s.height}px tall; the thumbnail will be very small`);
      pages.push(`<section class="applied"><header class="ap-head"><span class="label">Applied · ${esc(brand)}</span><h3>${esc(prettyName(base))}</h3><span class="label">Illustration, not evidence. Facts are placeholders.</span></header>
        <div class="ap-body"><div class="ap-full"><img src="${pathToFileURL(s.full).href}"></div><div class="ap-top"><img src="${pathToFileURL(s.top).href}"></div></div></section>`);
    } catch (e) { warn(`applied page ${f} failed to draw: ${e.message.split('\n')[0]}`); }
  }
  const intro = readme ? `<div class="ap-intro">${marked.parse(readme.replace(/^#.*\n/, ''))}</div>` : '';
  return { intro, pages: pages.join('\n') };
}

// ---------- markdown -> sections ----------
let body = md.replace(/\n-{3,}\s*\n+\*?Unofficial[^\n]*\*?\s*$/i, '\n');
const MARK = { swatches: '@@SWATCHES@@', type: '@@TYPE@@', spacing: '@@SPACING@@', components: '@@COMPONENTS@@', applied: '@@APPLIED@@' };
for (const [k, v] of Object.entries(MARK)) body = body.replace(new RegExp(`<!--\\s*render:${k}\\s*-->`, 'g'), v);

const parts = body.split(/^## /m);
const preamble = parts.shift();
const sections = parts.map((p) => { const nl = p.indexOf('\n'); return { title: p.slice(0, nl).trim(), body: p.slice(nl + 1) }; });

const CMP = await componentsHtml();
const APPLIED = await appliedHtml();

// wrap each h3 and what follows it in a block, so sections can lay blocks out in columns
const blocks = (html) => (/<h3/.test(html) ? html.replace(/<h3/g, '</div><div class="block"><h3').replace(/^/, '<div class="lead">') + '</div>' : html);

const render = (s) => {
  let h = blocks(evidenceMarks(marked.parse(s)));
  const sub = (m, v) => { h = h.replace(new RegExp(`<p>${m}</p>|${m}`, 'g'), () => v); };
  sub(MARK.swatches, swatchesHtml());
  sub(MARK.type, typeHtml());
  sub(MARK.spacing, spacingHtml());
  sub(MARK.components, CMP);
  sub(MARK.applied, APPLIED ? APPLIED.intro : '');
  return h;
};

const intro = sections.filter((s) => !/^\d+\./.test(s.title));
const numbered = sections.filter((s) => /^\d+\./.test(s.title));
const preambleHtml = render(preamble.replace(/^# .*\n/, ''));

// ---------- css ----------
const longest = Math.max(...theme.company.split(/\s+/).map((w) => w.length));
const coverSize = Math.max(44, Math.min(104, Math.floor(720 / (longest * 0.82))));
const band = [C.accent, C.accent2, C.accent3, C.ink].filter(Boolean);
const glow = (col) => (theme.effects.glow ? `0 0 18px ${col}` : 'none');
const label = `text-transform:${theme.labels.uppercase ? 'uppercase' : 'none'};letter-spacing:${theme.labels.tracking}`;
const [pw, ph] = PAPER === 'a4' ? ['297mm', '210mm'] : ['11in', '8.5in'];
const round = parseFloat(theme.shape.radius) > 0;

const css = `
@page { size: ${pw} ${ph}; margin: 0.6in 0.75in 0.7in; background: ${C.ground};
  @bottom-left { content: "Unofficial · Not affiliated with or endorsed by ${theme.company.replace(/"/g, '')}"; font: 7.5pt ${stack('body')}; color: ${C.muted}; ${label}; }
  @bottom-right { content: counter(page) " / " counter(pages); font: 7.5pt ${stack('body')}; color: ${C.muted}; letter-spacing: 0.1em; }
}
@page cover { margin: 0; @bottom-left { content: none } @bottom-right { content: none } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: ${C.ground}; color: ${C.ink}; font: 10.5pt/1.55 ${stack('body')}; }
.label { font-family: ${stack('body')}; font-size: 7.5pt; ${label}; color: ${C.muted}; }

.cover { page: cover; width: ${pw}; height: ${ph}; position: relative; padding: 0.8in 0.85in; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; break-after: page; }
.cover .top { display: flex; justify-content: space-between; }
.cover .top .label:first-child { color: ${C.accent2}; }
.cover h1 { font-family: ${stack('display')}; font-weight: ${theme.fonts.display.weight}; font-size: ${coverSize}pt; line-height: 0.95; margin: 0; color: ${C.ink}; max-width: 7.6in; text-shadow: ${glow(C.accent)}; }
.cover .sub { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 15pt; color: ${C.muted}; margin-top: 0.22in; }
.cover .band { display: flex; height: 0.55in; width: 5.2in; }
.cover .band div { border-radius: ${theme.shape.radius}; }
.cover .notice { position: absolute; right: 0.85in; bottom: 0.8in; width: 3.3in; text-align: right; font-size: 8pt; line-height: 1.45; color: ${C.muted}; }

.intro { break-after: page; display: grid; grid-template-columns: 1fr 1.25fr; gap: 0.45in; }
.intro h2 { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 14pt; margin: 0 0 0.1in; }
.intro blockquote { margin: 0 0 0.18in; padding: 0.12in 0.16in; border: ${theme.shape.border} solid ${C.line}; border-radius: ${theme.shape.radius}; background: ${C.surface}; }
.intro blockquote p { margin: 0; }
.intro p { margin: 0 0 0.1in; font-size: 9.5pt; }
.keyfacts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.12in 0.2in; border-top: 2pt solid ${C.accent}; padding-top: 0.12in; margin: 0.06in 0 0.24in; }
.keyfacts div { display: flex; flex-direction: column; }
.keyfacts b { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 11pt; line-height: 1.25; }

.sec { break-before: page; }
.sec.short { break-before: auto; margin-top: 0.45in; break-inside: avoid; }
.opener { display: grid; grid-template-columns: auto 1fr; gap: 0.3in; align-items: end; padding-bottom: 0.14in; margin-bottom: 0.22in; border-bottom: ${theme.shape.border} solid ${C.line}; break-after: avoid; }
.opener .num { font-family: ${stack('display')}; font-weight: ${theme.fonts.display.weight}; font-size: 54pt; line-height: 0.85; color: ${C.accent}; text-shadow: ${glow(C.accent)}; }
.opener h2 { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 23pt; line-height: 1.1; margin: 0.04in 0 0; }
.opener .label { color: ${C.accent2}; }
.content { max-width: 8.2in; }
.content p { margin: 0 0 0.1in; }
.content ul { list-style: none; padding: 0; margin: 0 0 0.14in; }
.content li { position: relative; padding-left: 0.2in; margin-bottom: 0.06in; break-inside: avoid; }
.content ul > li::before { content: ""; position: absolute; left: 0; top: 0.075in; width: 0.07in; height: 0.07in; background: ${C.accent}; border-radius: ${round ? '50%' : '0'}; }
.content strong { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; }
.content h3 { font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 13pt; margin: 0.12in 0 0.08in; break-after: avoid; }
.content code, figcaption code { font-family: ui-monospace, monospace; font-size: 0.86em; color: ${C.accent3}; }
.content a { color: ${C.accent}; text-decoration: none; }
table { border-collapse: collapse; width: 100%; margin: 0.08in 0 0.18in; font-size: 9pt; }
th { text-align: left; font-weight: 400; font-size: 7.5pt; ${label}; color: ${C.accent2}; border-bottom: ${theme.shape.border} solid ${C.line}; padding: 0.05in 0.08in; }
td { border-bottom: ${theme.shape.border} solid ${C.line}; padding: 0.055in 0.08in; vertical-align: top; }
td:not(:first-child), th:not(:first-child) { text-align: right; }
tr { break-inside: avoid; }

/* numbered cards: principles and signature moves */
.sec-principles ol, .sec-signature-moves ol { list-style: none; padding: 0; margin: 0.04in 0 0.16in; display: grid; grid-template-columns: repeat(auto-fit, minmax(2.2in, 1fr)); gap: 0.16in; counter-reset: card; }
.sec-principles .content, .sec-signature-moves .content { max-width: none; }
.sec-principles ol li, .sec-signature-moves ol li { counter-increment: card; border: ${theme.shape.border} solid ${C.line}; background: ${C.surface}; border-radius: ${theme.shape.radius}; padding: 0.5in 0.16in 0.16in; margin: 0; font-size: 9.5pt; position: relative; }
.sec-principles ol li::before, .sec-signature-moves ol li::before { content: counter(card, decimal-leading-zero); position: absolute; top: 0.12in; left: 0.16in; font-family: ${stack('display')}; font-weight: ${theme.fonts.display.weight}; font-size: 20pt; line-height: 1; color: ${C.accent}; }
.sec-principles ol li strong, .sec-signature-moves ol li strong { display: block; font-size: 12.5pt; line-height: 1.2; margin-bottom: 0.06in; }

/* do & don't */
.sec-do-don-t .content { max-width: none; display: grid; grid-template-columns: 1fr 1fr; gap: 0 0.35in; }
.sec-do-don-t .lead { grid-column: 1 / -1; }
.sec-do-don-t .block h3 { margin-top: 0; padding-bottom: 0.06in; border-bottom: 2pt solid ${C.accent}; }
.sec-do-don-t .block:nth-of-type(3) h3 { border-bottom-color: ${C.accent3}; }
.sec-do-don-t .block:nth-of-type(3) li::before { content: "×"; background: none; width: auto; height: auto; top: 0; color: ${C.accent3}; font-weight: 700; }

.ev { white-space: nowrap; margin-left: 0.04in; }
.ev span { display: inline-block; font: 6pt/1 ${stack('body')}; letter-spacing: 0.04em; padding: 0.02in 0.04in; margin-left: 0.02in; vertical-align: 0.12em; border-radius: ${theme.shape.radius}; }
.ev-stated { background: ${C.accent}; color: ${C.ground}; }
.ev-observed { border: 0.75pt solid ${C.accent3}; color: ${C.accent3}; }
.ev-inferred { border: 0.75pt dashed ${C.muted}; color: ${C.muted}; }
.ev-missing { background: #d00; color: #fff; }
.legend { display: flex; gap: 0.22in; margin: 0.06in 0 0.16in; font-size: 8.5pt; color: ${C.muted}; }
.legend .ev { margin: 0 0.05in 0 0; }

.swatches { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.12in; margin: 0.04in 0 0.16in; }
.swatch { margin: 0; break-inside: avoid; }
.swatch .chip { height: 0.52in; border: ${theme.shape.border} solid ${C.line}; border-radius: ${theme.shape.radius}; display: flex; align-items: flex-end; padding: 0.05in 0.07in; }
.swatch .aa { font: 600 8.5pt ${stack('heading')}; }
.swatch figcaption { display: flex; flex-direction: column; font-size: 7.2pt; line-height: 1.35; color: ${C.muted}; margin-top: 0.05in; }
.swatch figcaption b { color: ${C.ink}; font-family: ${stack('heading')}; font-size: 9pt; }
.swatch .count { color: ${C.accent2}; }
.specimens { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.16in; margin: 0.06in 0 0.16in; }
.specimen { border: ${theme.shape.border} solid ${C.line}; background: ${C.surface}; border-radius: ${theme.shape.radius}; padding: 0.14in 0.16in; break-inside: avoid; }
.specimen .aa { font-size: 36pt; line-height: 1; color: ${C.accent}; }
.specimen .meta { display: flex; flex-direction: column; gap: 0.03in; margin-top: 0.06in; font-size: 8.5pt; color: ${C.muted}; }
.specimen .meta b { color: ${C.ink}; font-family: ${stack('heading')}; font-size: 11pt; }
.specimen .meta i { color: ${C.muted}; font-style: normal; font-size: 8pt; }
.scale td { text-align: left !important; vertical-align: middle; padding: 0.03in 0.08in; }
.scale .dim { color: ${C.muted}; white-space: nowrap; text-align: right !important; }
.spacing { display: flex; flex-direction: column; gap: 0.05in; margin: 0.04in 0 0.18in; max-width: 8.2in; }
.spacing .step { display: grid; grid-template-columns: 3.2in 0.7in 1fr; align-items: center; gap: 0.12in; font-size: 8.5pt; color: ${C.muted}; }
.spacing .bar { height: 0.13in; background: ${C.accent}; border-radius: ${theme.shape.radius}; }
.spacing b { color: ${C.ink}; font-family: ${stack('heading')}; }

.cmps { display: grid; grid-template-columns: 1fr 1fr; gap: 0.2in; margin: 0.06in 0 0.2in; }
.cmp { margin: 0; break-inside: avoid; border: ${theme.shape.border} solid ${C.line}; border-radius: ${theme.shape.radius}; overflow: hidden; }
.cmp.wide { grid-column: 1 / -1; }
.cmp .shot { background: ${C.ground}; padding: 0.14in; display: flex; justify-content: center; border-bottom: ${theme.shape.border} solid ${C.line}; }
.cmp .shot img { display: block; height: auto; max-height: 1.9in; object-fit: contain; }
.cmp figcaption { padding: 0.1in 0.14in 0.04in; font-size: 8.5pt; line-height: 1.45; color: ${C.muted}; }
.cmp figcaption b { display: block; color: ${C.ink}; font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 11pt; margin-bottom: 0.03in; }
.cmp figcaption p { margin: 0 0 0.06in; }
.sec-components .content { max-width: none; }

.ap-intro { border: ${theme.shape.border} solid ${C.line}; background: ${C.surface}; border-radius: ${theme.shape.radius}; padding: 0.12in 0.16in; font-size: 9.5pt; max-width: 8.2in; }
.ap-intro p { margin: 0 0 0.06in; }
.applied { break-before: page; height: 7.1in; display: flex; flex-direction: column; }
.ap-head { display: grid; grid-template-columns: auto 1fr auto; align-items: baseline; gap: 0.2in; padding-bottom: 0.08in; border-bottom: ${theme.shape.border} solid ${C.line}; margin-bottom: 0.14in; }
.ap-head .label:first-child { color: ${C.accent2}; }
.ap-head h3 { margin: 0; font-family: ${stack('heading')}; font-weight: ${theme.fonts.heading.weight}; font-size: 15pt; }
.ap-body { flex: 1; min-height: 0; display: grid; grid-template-columns: auto 1fr; gap: 0.25in; }
.ap-full { height: 100%; overflow: hidden; }
.ap-full img { width: 3.1in; height: auto; max-height: 100%; object-fit: contain; object-position: top left; border: ${theme.shape.border} solid ${C.line}; display: block; }
.ap-top img { width: 100%; height: auto; border: ${theme.shape.border} solid ${C.line}; display: block; }

.sources { break-before: page; }
.sources .content { max-width: none; column-count: 2; column-gap: 0.4in; font-size: 7.5pt; line-height: 1.45; }
.sources .content h3 { font-size: 9pt; }
.sources .content li::before { width: 0.04in; height: 0.04in; top: 0.05in; }
.colophon { margin-top: 0.3in; font-size: 8pt; color: ${C.muted}; max-width: 8.2in; }
`;

// ---------- assemble ----------
const sectionHtml = numbered.map((s) => {
  const m = /^(\d+)\.\s*(.*)$/.exec(s.title);
  const num = m[1].padStart(2, '0');
  const text = s.body.replace(/<!--[\s\S]*?-->/g, '').trim();
  const short = text.length < 700 && !/@@|render:/.test(s.body) && !/^\s*1\.\s/m.test(text);
  let out = `<section class="sec sec-${slug(m[2])}${short ? ' short' : ''}"><header class="opener"><div class="num">${num}</div><div><div class="label">Section ${num}</div><h2>${esc(m[2])}</h2></div></header><div class="content">${render(s.body)}</div></section>`;
  if (s.body.includes(MARK.applied) && APPLIED) out += APPLIED.pages;
  return out;
}).join('\n');

const keyfactsHtml = theme.keyfacts.length ? `<div class="keyfacts">${theme.keyfacts.map((k) => `<div><span class="label">${esc(k.label)}</span><b>${esc(k.value)}${k.ev ? evidenceMarks(` [${k.ev}]`) : ''}</b></div>`).join('')}</div>` : '';

const introHtml = `<section class="intro">
  <div>${preambleHtml}${intro.filter((s) => !/coverage/i.test(s.title)).map((s) => `<h2>${esc(s.title)}</h2>${render(s.body)}`).join('')}
    <div class="legend"><span><span class="ev"><span class="ev-stated">ID</span></span>stated</span><span><span class="ev"><span class="ev-observed">ID</span></span>observed</span><span><span class="ev"><span class="ev-inferred">ID</span></span>inferred</span></div>
  </div>
  <div>${keyfactsHtml}${intro.filter((s) => /coverage/i.test(s.title)).map((s) => `<h2>${esc(s.title)}</h2>${render(s.body)}`).join('')}</div>
</section>`;

const sourcesHtml = sourcesMd ? `<section class="sources"><header class="opener"><div class="num">§</div><div><div class="label">Appendix</div><h2>Sources</h2></div></header><div class="content">${evidenceMarks(marked.parse(sourcesMd.replace(/^# .*\n/, '')))}</div>
  <div class="colophon">Rendered ${theme.runDate} by unofficial-brand-book ${VERSION}. Colors, type and spacing are taken from the site's measured tokens; component drawings are rebuilt from those tokens, not copied. ${fontNotes.map(esc).join(' ')}</div></section>` : '';

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(theme.company)} — unofficial brand book</title>
${FONTS}
<style>${css}</style></head><body>
<section class="cover">
  <div class="top"><span class="label">Unofficial brand book</span><span class="label">${esc(theme.site.replace(/^https?:\/\//, ''))}</span></div>
  <div><h1>${esc(theme.company)}</h1><div class="sub">Compiled from public sources · ${esc(theme.runDate)}</div></div>
  <div class="band">${band.map((b, i) => `<div style="flex:${[5, 3, 2, 1][i] || 1};background:${b}"></div>`).join('')}</div>
  <div class="notice">Not affiliated with or endorsed by ${esc(theme.company)}. Every claim is tagged stated, observed or inferred and listed in the sources appendix.</div>
</section>
${introHtml}
${sectionHtml}
${sourcesHtml}
</body></html>`;

// ---------- write + print ----------
const htmlPath = join(BUILD, 'brand-book.html');
writeFileSync(htmlPath, html);

for (const [a, what] of [[C.ink, 'ink on ground'], [C.muted, 'muted on ground']]) {
  const A = flatten(a); if (A && ratio(A, groundRgb.slice(0, 3)) < 4.5) warn(`${what} contrast is ${ratio(A, groundRgb.slice(0, 3)).toFixed(2)}:1 (below 4.5:1)`);
}
const missing = [...html.matchAll(/class="ev-missing"/g)].length;
if (missing) warn(`${missing} evidence marks point to ids that are not in evidence.jsonl`);

if (flag('--html-only')) { console.log(htmlPath); if (browser) await browser.close(); process.exit(0); }

const page = await (await getBrowser()).newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const pdfPath = join(OUT, 'brand-book.pdf');
await page.pdf({ path: pdfPath, printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log(pdfPath);

if (PREVIEW > 0) {
  for (const f of readdirSync(BUILD)) if (/^preview-\d+\.png$/.test(f)) unlinkSync(join(BUILD, f)); // stale pages from earlier runs
  try {
    execFileSync('pdftoppm', ['-png', '-r', '60', '-f', '1', '-l', String(PREVIEW), pdfPath, join(BUILD, 'preview')]);
    console.log(`previews: ${BUILD}/preview-*.png`);
  } catch { /* pdftoppm not installed: no previews */ }
}
