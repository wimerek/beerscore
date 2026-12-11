// Card 16: the Hunt List. Every "refuses" case hits the real security rules.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  HUNT_FILE, LISTS, beerFromHunt, beerPage, beersIn, breweryFromHunt, byBeer, byBrewery, huntErrors, huntRoute,
  initials, loadHuntPrefs, logoUrl, mapCaps, matchBeer, placeOf, saveHuntPrefs, triedIds,
} from '../hunt.js';
import { FLAVORS } from '../flavors.js';
import { backLabel, pageFor } from '../ui.js';
import { breweryKey } from '../geo.js';
import { fs, people, scores, setupEnv, DEREK_UID } from './helpers.js';

const app = readFileSync('app.js', 'utf8');
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('style.css', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const data = JSON.parse(readFileSync(HUNT_FILE, 'utf8'));
const clone = () => JSON.parse(JSON.stringify(data));

describe('Card 16 AC0: where it lives', () => {
  test('the bottom bar is Beers · Rate · Hunt List, and the Map tab is gone', () => {
    const bar = html.slice(html.indexOf('<nav class="tabbar"'), html.indexOf('</nav>', html.indexOf('<nav class="tabbar"')));
    expect(bar).toMatch(/id="tab-beers"[\s\S]*>Beers<\/a>[\s\S]*Rate[\s\S]*<a href="#hunt" class="tab" id="tab-hunt">[\s\S]*Hunt List<\/a>/);
    expect(html).not.toContain('id="tab-map"');
    expect(app).not.toContain('#tab-map');
  });

  test('Hunt List addresses start with #hunt and get their own page; Hunt List is highlighted there', () => {
    for (const h of ['#hunt', '#hunt/map', '#hunt/list', '#hunt/beer/breakside-ipa']) expect(pageFor(h)).toBe('hunt');
    expect(pageFor('#hunter')).not.toBe('hunt');
    expect(pageFor('#map')).toBe('map');
    expect(huntRoute('#hunt')).toEqual({ view: 'map' });
    expect(huntRoute('#hunt/list')).toEqual({ view: 'list' });
    expect(huntRoute('#hunt/beer/a%20b')).toEqual({ view: 'beer', id: 'a b' });
    expect(huntRoute('#beer/x')).toBeNull();
    expect(huntRoute('#hunt/beer/%E0')).toEqual({ view: 'beer', id: '' }); // garbled: "not on the list", no crash
    expect(huntRoute('#hunt/xyz')).toBeNull();
    expect(app).toContain("if (pageFor(location.hash) === 'hunt' && !huntRoute(location.hash)) { location.replace('#hunt'); return; }");
    expect(app).toContain("$('#tab-hunt').classList.toggle('on', onHunt)");
    expect(app).toContain("$('#hunt-page').hidden = !onHunt");
    expect(backLabel('#hunt/list')).toBe('← Hunt List');
  });

  test('a labeled map button, at least 44px, on the Beers list bar opens #map', () => {
    const bar = html.slice(html.indexOf('class="list-buttons"'), html.indexOf('id="sort-btn"'));
    expect(bar).toMatch(/<a href="#map" class="text-btn map-link" id="map-link" aria-label="Map of the beers we've rated">/);
    expect(css).toMatch(/a\.map-link \{[^}]*min-width: 44px; min-height: 44px;/);
  });

  test('the rated-beers map has a back link to the list, since it is no longer a tab', () => {
    const map = html.slice(html.indexOf('id="map-page"'), html.indexOf('</section>', html.indexOf('id="map-page"')));
    expect(map).toContain('<a href="#" class="back" id="map-back">← All beers</a>');
    expect(app).toContain("$('#map-back').addEventListener('click'");
  });
});

describe('Card 16 AC1: the list file', () => {
  test('the real file passes every check', () => {
    expect(huntErrors(data)).toEqual([]);
    expect(data.breweries.length).toBeGreaterThan(0);
    expect(beersIn(data, 'flagship').length).toBeGreaterThan(0);
    expect(beersIn(data, 'specialty').length).toBeGreaterThan(0);
  });

  test('its flavor words are exactly the card 15 vocabulary', () => {
    expect([...data.flavor_vocab].sort()).toEqual([...FLAVORS].sort());
  });

  test.each([
    ['a repeated brewery id', (d) => d.breweries.push({ ...d.breweries[0] }), /used twice/],
    ['a repeated beer id', (d) => d.beers.push({ ...d.beers[0] }), /used twice/],
    ['a beer with a missing brewery', (d) => { d.beers[0].brewery_id = 'nope'; }, /missing brewery/],
    ['a similar beer that is not on the list', (d) => { d.beers[0].similar = ['nope']; }, /missing similar/],
    ['a step-up beer that is not on the list', (d) => { d.beers[0].step_up = 'nope'; }, /missing step-up/],
    ['a flavor outside the vocabulary', (d) => { d.beers[0].flavor_tags = ['grassy']; }, /isn't in the word list/],
    ['a state outside WA, OR, ID', (d) => { d.breweries[0].state = 'CA'; }, /must be WA, OR or ID/],
    ['a list other than flagship or specialty', (d) => { d.beers[0].list = 'toString'; }, /must be flagship or specialty/],
    ['a beer with no rank', (d) => { delete d.beers[0].rank; }, /no rank/],
    ['a bad latitude', (d) => { d.breweries[0].lat = 123; }, /bad latitude/],
    ['an unreadable award', (d) => { d.beers[0].awards = [{ medal: 3 }]; }, /award/],
  ])('it catches %s', (_, spoil, message) => {
    const d = clone();
    spoil(d);
    expect(huntErrors(d).join('\n')).toMatch(message);
  });

  test('a beer whose brewery is missing is skipped by the app instead of breaking it', () => {
    const d = clone();
    d.beers[0].brewery_id = 'nope';
    expect(byBeer(d, d.beers[0].list, '').map((r) => r.beer.id)).not.toContain(d.beers[0].id);
    expect(() => byBrewery(d, d.beers[0].list, '')).not.toThrow();
  });

  test('a file without the two sections is caught instead of breaking the app', () => {
    expect(huntErrors(null)).toHaveLength(1);
    expect(huntErrors({ breweries: [] })).toHaveLength(1);
  });

  test('the app reads the file fresh and works offline from the cache', () => {
    expect(app).toContain("fetch(HUNT_FILE, { cache: 'no-cache' })");
    expect(sw).toContain("'./data/hunt-list.json'");
    expect(sw).toContain("'./hunt.js'");
    expect(sw).toContain("'./vendor/leaflet.markercluster-global.js'");
  });
});

describe('Card 16 AC2: the map', () => {
  test('one cap per brewery that has beers on the list, filled once any of its beers is tried', () => {
    const flagship = beersIn(data, 'flagship');
    const first = flagship[0];
    const caps = mapCaps(data, 'flagship', new Set([first.id]));
    const ids = caps.map((c) => c.brewery.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids)).toEqual(new Set(flagship.filter((x) => typeof data.breweries.find((b) => b.id === x.brewery_id).lat === 'number').map((x) => x.brewery_id)));
    expect(caps.filter((c) => c.tried).map((c) => c.brewery.id)).toEqual([first.brewery_id]);
  });

  test('a cap shows the brewery logo, or its initials when there is no logo or it will not load', () => {
    expect(logoUrl({ logo: 'https://x.test/a.png' })).toBe('https://x.test/a.png');
    expect(logoUrl({ logo: 'http://x.test/a.png' })).toBeNull();
    expect(logoUrl({ logo: 'javascript:alert(1)' })).toBeNull();
    expect(logoUrl({})).toBeNull();
    expect(initials('Block 15 Brewing Company')).toBe('B1');
    expect(initials('pFriem Family Brewers')).toBe('PF');
    expect(initials('Breakside Brewery')).toBe('BR');
    expect(initials('')).toBe('?');
    expect(app).toContain('<span class="cap-initials">');
    expect(app).toMatch(/document\.addEventListener\('error'[\s\S]*?img\.dataset\.initials[\s\S]*?img\.replaceWith\(span\)/);
    expect(css).toMatch(/\.hcap\.tried polygon \{ fill: var\(--ink\); \}/);
  });

  test('nearby caps pile up with the number of breweries, and split apart on zoom (markercluster, vendored)', () => {
    expect(app).toContain("js.src = 'vendor/leaflet.markercluster-global.js'");
    expect(app).toContain('L.markerClusterGroup({');
    expect(app).toMatch(/aria-label="\$\{n\} breweries here\. Zoom in"/);
    expect(readFileSync('vendor/leaflet.markercluster-global.js', 'utf8')).toContain('markerClusterGroup');
  });

  test('a cap opens the brewery and its beers in rank order, with HAD IT on tried beers and links to each beer page', () => {
    const cap = mapCaps(data, 'flagship', new Set()).find((c) => c.beers.length > 1) || mapCaps(data, 'flagship', new Set())[0];
    const ranks = cap.beers.map((x) => x.rank);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    expect(app).toMatch(/function huntPopup[\s\S]*?huntBeerHref\(x\)[\s\S]*?tried\.has\(x\.id\) \? hadIt\(\)/);
    // Caps (and their popups) are rebuilt whenever any beer's tried state changes, not just a brewery's.
    expect(app).toContain('[...tried].sort()');
  });
});

describe('Card 16 AC3: the list', () => {
  test('a Map | List switch, a search box, and a By brewery | By beer switch', () => {
    expect(html).toMatch(/<a href="#hunt" id="hunt-to-map">Map<\/a><a href="#hunt\/list" id="hunt-to-list">List<\/a>/);
    expect(html).toContain('id="hunt-search"');
    expect(html).toMatch(/id="hunt-by-brewery" aria-pressed="true">By brewery<\/button><button type="button" id="hunt-by-beer" aria-pressed="false">By beer/);
  });

  test('by beer is in rank order; by brewery is one card per brewery, beers in rank order', () => {
    const rows = byBeer(data, 'flagship', '');
    const ranks = rows.map((r) => r.beer.rank);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    const groups = byBrewery(data, 'flagship', '');
    expect(new Set(groups.map((g) => g.brewery.id)).size).toBe(groups.length);
    for (const g of groups) {
      const r = g.beers.map((x) => x.rank);
      expect(r).toEqual([...r].sort((a, b) => a - b));
    }
    expect(groups.reduce((n, g) => n + g.beers.length, 0)).toBe(rows.length);
  });

  test('search matches beer, brewery, city and style', () => {
    const b = data.breweries[0];
    const x = data.beers.find((y) => y.brewery_id === b.id && y.list === 'flagship');
    expect(byBeer(data, 'flagship', x.name.toUpperCase()).map((r) => r.beer.id)).toContain(x.id);
    expect(byBeer(data, 'flagship', b.name).every((r) => r.brewery.id === b.id || r.beer.name.includes(b.name))).toBe(true);
    expect(byBeer(data, 'flagship', b.city).length).toBeGreaterThan(0);
    expect(byBeer(data, 'flagship', 'zzzz-nothing')).toEqual([]);
  });

  test('by beer cards show the rank, ABV and style; HAD IT shows in both orders', () => {
    expect(app).toContain('<span class="rank">${esc(x.rank)}</span>');
    expect(app).toMatch(/<span class="abv">\$\{esc\(x\.abv\)\}%<\/span>/);
    expect((app.match(/tried\.has\(x\.id\) \? hadIt\(\) : ''/g) || []).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Card 16 AC4: main list and specialty, and no counting', () => {
  test('a Main list ▾ switch on every Hunt List screen, main list first', () => {
    expect(LISTS).toEqual({ flagship: 'Main list', specialty: 'Specialty' });
    expect(html).toMatch(/<select id="hunt-which">\s*<option value="flagship">Main list<\/option>\s*<option value="specialty">Specialty<\/option>/);
    // The switch sits above the map and list views, so both screens have it.
    expect(html.indexOf('id="hunt-which"')).toBeLessThan(html.indexOf('id="hunt-map-view"'));
  });

  test('the choice is remembered, and junk falls back to the main list', () => {
    const box = new Map();
    const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
    expect(loadHuntPrefs(storage)).toEqual({ huntList: 'flagship', huntOrder: 'brewery' });
    saveHuntPrefs(storage, { huntList: 'specialty', huntOrder: 'beer' });
    expect(loadHuntPrefs(storage)).toEqual({ huntList: 'specialty', huntOrder: 'beer' });
    box.set('huntPrefs', '{"huntList":"constructor","huntOrder":"x"}');
    expect(loadHuntPrefs(storage)).toEqual({ huntList: 'flagship', huntOrder: 'brewery' });
    box.set('huntPrefs', 'not json');
    expect(loadHuntPrefs(storage)).toEqual({ huntList: 'flagship', huntOrder: 'brewery' });
  });

  test('no progress bar and no tried count anywhere', () => {
    const hunt = html.slice(html.indexOf('id="hunt-page"'), html.indexOf('</section>', html.indexOf('id="hunt-page"')));
    expect(hunt).not.toMatch(/progress|tried/i);
    expect(app).not.toMatch(/tried\.size/);
    expect(app).not.toMatch(/[Tt]ried together/);
  });
});

describe('Card 16 AC5: the beer page', () => {
  const full = data.beers.find((x) => x.description && x.awards?.length && x.similar?.length === 3 && x.step_up);

  test('it shows the list and rank, flavors, description, facts, awards, similar, step-up and links', () => {
    const page = beerPage(data, full.id);
    expect(page.listLabel).toBe(LISTS[full.list]);
    expect(page.brewery.id).toBe(full.brewery_id);
    expect(page.flavors).toEqual(full.flavor_tags);
    expect(page.description).toBe(full.description);
    expect(page.facts.map(([k]) => k)).toEqual(expect.arrayContaining(['Style', 'ABV', 'Untappd']));
    expect(page.awards.length).toBe(full.awards.length);
    expect(page.similar).toHaveLength(3);
    expect(page.stepUp.id).toBe(full.step_up);
    expect(page.links.map(([t]) => t)).toEqual(expect.arrayContaining(['Untappd']));
    expect(app).toContain('class="show-on-map">Show on map</a>');
    // Show on map switches to the beer's own list so its cap is there.
    expect(app).toMatch(/state\.huntFocus = brewery\?\.id \|\| null;\s*if \(state\.huntList !== x\.list\)/);
    expect(placeOf(page.brewery)).toMatch(/, (WA|OR|ID)$/);
  });

  test('blank fields are left out entirely: no dash, no empty label, no empty section', () => {
    const d = clone();
    const x = d.beers[0];
    Object.assign(x, { description: '', ibu: null, untappd_score: null, ba_score: null, awards: [], similar: [], step_up: null, flavor_tags: [], source_url: '' });
    d.breweries.find((b) => b.id === x.brewery_id).website = '';
    d.breweries.find((b) => b.id === x.brewery_id).untappd_url = '';
    const page = beerPage(d, x.id);
    expect(page.description).toBeNull();
    expect(page.facts.map(([k]) => k)).toEqual(['Style', 'ABV']);
    expect(page.facts.every(([, v]) => v && v !== '—' && v !== '-')).toBe(true);
    expect(page.awards).toEqual([]);
    expect(page.similar).toEqual([]);
    expect(page.stepUp).toBeNull();
    expect(page.links).toEqual([]);
    expect(page.release).toBeNull();
    // Each section is only drawn when it has something in it.
    for (const guard of ['page.description ?', 'page.facts.length ?', 'page.awards.length ?', 'page.release ?', 'page.similar.length ?', 'page.stepUp ?']) {
      expect(app).toContain(guard);
    }
  });

  test('a source link that is not Untappd is not labelled Untappd', () => {
    const d = clone();
    d.beers[0].source_url = 'https://example.com/beer';
    const links = beerPage(d, d.beers[0].id).links.map(([t]) => t);
    expect(links).toContain('Source');
    expect(beerPage(data, data.beers[0].id).links.filter(([t]) => t === 'Untappd')).toHaveLength(1);
  });

  test('specialty beers show their release info', () => {
    const s = data.beers.find((x) => x.list === 'specialty' && (x.release_type || x.release_month));
    expect(beerPage(data, s.id).release.main).toBeTruthy();
    expect(beerPage(data, 'nope')).toBeNull();
  });
});

describe('Card 16 AC6: checking it off', () => {
  let env, p;
  beforeAll(async () => { env = await setupEnv(); });
  beforeEach(async () => { await env.clearFirestore(); p = people(env); });
  afterAll(async () => { await env?.cleanup(); });

  const x = data.beers.find((b) => b.ibu != null && b.flavor_tags?.length);
  const brewery = data.breweries.find((b) => b.id === x.brewery_id);

  test('Rate it in Beerscore makes a beer filled in with name, brewery, style, ABV, IBU, flavors and huntId', async () => {
    const id = await p.guest.addBeer(beerFromHunt(x, brewery), 'Sam');
    const saved = (await p.guest.listBeers()).find((b) => b.id === id);
    expect(saved).toMatchObject({ name: x.name, brewery: brewery.name, style: x.style, ibu: x.ibu, huntId: x.id });
    expect([...saved.flavors].sort()).toEqual(x.flavor_tags.filter((t) => FLAVORS.includes(t)).sort());
    expect(Number(saved.abv)).toBe(Number(x.abv));
    expect(app).toMatch(/function rateFromHunt[\s\S]*?matchBeer\(state\.beers, x, brewery, hunt\?\.data\)[\s\S]*?store\.addBeer\(beerFromHunt\(x, brewery\)/);
  });

  test('every beer on the list can be added as-is', () => {
    for (const b of data.beers) {
      const out = beerFromHunt(b, data.breweries.find((r) => r.id === b.brewery_id));
      expect(out.huntId.length).toBeLessThanOrEqual(80);
      expect(out.style === undefined || out.style.length <= 80).toBe(true);
    }
  });

  test('an existing beer with the same huntId, or the same name and brewery, is opened instead of duplicated', () => {
    const beers = [{ id: 'a', huntId: x.id, name: 'Other', brewery: 'Other' }];
    expect(matchBeer(beers, x, brewery).id).toBe('a');
    const typed = [{ id: 'b', name: ` ${x.name.toUpperCase()} `, brewery: brewery.name.toLowerCase() }];
    expect(matchBeer(typed, x, brewery).id).toBe('b');
    expect(matchBeer([{ id: 'c', name: x.name, brewery: 'Someone Else' }], x, brewery)).toBeNull();
  });

  test('the brewery location is saved from the list when Beerscore has none', async () => {
    const loc = breweryFromHunt(brewery);
    expect(loc).toMatchObject({ name: brewery.name, lat: brewery.lat, lng: brewery.lng, source: 'huntlist' });
    await assertSucceeds(p.guest.setBrewery(breweryKey(brewery.name), loc));
    expect(breweryFromHunt({ name: 'No place' })).toBeNull();
    expect(app).toMatch(/!state\.breweries\.has\(key\)\) \{\s*store\.setBrewery\(key, loc\)/);
  });

  test('a Derek or Drew rating checks it off; a guest rating never does', async () => {
    const id = await p.guest.addBeer(beerFromHunt(x, brewery), 'Sam');
    const tried = async () => triedIds(data, await p.guest.listBeers(), await p.guest.listRatings(id));
    await p.guest.addRating({ beerId: id, role: 'guest', raterName: 'Sam', scores: scores(7, 7, 7, 7) });
    expect((await tried()).has(x.id)).toBe(false);
    await p.derek.addRating({ beerId: id, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(7, 7, 7, 7) });
    expect((await tried()).has(x.id)).toBe(true);
    // Only that beer.
    expect((await tried()).size).toBe(1);
  });

  test('a beer typed in by hand with the same name and brewery counts too', () => {
    const beers = [{ id: 'z', name: x.name, brewery: brewery.name }];
    expect(triedIds(data, beers, [{ beerId: 'z', role: 'drew' }]).has(x.id)).toBe(true);
    expect(triedIds(data, beers, [{ beerId: 'z', role: 'guest' }]).has(x.id)).toBe(false);
  });

  test('the database refuses a huntId longer than 80 characters', async () => {
    const add = (huntId) => fs.addDoc(fs.collection(p.guestDb, 'beers'), { name: 'X', brewery: 'Y', huntId, addedBy: 'Sam', revealed: false, createdAt: fs.serverTimestamp() });
    await assertSucceeds(add('a'.repeat(80)));
    await assertFails(add('a'.repeat(81)));
    await assertFails(add(''));
    await assertFails(add(42));
  });

  test('only family can change a huntId', async () => {
    const id = await p.guest.addBeer({ name: 'X', brewery: 'Y' }, 'Sam');
    const set = (db, huntId) => fs.updateDoc(fs.doc(db, 'beers', id), { huntId, editedAt: fs.serverTimestamp() });
    await assertFails(set(p.guestDb, 'breakside-ipa'));
    await assertFails(set(p.strangerDb, 'breakside-ipa'));
    await assertSucceeds(set(p.drewDb, 'breakside-ipa'));
    await assertFails(set(p.derekDb, 'a'.repeat(81)));
  });

  test('the offline cache has the Hunt List (shipped as v15; later cards bump the version)', () => {
    expect(sw).toContain("'./hunt.js', './data/hunt-list.json'");
    expect(sw).toMatch(/const CACHE = 'beerscore-v(1[5-9]|[2-9]\d)'/);
  });
});
