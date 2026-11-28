// Card 07: brewery map card. AC4 hits the real security rules in the emulator.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  MAP_ZOOM, NOMINATIM, OBDB, breweryKey, lookupBrewery, mapView, pickBreweryMatch, placeFromSearch, searchPlace,
} from '../geo.js';
import { fs, people, setupEnv } from './helpers.js';

// Trimmed real-shaped answers from the two services.
const OBDB_BLOCK15 = [
  { name: 'Block 15 Brewing Co', city: 'Corvallis', state_province: 'Oregon', country: 'United States',
    latitude: '44.5646', longitude: '-123.2620' },
  { name: 'Block Party Brewing', city: 'Somewhere', state_province: 'Ohio', country: 'United States',
    latitude: '40.0', longitude: '-83.0' },
];
const OBDB_NO_COORDS = [{ name: 'Stoup Brewing', city: 'Seattle', state_province: 'Washington', country: 'United States', latitude: null, longitude: null }];
const NOM_JAPAN = { lat: '36.5748441', lon: '139.2394179', addresstype: 'country', display_name: 'Japan',
  boundingbox: ['20.2145811', '45.7112046', '122.7141754', '154.205541'] };
const NOM_BELLINGHAM = { lat: '48.7544012', lon: '-122.4788361', addresstype: 'city',
  display_name: 'Bellingham, Whatcom County, Washington, United States',
  boundingbox: ['48.6860', '48.8126', '-122.5525', '-122.3880'] };

const fakeFetch = (routes) => async (url) => {
  const hit = routes.find(([prefix]) => url.startsWith(prefix));
  if (!hit) return { ok: false, json: async () => null };
  return { ok: true, json: async () => hit[1] };
};

describe('Card 07 AC1: find the brewery automatically', () => {
  test('one location per brewery, whatever the capitals or spacing', () => {
    expect(breweryKey('block 15')).toBe('block-15');
    expect(breweryKey('  Block 15 ')).toBe('block-15');
    expect(breweryKey('Stoup')).toBe(breweryKey('STOUP'));
    expect(breweryKey('Bell & Sons')).toBe('bell-and-sons');
    expect(breweryKey('常陸野ネスト')).toBe('常陸野ネスト'); // non-Latin names still get a key
    expect(breweryKey('a/b')).not.toContain('/');
  });

  test('picks the matching brewery, not a lookalike', () => {
    expect(pickBreweryMatch(OBDB_BLOCK15, 'block 15')).toEqual({
      lat: 44.5646, lng: -123.262, place: 'Corvallis, Oregon, United States', precision: 'point' });
    expect(pickBreweryMatch(OBDB_BLOCK15, 'Block')).toBeNull();
    expect(pickBreweryMatch([], 'Stoup')).toBeNull();
  });

  test('known city but no coordinates: look up the city instead', () => {
    expect(pickBreweryMatch(OBDB_NO_COORDS, 'Stoup')).toEqual({ query: 'Seattle, Washington, United States' });
  });

  test('lookupBrewery uses Open Brewery DB, then the city search', async () => {
    const f = fakeFetch([[OBDB, OBDB_BLOCK15]]);
    expect(await lookupBrewery('Block 15', f)).toMatchObject({ lat: 44.5646, precision: 'point', source: 'openbrewerydb' });
    const g = fakeFetch([[OBDB, OBDB_NO_COORDS], [NOMINATIM, [NOM_BELLINGHAM]]]);
    expect(await lookupBrewery('Stoup', g)).toMatchObject({ precision: 'city', source: 'openbrewerydb' });
    expect(await lookupBrewery('Hitachino', fakeFetch([[OBDB, []]]))).toBeNull();
  });

  test('the detail view runs the lookup and saves it', () => {
    const app = readFileSync('app.js', 'utf8');
    expect(app).toContain('ensureBrewery(beer)');
    expect(app).toMatch(/store\.setBrewery\(key/);
  });
});

describe('Card 07 AC2: type it when it isn\'t found', () => {
  test('"Japan" becomes a country location with its outline', async () => {
    const loc = await searchPlace('Japan', fakeFetch([[NOMINATIM, [NOM_JAPAN]]]));
    expect(loc).toMatchObject({ precision: 'country', source: 'search', place: 'Japan' });
    expect(loc.bbox).toEqual([20.2145811, 122.7141754, 45.7112046, 154.205541]);
  });

  test('a city becomes a city location, no outline', () => {
    const loc = placeFromSearch(NOM_BELLINGHAM);
    expect(loc).toMatchObject({ precision: 'city', place: 'Bellingham, Whatcom County, Washington' });
    expect(loc.bbox).toBeUndefined();
  });

  test('a brewery found by its city zooms like a city, even if the search returned an outline', async () => {
    const g = fakeFetch([[OBDB, OBDB_NO_COORDS], [NOMINATIM, [{ ...NOM_BELLINGHAM, addresstype: 'county' }]]]);
    const loc = await lookupBrewery('Stoup', g);
    expect(loc.precision).toBe('city');
    expect(loc.bbox).toBeUndefined();
  });

  test('offline: a friendly message', async () => {
    const offline = async () => { throw new TypeError('Failed to fetch'); };
    await expect(searchPlace('Japan', offline)).rejects.toThrow(/Are you online/);
  });

  test('nothing found, or nothing typed: no location', async () => {
    expect(await searchPlace('zzzz', fakeFetch([[NOMINATIM, []]]))).toBeNull();
    expect(await searchPlace('  ', fakeFetch([]))).toBeNull();
    expect(placeFromSearch({ lat: '999', lon: '0' })).toBeNull();
  });
});

describe('Card 07 AC3: map card zoom', () => {
  test('a brewery or city shows about state/region level', () => {
    expect(MAP_ZOOM).toBe(8);
    expect(mapView({ lat: 48.75, lng: -122.48, precision: 'city' })).toEqual({ center: [48.75, -122.48], zoom: 8 });
  });

  test('a country across the 180° line gets a wide view, not the whole globe', () => {
    expect(mapView({ lat: 39.8, lng: -98.6, precision: 'country', bbox: [-14.8, -180, 71.6, 180] }))
      .toEqual({ center: [39.8, -98.6], zoom: 3 });
  });

  test('a country fits the whole country, never closer than state level', () => {
    const v = mapView({ lat: 36.57, lng: 139.24, precision: 'country', bbox: [20.2, 122.7, 45.7, 154.2] });
    expect(v).toEqual({ bounds: [[20.2, 122.7], [45.7, 154.2]], maxZoom: 8 });
  });

  test('the detail view shows the map card', () => {
    const app = readFileSync('app.js', 'utf8');
    expect(app).toContain('li.append(mapCard(beer))');
    expect(app).toContain("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/");
  });
});

describe('Card 07 AC4: kept clean (database rules)', () => {
  let env, p;
  beforeAll(async () => { env = await setupEnv(); });
  beforeEach(async () => { await env.clearFirestore(); p = people(env); });
  afterAll(async () => { await env?.cleanup(); });

  const good = { name: 'Block 15', lat: 44.56, lng: -123.26, place: 'Corvallis, Oregon', precision: 'point', source: 'openbrewerydb' };
  const raw = (db, key, over) => fs.setDoc(fs.doc(db, 'breweries', key), { ...good, createdAt: fs.serverTimestamp(), ...over });

  test('a guest can save a new location, with or without an outline', async () => {
    await assertSucceeds(p.guest.setBrewery('block-15', good));
    await assertSucceeds(p.guest.setBrewery('hitachino', { ...good, name: 'Hitachino', precision: 'country', source: 'search', bbox: [20.2, 122.7, 45.7, 154.2] }));
    expect((await p.guest.listBreweries()).map((b) => b.key).sort()).toEqual(['block-15', 'hitachino']);
  });

  test('refuses impossible latitudes and longitudes', async () => {
    await assertFails(raw(p.guestDb, 'a', { lat: 91 }));
    await assertFails(raw(p.guestDb, 'b', { lng: -181 }));
    await assertFails(raw(p.guestDb, 'c', { lat: '44.5' }));
  });

  test('refuses long place text, unknown fields, precision or source', async () => {
    await assertFails(raw(p.guestDb, 'a', { place: 'x'.repeat(121) }));
    await assertFails(raw(p.guestDb, 'b', { addedBy: 'Sam' }));
    await assertFails(raw(p.guestDb, 'c', { precision: 'street' }));
    await assertFails(raw(p.guestDb, 'd', { source: 'made-up' }));
    await assertFails(raw(p.guestDb, 'e', { name: '' }));
    await assertFails(raw(p.guestDb, 'f', { createdAt: new Date('2020-01-01') }));
  });

  test('refuses a malformed outline', async () => {
    await assertFails(raw(p.guestDb, 'a', { bbox: [1, 2, 3] }));
    await assertFails(raw(p.guestDb, 'b', { bbox: [1, 2, 3, 'x'] }));
    await assertFails(raw(p.guestDb, 'c', { bbox: [100, 2, 3, 4] }));
  });

  test('refuses overwriting a saved location, except Derek or Drew typing the right place', async () => {
    await p.guest.setBrewery('block-15', good);
    await assertFails(p.guest.setBrewery('block-15', { ...good, lat: 0, source: 'search' }));
    await assertFails(p.stranger.setBrewery('block-15', { ...good, lat: 0, source: 'search' }));
    // An automatic match can never replace a saved location, so a fixed place stays fixed.
    await assertFails(p.derek.setBrewery('block-15', { ...good, lat: 0 }));
    await assertFails(p.derek.setBrewery('block-15', { ...good, lat: 999, source: 'search' }));
    await assertSucceeds(p.derek.setBrewery('block-15', { ...good, lat: 45.5, lng: -122.6, place: 'Portland, Oregon', precision: 'city', source: 'search' }));
    expect((await p.guest.listBreweries())[0]).toMatchObject({ lat: 45.5, source: 'search' });
  });

  test('only Derek or Drew can clear a location, and then it can be saved again', async () => {
    await p.guest.setBrewery('block-15', good);
    await assertFails(p.guest.deleteBrewery('block-15'));
    await assertFails(p.stranger.deleteBrewery('block-15'));
    await assertSucceeds(p.drew.deleteBrewery('block-15'));
    await assertSucceeds(p.guest.setBrewery('block-15', { ...good, source: 'search', precision: 'city' }));
  });
});
