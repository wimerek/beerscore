// Card 18: Style Map fixes (colors filled from the guides, a quiet source note, labels that fit).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { COLOR_FROM, COLOR_VARIES, STYLES_FILE, rangeFor, srmHex, styleCard, styleSrm, wheelSlices } from '../styles.js';

const app = readFileSync('app.js', 'utf8');
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('style.css', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const data = JSON.parse(readFileSync(STYLES_FILE, 'utf8'));
const style = (id) => data.styles.find((s) => s.id === id);
const slice = (id) => wheelSlices(data).find((s) => s.id === id);
const bar = (id, key) => styleCard(data, id).bars.find((b) => b.key === key);

describe('Card 18 AC1: colors from the guides', () => {
  test("Session IPA uses BA's range where BJCP has none", () => {
    expect(rangeFor(data, style('session-ipa'), 'srm')).toMatchObject({ lo: 3, hi: 12, mid: 7.5, from: 'alt', source: 'ba-2026' });
    expect(bar('session-ipa', 'srm')).toMatchObject({ text: '7.5', range: '(3–12)' });
    expect(bar('session-ipa', 'ibu')).toMatchObject({ text: '37.5', range: '(20–55)' });
    expect(bar('session-ipa', 'abv')).toMatchObject({ text: '4%', range: '(3–5)' }); // BJCP's own range still wins
    expect(styleCard(data, 'session-ipa').source).toBe('Ranges: BJCP 2021 + BA 2026');
    expect(slice('session-ipa').fill).toBe(srmHex(7.5));
  });

  test('a variant borrows its base style\'s color and says so', () => {
    expect(COLOR_FROM).toEqual({
      'single-hop-ipa': { base: 'american-ipa', note: 'Color: same as American IPA' },
      'triple-ipa': { base: 'double-ipa', note: 'Color: like Double IPA (no official range)' },
      'barrel-aged-stout': { base: 'imperial-stout', note: 'Color: from its base, Imperial Stout' },
    });
    for (const [id, { base, note }] of Object.entries(COLOR_FROM)) {
      expect(styleSrm(style(id), data)).toBe(styleSrm(style(base), data));
      expect(slice(id)).toMatchObject({ fill: slice(base).fill, notSourced: false });
      expect(styleCard(data, id).notes).toContain(note);
    }
    // only color is borrowed: ABV and IBU stay honest
    expect(bar('barrel-aged-stout', 'abv')).toMatchObject({ notSourced: true });
    expect(bar('triple-ipa', 'ibu')).toMatchObject({ notSourced: true });
  });

  test('styles whose color varies show a pale-to-black gradient and "varies"', () => {
    expect(Object.keys(COLOR_VARIES).sort()).toEqual(['american-wild-ale', 'fresh-hop-ale', 'sour-wild-ale']);
    for (const id of Object.keys(COLOR_VARIES)) {
      expect(slice(id)).toMatchObject({ varies: true, notSourced: false });
      expect(bar(id, 'srm')).toMatchObject({ varies: true, text: 'varies' });
    }
    expect(app).toContain("fill: s.varies ? 'url(#srm-varies)' : s.fill");
    expect(html).toContain('<span class="vary-key">color varies</span>');
  });

  test('every style now has a color or "varies"; "not sourced" stays for anything still missing', () => {
    expect(wheelSlices(data).filter((s) => s.notSourced)).toEqual([]);
    expect(html).toContain('<span class="ns-key" id="ns-key" hidden>color not sourced</span>');
    expect(app).toContain("$('#ns-key').hidden = !wheelSlices(data).some((s) => s.notSourced);");
    expect(rangeFor(data, { id: 'made-up', stats: null, positions: { color_srm: 12 } }, 'srm')).toBeNull();
  });
});

describe('Card 18 AC2: a quiet source note', () => {
  test('8px, faded, bottom right on the page and on the cards', () => {
    for (const cls of ['styles-sources', 'sc-source']) {
      const rule = css.match(new RegExp(`\\.${cls} \\{[^}]*\\}`))[0];
      expect(rule).toContain('font-size: 8px');
      expect(rule).toContain('opacity: 0.55');
      expect(rule).toContain('text-align: right');
    }
  });
});

describe('Card 18 AC3: labels fit their slices', () => {
  test('names are fitted on every zoom: same size on screen, shrink to 72%, then hide', () => {
    expect(app).toContain('fitWheelLabels(svg, view.w / full);');
    expect(app).toContain('const LABEL_MIN = 0.72;');
    expect(app).toContain("L.el.style.visibility = fits ? '' : 'hidden';");
    expect(app).toContain('const size = L.f0 * k; // the same size on screen at every zoom');
    expect(app).toContain('document.fonts?.ready.then(() => { for (const L of svg.wheelLabels) L.len0 = 0; svg.refit?.(); });');
    expect(css).not.toMatch(/\.wheel\.zoomed/);
  });

  test('App v17', () => {
    expect(sw).toContain("const CACHE = 'beerscore-v17'");
    expect(app).toContain("const APP_VERSION = 'v17'");
  });
});
