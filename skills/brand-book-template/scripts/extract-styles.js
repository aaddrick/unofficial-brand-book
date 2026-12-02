// extract-styles.js
// Paste into the page (or run through a browser tool's JavaScript action).
// Returns a compact JSON summary of computed styles, ranked by how often each value is used.
// Output is kept small on purpose: browser tools often truncate long results.
// Run it on a desktop viewport (1280px or wider), then again at 390px for mobile differences.

(() => {
  const TOP = 20;
  const bump = (m, k) => { if (k) m[k] = (m[k] || 0) + 1; };
  const top = (m, n = TOP) =>
    Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([v, c]) => [v, c]);
  const hasOwnText = (el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());

  const text = {}, bg = {}, type = {}, radius = {}, border = {},
    shadow = {}, textShadow = {}, bgImage = {}, anims = {}, maxW = {};

  for (const el of document.querySelectorAll('body *')) {
    const c = getComputedStyle(el);
    if (c.display === 'none' || c.visibility === 'hidden') continue;
    if (hasOwnText(el)) {
      bump(text, c.color);
      bump(type, [
        c.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
        c.fontSize, c.fontWeight, c.lineHeight, c.letterSpacing,
        c.textTransform === 'none' ? '' : c.textTransform,
      ].join(' | '));
    }
    if (c.backgroundColor !== 'rgba(0, 0, 0, 0)') bump(bg, c.backgroundColor);
    if (c.backgroundImage !== 'none') bump(bgImage, c.backgroundImage.slice(0, 200));
    bump(radius, c.borderRadius);
    if (parseFloat(c.borderTopWidth) > 0) bump(border, `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`);
    if (c.boxShadow !== 'none') bump(shadow, c.boxShadow.slice(0, 160));
    if (c.textShadow !== 'none') bump(textShadow, c.textShadow.slice(0, 160));
    if (c.animationName !== 'none') bump(anims, c.animationName);
    if (c.maxWidth !== 'none') bump(maxW, c.maxWidth);
    for (const p of ['::before', '::after']) {
      const pc = getComputedStyle(el, p);
      if (pc.content !== 'none' && pc.backgroundImage !== 'none') bump(bgImage, `${p} ${pc.backgroundImage.slice(0, 200)}`);
    }
  }

  const vars = {};
  const fontFaces = new Set();
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; } // cross-origin sheet
    for (const r of rules) {
      if (r instanceof CSSFontFaceRule) fontFaces.add(`${r.style.fontFamily} ${r.style.fontWeight}`);
      if (r.selectorText && /(^|,)\s*(:root|html)\s*(,|$)/.test(r.selectorText)) {
        for (const p of r.style) if (p.startsWith('--')) vars[p] = r.style.getPropertyValue(p).trim();
      }
    }
  }

  const sample = (sel) => [...document.querySelectorAll(sel)].slice(0, 4).map((e) => {
    const c = getComputedStyle(e);
    return {
      text: e.textContent.trim().slice(0, 40),
      font: `${c.fontFamily.split(',')[0]} ${c.fontSize}/${c.fontWeight}`,
      color: c.color, bg: c.backgroundColor, padding: c.padding,
      border: c.border.slice(0, 60), radius: c.borderRadius,
      letterSpacing: c.letterSpacing, transform: c.textTransform,
    };
  });

  return JSON.stringify({
    url: location.href,
    viewport: `${innerWidth}x${innerHeight}`,
    dpr: devicePixelRatio,
    capturedAt: new Date().toISOString(),
    cssVariables: Object.fromEntries(Object.entries(vars).slice(0, 80)),
    fontFaces: [...fontFaces],
    textColors: top(text),
    backgrounds: top(bg),
    typeStyles: top(type, 30),
    radii: top(radius, 8),
    borders: top(border, 12),
    boxShadows: top(shadow, 8),
    textShadows: top(textShadow, 8),
    backgroundImages: top(bgImage, 10),
    animations: top(anims, 10),
    maxWidths: top(maxW, 8),
    samples: { h1: sample('h1'), h2: sample('h2'), buttons: sample('button, a[class*="btn"], a[class*="button"]') },
  });
})();
