// Card 17: the Style Map. Pure helpers (no Firebase, no DOM), shared by the app and the tests.
// The data is data/beer-styles.json (from Grok, merged by Derek in PR 24). Beerscore never writes it,
// and nothing here invents a number: a range the file doesn't have shows as "not sourced".
import { FLAVORS } from './flavors.js';

export const STYLES_FILE = 'data/beer-styles.json';
export const NOT_SOURCED = 'not sourced';

// Beer color by SRM, 1 to 40 (the usual SRM-to-screen table): straw, gold, amber, copper, brown, black.
export const SRM_HEX = ['#FFE699', '#FFE699', '#FFD878', '#FFCA5A', '#FFBF42', '#FBB123', '#F8A600', '#F39C00', '#EA8F00', '#E58500', '#DE7C00',
  '#D77200', '#CF6900', '#CB6200', '#C35900', '#BB5100', '#B54C00', '#B04500', '#A63E00', '#A13700', '#9B3200', '#952D00', '#8E2900',
  '#882300', '#821E00', '#7B1A00', '#771900', '#701400', '#6A0E00', '#660D00', '#5E0B00', '#5A0A02', '#600903', '#520907', '#4C0505',
  '#470606', '#440607', '#3F0708', '#3B0607', '#3A070B', '#36080A'];
export const PAPER = '#FFF8EC'; // the fill for a style whose color isn't sourced (drawn with a dashed edge)

/** The fill for an SRM value, or null when the color isn't sourced. */
export function srmHex(srm) {
  if (typeof srm !== 'number' || Number.isNaN(srm)) return null;
  return SRM_HEX[Math.max(1, Math.min(40, Math.round(srm)))];
}
/** Dark beers get light text. */
export const isDark = (srm) => typeof srm === 'number' && srm >= 14;

/** Card 17 AC1: everything wrong with the file, as readable lines. An empty list means it's good. */
export function stylesErrors(data) {
  const errors = [];
  if (!data || !Array.isArray(data.families) || !Array.isArray(data.styles)) return ['The file needs a families list and a styles list.'];
  const ids = new Set();
  for (const f of data.families) {
    if (!f?.id) { errors.push('A family has no id.'); continue; }
    if (ids.has(f.id)) errors.push(`Id "${f.id}" is used twice.`);
    ids.add(f.id);
  }
  for (const s of data.styles) {
    if (!s?.id) { errors.push('A style has no id.'); continue; }
    if (ids.has(s.id)) errors.push(`Id "${s.id}" is used twice.`);
    ids.add(s.id);
  }
  const familyIds = new Set(data.families.map((f) => f.id));
  for (const s of data.styles) {
    if (!s?.id) continue;
    if (!s.name) errors.push(`Style "${s.id}" has no name.`);
    if (s.zoom !== 2 && s.zoom !== 3) errors.push(`Style "${s.id}" has zoom ${s.zoom} (must be 2 or 3).`);
    if (!ids.has(s.parent)) errors.push(`Style "${s.id}" points to a missing parent "${s.parent}".`);
    if (s.zoom === 2 && !familyIds.has(s.parent)) errors.push(`Main style "${s.id}" should hang off a family.`);
    if (!familyIds.has(s.family)) errors.push(`Style "${s.id}" has an unknown family "${s.family}".`);
    for (const t of s.flavor_tags || []) if (!FLAVORS.includes(t)) errors.push(`Style "${s.id}" has flavor "${t}", which isn't in the word list.`);
    for (const which of ['primary', 'alt']) {
      const st = s.stats?.[which];
      if (!st) continue;
      for (const k of ['abv', 'ibu', 'srm']) {
        const r = st[k];
        if (r == null) continue;
        if (!Array.isArray(r) || r.length !== 2 || typeof r[0] !== 'number' || typeof r[1] !== 'number' || r[0] > r[1]) errors.push(`Style "${s.id}" has a bad ${k.toUpperCase()} range.`);
      }
    }
  }
  for (const r of data.relationships || []) {
    if (!ids.has(r.from) && r.from !== 'barrel-aged') errors.push(`Link "${r.id}" starts at a missing style "${r.from}".`);
    if (!ids.has(r.to)) errors.push(`Link "${r.id}" ends at a missing style "${r.to}".`);
  }
  for (const h of data.hops || []) for (const t of h.flavor_tags || []) if (!FLAVORS.includes(t)) errors.push(`Hop "${h.id}" has flavor "${t}", which isn't in the word list.`);
  return errors;
}

/** Card 17 AC0: #styles shows the map, #styles/<id> shows it with that style's card open. */
export function stylesRoute(hash) {
  const h = hash || '';
  if (h === '#styles') return { id: null };
  const m = h.match(/^#styles\/(.+)$/);
  if (!m) return null;
  let id;
  try { id = decodeURIComponent(m[1]); } catch { id = ''; }
  return { id };
}

// The wheel's order: lagers, then ales, then wild/sour, each running roughly light to dark.
export const WHEEL_ORDER = [
  ['lager', ['pale-lager', 'pilsner', 'amber-lager', 'dark-lager']],
  ['ale', ['blonde-ale', 'kolsch', 'wheat-beer', 'american-pale-ale', 'american-ipa', 'amber-ale', 'brown-ale', 'porter', 'stout', 'barleywine-strong-ale']],
  ['wild-sour', ['sour-wild-ale']],
];

const byId = (data) => new Map([...(data?.families || []), ...(data?.styles || [])].map((x) => [x.id, x]));
/** The main (zoom 2) style a sub-style hangs under: Triple IPA -> Double IPA -> American IPA. */
function mainOf(map, id) {
  let s = map.get(id);
  for (let i = 0; s && s.zoom === 3 && i < 5; i++) s = map.get(s.parent);
  return s?.zoom === 2 ? s.id : null;
}

/**
 * Card 17 AC2: the wheel's slices, in angles (radians, 0 = 3 o'clock, clockwise; it starts at 12).
 * Ring 1 = families, ring 2 = main styles, ring 3 = sub-styles. A main style's width is its number of
 * sub-styles (at least 1), so the outer ring has room. Any main style missing from WHEEL_ORDER is added
 * to its family's end, so new data still shows.
 */
export function wheelSlices(data) {
  const map = byId(data);
  const kids = new Map();
  for (const s of data?.styles || []) {
    if (s.zoom !== 3) continue;
    const m = mainOf(map, s.id);
    if (m) { if (!kids.has(m)) kids.set(m, []); kids.get(m).push(s.id); }
  }
  const order = WHEEL_ORDER.map(([fid, ids]) => {
    const known = ids.filter((id) => map.get(id)?.zoom === 2);
    const extra = (data?.styles || []).filter((s) => s.zoom === 2 && s.family === fid && !known.includes(s.id)).map((s) => s.id);
    return [fid, [...known, ...extra]];
  });
  const weight = (id) => Math.max(1, (kids.get(id) || []).length);
  const total = order.reduce((n, [, ids]) => n + ids.reduce((m, id) => m + weight(id), 0), 0) || 1;
  const slices = [];
  const color = (s) => {
    const r = rangeFor(data, s, 'srm', map);
    if (r?.varies) return { srm: null, fill: PAPER, varies: true, notSourced: false, dark: false };
    const srm = r ? r.mid : null;
    return { srm, fill: srmHex(srm) || PAPER, varies: false, notSourced: srmHex(srm) == null, dark: isDark(srm) };
  };
  let a = -Math.PI / 2;
  for (const [fid, ids] of order) {
    const fa0 = a;
    for (const id of ids) {
      const span = (2 * Math.PI * weight(id)) / total;
      const s = map.get(id);
      slices.push({ ring: 2, id, name: shortName(s), a0: a, a1: a + span, ...color(s) });
      const ks = kids.get(id) || [];
      ks.forEach((k, i) => {
        const ss = map.get(k);
        slices.push({ ring: 3, id: k, name: shortName(ss), a0: a + (span * i) / ks.length, a1: a + (span * (i + 1)) / ks.length, ...color(ss) });
      });
      a += span;
    }
    const f = map.get(fid);
    slices.push({ ring: 1, id: fid, name: f?.name || fid, a0: fa0, a1: a, fill: PAPER, varies: false, notSourced: false, dark: false, srm: null });
  }
  return slices;
}

// Card 18: where a style has no color range of its own, borrow one only when the guides say what it is.
// - Single-hop IPA: BJCP files classic IPAs with special hops under American IPA, so it's American IPA's color.
// - Triple IPA: an informal name for an even stronger Double IPA (neither guide lists it), so Double IPA's color.
// - Barrel-aged Imperial Stout: its base beer is Imperial Stout (the file already notes this).
export const COLOR_FROM = {
  'single-hop-ipa': { base: 'american-ipa', note: 'Color: same as American IPA' },
  'triple-ipa': { base: 'double-ipa', note: 'Color: like Double IPA (no official range)' },
  'barrel-aged-stout': { base: 'imperial-stout', note: 'Color: from its base, Imperial Stout' },
};
// These really have no single color: the guides say it varies with the beer underneath
// (BA 2026: American-Style Sour Ale "pale to black"; Brett beers "any color"; wood- and barrel-aged "varies").
export const COLOR_VARIES = { 'sour-wild-ale': true, 'american-wild-ale': true, 'fresh-hop-ale': true };
export const VARIES = 'varies';

const SCALE_POS = { abv: 'strength_abv', ibu: 'bitterness_ibu', srm: 'color_srm' };
/**
 * Card 18: one number for a style, and where it came from. Order: the style's primary source (BJCP,
 * or BA where BJCP has none); then the other guide's range (Session IPA's color and IBU are BA's);
 * then, for color only, a base style from COLOR_FROM; then "varies" or null (not sourced).
 * Returns { lo, hi, mid, from: 'primary'|'alt'|'base', note } or { varies: true, note } or null.
 */
export function rangeFor(data, s, key, map = byId(data)) {
  if (!s) return null;
  const st = s.stats || {};
  const p = st.primary?.[key];
  if (Array.isArray(p)) {
    const pos = s.positions?.[SCALE_POS[key]];
    return { lo: p[0], hi: p[1], mid: typeof pos === 'number' ? pos : (p[0] + p[1]) / 2, from: 'primary', source: st.primary.source_id };
  }
  const alt = st.alt?.[key];
  if (Array.isArray(alt)) return { lo: alt[0], hi: alt[1], mid: (alt[0] + alt[1]) / 2, from: 'alt', source: st.alt.source_id };
  if (key === 'srm' && COLOR_FROM[s.id]) {
    const b = rangeFor(data, map.get(COLOR_FROM[s.id].base), 'srm', map);
    if (b && !b.varies) return { ...b, from: 'base', note: COLOR_FROM[s.id].note };
  }
  if (key === 'srm' && COLOR_VARIES[s.id]) return { varies: true, note: 'Color varies with the beer underneath' };
  return null;
}

/** A style's color as an SRM number (the middle of its range), or null when it varies or isn't sourced. */
export function styleSrm(s, data) {
  const r = rangeFor(data, s, 'srm');
  return r && !r.varies ? r.mid : null;
}

/** Wheel labels are short: the long names stay on the card. */
export function shortName(s) {
  if (!s) return '';
  const SHORT = {
    'single-hop-ipa': 'Single-hop IPA', 'barleywine-strong-ale': 'Barleywine', 'pale-lager': 'Pale Lager', 'hazy-ipa': 'Hazy IPA',
    'double-ipa': 'Double IPA', 'maerzen-festbier': 'Märzen', 'mexican-style-pale-lager': 'Mexican Lager',
    'mexican-style-amber-lager': 'Mexican Amber', 'barrel-aged-stout': 'Barrel-aged Stout', 'hefeweizen': 'Hefeweizen',
    'sweet-stout': 'Milk Stout', 'czech-pilsner': 'Czech Pils', 'sour-wild-ale': 'Sour & Wild', 'saison': 'Saison', 'amber-ale': 'Amber / Red', 'american-pale-ale': 'Pale Ale',
  };
  return SHORT[s.id] || s.name;
}

// The scales the dots sit on. Values past an end sit at that end.
const SCALES = {
  abv: { label: 'ABV', min: 3, max: 12, unit: '%', ends: ['mild', 'strong'], pos: 'strength_abv' },
  ibu: { label: 'IBU', min: 0, max: 100, unit: '', ends: ['soft', 'bitter'], pos: 'bitterness_ibu' },
  srm: { label: 'COLOR', min: 0, max: 40, unit: '', ends: ['pale', 'black'], pos: 'color_srm' },
};
const num = (n) => String(Math.round(n * 100) / 100);

/**
 * Card 17 AC3: one style's card. Bars use the style's primary source; card 18 fills gaps from the
 * other guide or a base style (see rangeFor). The dot sits at the middle of the range; the text is "7.25% (5.5–9)".
 * A missing range is { notSourced: true } and shows "not sourced".
 */
export function styleCard(data, id) {
  const map = byId(data);
  const s = map.get(id);
  if (!s) return null;
  const family = map.get(s.family);
  if (s.zoom !== 2 && s.zoom !== 3) {
    // A family (tapped in the middle ring): just its plain-language explainer.
    return { id, name: s.name, line: 'BEER FAMILY', definition: s.plain || '', distinct: [], bars: [], notes: [], tags: [], hops: [], source: '' };
  }
  const parts = [family?.name, s.style_family ? `${s.style_family} family` : null];
  if (s.zoom === 3) parts.push(`branch of ${map.get(s.parent)?.name || s.parent}`);
  const used = new Set();
  const notes = [];
  const bars = Object.entries(SCALES).map(([k, sc]) => {
    const r = rangeFor(data, s, k, map);
    if (r?.varies) { notes.push(r.note); return { key: k, label: sc.label, varies: true, ends: sc.ends, text: VARIES }; }
    if (!r) return { key: k, label: sc.label, notSourced: true };
    used.add(r.source);
    if (r.note) notes.push(r.note);
    const pct = Math.max(0, Math.min(100, ((r.mid - sc.min) / (sc.max - sc.min)) * 100));
    return { key: k, label: sc.label, mid: r.mid, lo: r.lo, hi: r.hi, pct, ends: sc.ends, from: r.from, text: `${num(r.mid)}${sc.unit}`, range: `(${num(r.lo)}–${num(r.hi)})` };
  });
  const names = [...used].filter(Boolean).sort().reverse().map((id) => (id.startsWith('bjcp') ? 'BJCP 2021' : 'BA 2026'));
  const hops = s.id === 'single-hop-ipa' ? (data.hops || []).map((h) => ({ id: h.id, name: h.name, aroma: h.aroma, tags: h.flavor_tags || [], origin: h.origin })) : [];
  return {
    id, name: s.name, line: parts.filter(Boolean).join(' · ').toUpperCase(), definition: s.definition || '', distinct: s.distinct || [],
    note: s.origin_note || '', bars, notes, tags: s.flavor_tags || [], hops,
    source: names.length ? `Ranges: ${[...new Set(names)].join(' + ')}` : '',
  };
}

/** Footer line: the sources the ranges come from. */
export const STYLE_SOURCES = 'Ranges from BJCP 2021 and Brewers Association 2026';
