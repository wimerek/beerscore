// Card 17: the Style Map. Pure helpers plus checks on the page's markup (no database involved).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { NOT_SOURCED, PAPER, STYLES_FILE, SRM_HEX, srmHex, styleSrm, styleCard, stylesErrors, stylesRoute, wheelSlices } from '../styles.js';
import { pageFor } from '../ui.js';

const app = readFileSync('app.js', 'utf8');
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('style.css', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const data = JSON.parse(readFileSync(STYLES_FILE, 'utf8'));
const clone = () => JSON.parse(JSON.stringify(data));

describe('Card 17 AC0: where it lives', () => {
  test('a bare serif ? at 18px, labeled and 44px, sits after Filter on the Beers list bar and opens #styles', () => {
    const bar = html.slice(html.indexOf('class="list-buttons"'), html.indexOf('</div>', html.indexOf('class="list-buttons"')));
    expect(bar).toMatch(/id="filter-btn"[^>]*><\/button>\s*<a href="#styles" class="text-btn styles-link" id="styles-link" aria-label="Style Map: what each beer style means">\?<\/a>/);
    const rule = css.match(/a\.styles-link \{[^}]*\}/)[0];
    expect(rule).toContain('font-family: var(--head)');
    expect(rule).toContain('font-size: 18px');
    expect(rule).toContain('min-width: 44px; min-height: 44px');
    expect(rule).not.toMatch(/border|border-radius/);
  });

  test('#styles and #styles/<id> are the Style Map page; the Beers tab stays on', () => {
    expect(pageFor('#styles')).toBe('styles');
    expect(pageFor('#styles/black-ipa')).toBe('styles');
    expect(pageFor('#stylesheet')).not.toBe('styles');
    expect(stylesRoute('#styles')).toEqual({ id: null });
    expect(stylesRoute('#styles/black-ipa')).toEqual({ id: 'black-ipa' });
    expect(stylesRoute('#styles/%E0')).toEqual({ id: '' }); // garbled: "not on the map", no crash
    expect(stylesRoute('#beer/x')).toBeNull();
    expect(app).toContain("$('#styles-page').hidden = !onStyles;");
    expect(app).toContain("$('#tab-beers').classList.toggle('on', !onHunt);");
    expect(html).toMatch(/<section id="styles-page"[^>]*hidden[\s\S]*?<a href="#" class="back">← All beers<\/a>/);
  });

  test('a live update does not rebuild an open card; a failed load tries again', () => {
    expect(app).toContain('if (!sheet.hidden && styleCardShown === sig) return;');
    expect(app).toContain('state.styles = null; // the next visit');
    expect(styleSrm({ stats: null, positions: { color_srm: 35 } })).toBeNull();
  });

  test('closing a card goes Back to #styles, and leaving the page closes it', () => {
    expect(app).toContain("if (state.stylesFrom === '#styles') history.back(); else location.replace('#styles');");
    expect(app).toContain('if (!onStyles) closeStyleCard(true);');
  });

  test('the page and data work offline (App v16)', () => {
    expect(sw).toContain("'./styles.js', './data/beer-styles.json'");
    expect(sw).toContain("const CACHE = 'beerscore-v16'");
    expect(app).toContain("const APP_VERSION = 'v16'");
  });
});

describe('Card 17 AC1: the data file', () => {
  test("Grok's file passes every check", () => {
    expect(stylesErrors(data)).toEqual([]);
  });

  test('a bad file is caught', () => {
    const d = clone();
    d.styles[0].parent = 'nope';
    d.styles[1].flavor_tags = ['citrus', 'glitter'];
    d.styles[2].stats.primary.ibu = [60, 20];
    d.styles.push({ ...d.styles[3] });
    d.relationships[0].to = 'missing-style';
    const errs = stylesErrors(d).join('\n');
    expect(errs).toMatch(/missing parent "nope"/);
    expect(errs).toMatch(/flavor "glitter"/);
    expect(errs).toMatch(/bad IBU range/);
    expect(errs).toMatch(/used twice/);
    expect(errs).toMatch(/ends at a missing style "missing-style"/);
    expect(stylesErrors(null)).toHaveLength(1);
  });
});

describe('Card 17 AC2: the wheel', () => {
  const slices = wheelSlices(data);
  const ring = (n) => slices.filter((s) => s.ring === n);

  test('families in the middle, the 15 main styles around them, every sub-style outside', () => {
    expect(ring(1).map((s) => s.id).sort()).toEqual(['ale', 'lager', 'wild-sour']);
    expect(ring(2)).toHaveLength(data.styles.filter((s) => s.zoom === 2).length);
    expect(ring(2)).toHaveLength(15);
    expect(ring(3)).toHaveLength(data.styles.filter((s) => s.zoom === 3).length);
    const spans = (r) => ring(r).reduce((n, s) => n + (s.a1 - s.a0), 0);
    for (const r of [1, 2]) expect(spans(r)).toBeCloseTo(2 * Math.PI, 6);
    expect(spans(3)).toBeLessThanOrEqual(2 * Math.PI + 1e-9); // main styles with no sub-styles leave the outer ring empty there
  });

  test('each sub-style sits inside its main style (Triple IPA under American IPA by way of Double IPA)', () => {
    const at = (id) => slices.find((s) => s.id === id);
    for (const [kid, main] of [['black-ipa', 'american-ipa'], ['triple-ipa', 'american-ipa'], ['barrel-aged-stout', 'stout'], ['schwarzbier', 'dark-lager']]) {
      expect(at(kid).a0).toBeGreaterThanOrEqual(at(main).a0 - 1e-9);
      expect(at(kid).a1).toBeLessThanOrEqual(at(main).a1 + 1e-9);
    }
  });

  test('fill = beer color from the SRM midpoint; no color in the data = paper fill with a dashed edge', () => {
    const at = (id) => slices.find((s) => s.id === id);
    expect(at('black-ipa').fill).toBe(SRM_HEX[Math.round(data.styles.find((s) => s.id === 'black-ipa').positions.color_srm)]);
    expect(at('pilsner').fill).toBe(srmHex(4));
    expect(at('sour-wild-ale')).toMatchObject({ fill: PAPER, notSourced: true });
    expect(at('single-hop-ipa')).toMatchObject({ fill: PAPER, notSourced: true });
    // a number copied from the base beer, with no color range of its own, isn't a sourced color
    expect(at('barrel-aged-stout')).toMatchObject({ fill: PAPER, notSourced: true });
    expect(styleCard(data, 'barrel-aged-stout').bars.find((b) => b.key === 'srm')).toMatchObject({ notSourced: true });
    expect(srmHex(null)).toBeNull();
    expect(srmHex(99)).toBe(SRM_HEX[40]);
    expect(css).toMatch(/\.wheel \.slice\.not-sourced \{ stroke-dasharray/);
    expect(html).toContain('color not sourced');
  });

  test('sub-style names only show zoomed in; pinch, drag, scroll and double-tap zoom; no zoom buttons', () => {
    expect(css).toMatch(/\.wheel \.sub \{[^}]*opacity: 0/);
    expect(css).toMatch(/\.wheel\.zoomed \.sub \{ opacity: 1; \}/);
    expect(app).toContain("svg.classList.toggle('zoomed'");
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) expect(app).toContain(`svg.addEventListener('${ev}'`);
    // a single tap waits a moment; a second tap inside that wait zooms instead of opening the card
    expect(app).toContain('clearTimeout(pending.timer); pending = null;\n        zoomAt(ev.clientX, ev.clientY, 2);');
    expect(css).toMatch(/\.style-wheel \{[^}]*touch-action: none/);
    const page = html.slice(html.indexOf('<section id="styles-page"'), html.indexOf('</section>', html.indexOf('<section id="styles-page"')));
    expect(page).not.toMatch(/<button/);
  });
});

describe('Card 17 AC3: the card', () => {
  test('Black IPA: name, family line, definition, bullets, dot bars with numbers, flavor words', () => {
    const c = styleCard(data, 'black-ipa');
    expect(c.name).toBe('Black IPA');
    expect(c.line).toBe('ALE · IPA FAMILY · BRANCH OF AMERICAN IPA');
    expect(c.definition).toMatch(/dark malt/);
    expect(c.distinct).toHaveLength(3);
    expect(c.bars.map((b) => [b.label, b.text, b.range])).toEqual([['ABV', '7.25%', '(5.5–9)'], ['IBU', '70', '(50–90)'], ['COLOR', '32.5', '(25–40)']]);
    expect(c.bars[1].pct).toBeCloseTo(70);
    expect(c.tags).toEqual(['pine', 'resin', 'chocolate', 'coffee']);
    expect(c.source).toBe('Ranges: BJCP 2021');
  });

  test('a main style has no "branch of"; a missing range says not sourced', () => {
    expect(styleCard(data, 'american-ipa').line).toBe('ALE · IPA FAMILY');
    const session = styleCard(data, 'session-ipa');
    expect(session.bars.find((b) => b.key === 'abv').text).toBe('4%');
    expect(session.bars.find((b) => b.key === 'ibu')).toMatchObject({ notSourced: true });
    expect(session.bars.find((b) => b.key === 'srm')).toMatchObject({ notSourced: true });
    const sour = styleCard(data, 'sour-wild-ale');
    expect(sour.bars.every((b) => b.notSourced)).toBe(true);
    expect(app).toContain('${esc(NOT_SOURCED)}');
    expect(NOT_SOURCED).toBe('not sourced');
  });

  test('values past the end of a scale sit at the end; a family shows its explainer; an unknown id is null', () => {
    for (const s of data.styles) for (const b of styleCard(data, s.id).bars) if (!b.notSourced) { expect(b.pct).toBeGreaterThanOrEqual(0); expect(b.pct).toBeLessThanOrEqual(100); }
    const ale = styleCard(data, 'ale');
    expect(ale.definition).toBe(data.families.find((f) => f.id === 'ale').plain);
    expect(ale.bars).toEqual([]);
    expect(styleCard(data, 'nope')).toBeNull();
  });

  test('the dot sits on a thin scale with end words; the only source label is a tiny line at the bottom', () => {
    expect(css).toMatch(/\.sbar-track::before \{[^}]*height: 2px/);
    expect(css).toMatch(/\.sbar-track i \{[^}]*border-radius: 50%/);
    expect(app).toContain('<div class="sbar-ends">');
    expect(css).toMatch(/\.sc-source \{[^}]*font-size: 10px/);
  });
});

describe('Card 17 AC4: hops', () => {
  test('the Single-hop IPA card lists the six hops; other cards have none', () => {
    const c = styleCard(data, 'single-hop-ipa');
    expect(c.hops.map((h) => h.name)).toEqual(['Cascade', 'Centennial', 'Simcoe', 'Amarillo', 'Citra', 'Mosaic']);
    const mosaic = c.hops.find((h) => h.id === 'mosaic');
    expect(mosaic.aroma).toMatch(/berry/);
    expect(mosaic.tags).toEqual(['berry', 'citrus', 'tropical', 'stone-fruit']);
    expect(mosaic.origin).toMatch(/2012/);
    expect(styleCard(data, 'black-ipa').hops).toEqual([]);
  });

  test('tapping a hop shows its aroma, flavor words and origin', () => {
    expect(app).toContain('class="sc-hop" data-hop=');
    expect(app).toContain('<div class="sc-hop-card"><h3>${esc(hop.name)}</h3><p>${esc(hop.aroma)}</p>');
    expect(css).toMatch(/button\.sc-hop \{ min-height: 44px;/);
  });
});
