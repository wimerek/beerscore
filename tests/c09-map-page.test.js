// Card 09: the map page with every brewery's pin. The pin grouping and framing are pure
// helpers tested directly; the page itself is checked at phone size in the browser (see the PR).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { allPinsView, breweryKey, MAP_ZOOM, mapView } from '../geo.js';
import { backLabel, mapPins, pageFor } from '../ui.js';

const css = readFileSync('style.css', 'utf8');
const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const rules = readFileSync('firestore.rules', 'utf8');

const beer = (id, name, brewery, revealed = true) => ({ id, name, brewery, revealed });
const rate = (beerId, role, total, t = 1) => ({ beerId, role, total, createdAt: t });
const block15 = { name: 'Block 15', lat: 44.56, lng: -123.26, place: 'Corvallis, Oregon', precision: 'brewery' };
const stoup = { name: 'Stoup Brewing', lat: 47.66, lng: -122.38, place: 'Seattle, Washington', precision: 'brewery' };

describe('Card 09 AC1: the map page (opened from the Beers list bar since card 16)', () => {
  test('the map button links to #map; Beers stays highlighted there and goes back to the list', () => {
    expect(html).toMatch(/<a href="#map" class="text-btn map-link" id="map-link" aria-label="[^"]+">/);
    expect(html).toMatch(/<a href="#" class="tab on" id="tab-beers">/);
    expect(pageFor('#map')).toBe('map');
    expect(pageFor('#beer/abc')).toBe('detail');
    expect(pageFor('')).toBe('list');
    expect(pageFor('#')).toBe('list');
    expect(pageFor('#beer/')).toBe('list');
    expect(app).toContain("const onMap = !beer && pageFor(location.hash) === 'map'");
    expect(app).toContain("$('#tab-beers').classList.toggle('on', !onHunt)");
    expect(app).toContain("$('#map-page').hidden = !onMap");
  });
});

describe('Card 09 AC2: every brewery once, framed', () => {
  const ratings = [];
  const byBeer = (b) => ratings.filter((r) => r.beerId === b.id);

  test('one pin per brewery, however it is capitalized, with its beers A to Z', () => {
    const beers = [beer('1', 'Deep Seek', 'Block 15'), beer('2', 'Alpha', 'block 15 '), beer('3', 'Citra IPA', 'Stoup Brewing')];
    const breweries = new Map([[breweryKey('Block 15'), block15], [breweryKey('Stoup Brewing'), stoup]]);
    const { pins, missing } = mapPins(beers, byBeer, breweries);
    expect(pins.map((p) => p.name)).toEqual(['Block 15', 'Stoup Brewing']);
    expect(pins[0].beers.map((b) => b.name)).toEqual(['Alpha', 'Deep Seek']);
    expect(pins[0]).toMatchObject({ lat: 44.56, lng: -123.26, place: 'Corvallis, Oregon' });
    expect(missing).toEqual([]);
  });

  test('several pins fit their box, never closer than state or region level', () => {
    const view = allPinsView([block15, stoup]);
    expect(view).toEqual({ bounds: [[44.56, -123.26], [47.66, -122.38]], maxZoom: MAP_ZOOM });
    expect(MAP_ZOOM).toBe(8);
  });

  test('a single pin is framed like the map card; no pins means no framing', () => {
    expect(allPinsView([block15])).toEqual(mapView(block15));
    const japan = { lat: 36, lng: 138, bbox: [20, 122, 46, 154] };
    expect(allPinsView([japan])).toEqual(mapView(japan));
    expect(allPinsView([])).toBeNull();
  });
});

describe('Card 09 AC3: tap a pin', () => {
  test('each beer shows Derek then Drew, with "?" before Reveal and "–" when not rated', () => {
    const beers = [beer('1', 'Deep Seek', 'Block 15'), beer('2', 'Hidden', 'Block 15', false), beer('3', 'Half', 'Block 15')];
    const ratings = [rate('1', 'derek', 61), rate('1', 'drew', 58), rate('2', 'derek', 70), rate('3', 'drew', 40)];
    const { pins } = mapPins(beers, (b) => ratings.filter((r) => r.beerId === b.id), new Map([[breweryKey('Block 15'), block15]]));
    const texts = Object.fromEntries(pins[0].beers.map((b) => [b.name, b.glasses.map((g) => `${g.name} ${g.text}`)]));
    expect(texts).toEqual({
      'Deep Seek': ['Derek 61', 'Drew 58'],
      Hidden: ['Derek ?', 'Drew ?'],
      Half: ['Derek –', 'Drew 40'],
    });
  });

  test('the popup links each beer to its detail view, and that view links back to the map', () => {
    expect(app).toContain('<a href="#beer/${encodeURIComponent(b.id)}">${esc(b.name)}</a>');
    expect(backLabel('#map')).toBe('← Map');
    expect(backLabel('')).toBe('← All beers');
    expect(backLabel('#beer/x')).toBe('← All beers');
    expect(app).toContain('state.backLabel = backLabel(from)');
    // The back link uses history.back() when it came from another page, so it returns to #map.
    expect(app).toContain("state.cameFromList = pageFor(from) !== 'detail'");
  });

  test('names from the database are escaped in the popup', () => {
    expect(app).toContain('${esc(pin.name)}');
    expect(app).toContain('${esc(pin.place)}');
  });
});

describe('Card 09 AC4: not on the map yet', () => {
  test('unlocated breweries are listed once each, with one of their beers to open', () => {
    const beers = [beer('1', 'Deep Seek', 'Block 15'), beer('2', 'Kirin', 'Kirin'), beer('3', 'Ichiban', 'kirin'), beer('4', 'Odd', '  ')];
    const { pins, missing } = mapPins(beers, () => [], new Map([[breweryKey('Block 15'), block15]]));
    expect(pins).toHaveLength(1);
    expect(missing).toEqual([{ key: breweryKey('Kirin'), name: 'Kirin', beerId: '3' }]); // Ichiban comes first A to Z
    expect(app).toContain("h.textContent = 'Not on the map yet:'");
    expect(css).toMatch(/\.map-page \.missing a \{[^}]*min-height: 44px/);
  });

  test('before locations load there are no pins and nothing listed as missing', () => {
    expect(mapPins([beer('1', 'Deep Seek', 'Block 15')], () => [], null).pins).toEqual([]);
    expect(app).toContain('if (missing.length && state.breweries)');
  });
});

describe('Card 09 AC5: the look', () => {
  test('ink-outlined orange dots with a 44px tap target, reachable by keyboard', () => {
    expect(css).toMatch(/\.pin span \{[^}]*background: var\(--drew\); border: 2\.5px solid var\(--ink\)/);
    expect(app).toContain("iconSize: [44, 44]");
    expect(app).toContain('keyboard: true');
    expect(css).toMatch(/\.leaflet-marker-icon\.pin:focus-visible/);
    expect(app).toContain("map.on('popupopen'");
  });

  test('the zoom buttons are 44px too', () => {
    expect(css).toMatch(/\.all-map\.leaflet-touch \.leaflet-bar a \{[^}]*width: 44px; height: 44px/);
  });
});

describe('Card 09: no database change', () => {
  test('the rules file has no map-page changes', () => {
    expect(rules).not.toMatch(/card 09/i);
  });
});
