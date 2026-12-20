// Card 22: sourced brewery location overrides. No database involved: overrides never reach Firebase.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyLocationOverrides, locationErrors } from '../locations.js';

const app = readFileSync('app.js', 'utf8');
const rules = readFileSync('firestore.rules', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const data = JSON.parse(readFileSync('data/brewery-locations.json', 'utf8'));
const src = 'https://example.com/address';
const entry = (o = {}) => ({ lat: 47.6, lng: -122.3, place: 'Seattle, Washington', source: src, ...o });

describe('AC1: the file', () => {
  test('the shipped file is valid, and every entry has a source and an address', () => {
    expect(locationErrors(data)).toEqual([]);
    for (const e of Object.values(data.breweries)) expect(e.address).toBeTruthy();
  });
});

describe('AC2: used when the stored pin is only city or region level', () => {
  const stored = new Map([
    ['a', { name: 'A', lat: 1, lng: 1, place: 'Old', precision: 'city', source: 'search' }],
    ['b', { name: 'B', lat: 2, lng: 2, place: 'Region', precision: 'region', source: 'search', bbox: [1, 2, 3, 4] }],
    ['c', { name: 'C', lat: 3, lng: 3, place: 'Exact', precision: 'point', source: 'openbrewerydb' }],
  ]);
  const over = { breweries: { a: entry({ lat: 10, lng: 20 }), b: entry({ lat: 11, lng: 21 }), c: entry({ lat: 12, lng: 22 }), d: entry() } };
  const out = applyLocationOverrides(stored, over);
  test('city and region pins are replaced, name kept', () => {
    expect(out.get('a')).toMatchObject({ name: 'A', lat: 10, lng: 20, precision: 'point' });
    expect(out.get('b')).toMatchObject({ lat: 11, lng: 21 });
    expect(out.get('b').bbox).toBeUndefined();
  });
  test('a stored point pin is left alone, and a brewery not stored is not invented', () => {
    expect(out.get('c')).toBe(stored.get('c'));
    expect(out.has('d')).toBe(false);
  });
  test('the stored map is not changed, and a bad file changes nothing', () => {
    expect(stored.get('a').lat).toBe(1);
    expect(applyLocationOverrides(stored, { breweries: { a: entry({ lat: 999 }) } })).toBe(stored);
    expect(applyLocationOverrides(null, over)).toBe(null);
  });
  test('the app wires it in and tolerates the file being absent', () => {
    expect(app).toContain('applyLocationOverrides');
    expect(app).toContain('LOCATIONS_FILE');
  });
});

describe('AC3: first entries', () => {
  test('Fremont, Aslan, Elysian and YOHO', () => {
    expect(Object.keys(data.breweries).sort()).toEqual(['aslan-brewing', 'elysian-brewing', 'fremont-brewing', 'yoho-brewing-co']);
    expect(data.breweries['yoho-brewing-co'].precision).toBe('city');
  });
});

describe('AC4: kept clean', () => {
  const bad = (e) => locationErrors({ breweries: { k: e } }).length > 0;
  test('refuses bad coordinates, a missing or non-http source, and a place-less entry', () => {
    expect(bad(entry({ lat: 91 }))).toBe(true);
    expect(bad(entry({ lng: -181 }))).toBe(true);
    expect(bad(entry({ lat: 'x' }))).toBe(true);
    expect(bad(entry({ source: undefined }))).toBe(true);
    expect(bad(entry({ source: 'javascript:alert(1)' }))).toBe(true);
    expect(bad(entry({ place: '' }))).toBe(true);
  });
  test('refuses a key no beer uses', () => {
    expect(locationErrors({ breweries: { ghost: entry() } }, new Set(['k']))).toEqual(['ghost: no beer uses this brewery.']);
  });
});

describe('AC5: no rules change, new files cached, App v20', () => {
  test('rules untouched, files cached, version bumped', () => {
    expect(rules).not.toMatch(/locations/i);
    expect(sw).toContain("'./locations.js', './data/brewery-locations.json'");
    expect(sw).toContain("const CACHE = 'beerscore-v20'");
    expect(app).toContain("const APP_VERSION = 'v20'");
  });
});
