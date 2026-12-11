// Card 20: link hand-typed beers to the Hunt List (name first, brewery second) and the "Ratings by" filter.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyHuntFill, huntMatchFor, matchBeer, triedIds } from '../hunt.js';
import { filterBeers, loadPrefs, ratingsForWho, savePrefs, sortBeers } from '../listing.js';

const data = JSON.parse(readFileSync(new URL('../data/hunt-list.json', import.meta.url), 'utf8'));
const hit = (name, brewery, huntId) => huntMatchFor({ name, brewery, huntId }, data)?.id ?? null;

describe('Card 20 AC1: matching, name first', () => {
  test('the five known beers link', () => {
    expect(hit('Sky Kraken', 'Fremont Brewing')).toBe('fremont-sky-kraken');
    expect(hit('Fresh Haze', 'Deschutes Brewery')).toBe('deschutes-fresh-haze-ipa');
    expect(hit('Fresh Squeezed', 'Deschutes Brewing')).toBe('deschutes-fresh-squeezed-ipa');
    expect(hit('Citra', 'Stoup')).toBe('stoup-citra-ipa');
    expect(hit('Tropic Haze', 'Silver City Brewery')).toBe('silver-city-tropic-haze-india-pale-ale');
  });
  test('a name that is on the list once links even with a different brewery spelling', () => {
    expect(hit('Sky Kraken', 'Fremont')).toBe('fremont-sky-kraken');
    expect(hit('Sticky Hands', 'Block15')).toBe('block-15-sticky-hands');
  });
  test('shared names never link by name alone, but do with the right brewery', () => {
    expect(hit('Pilsner', 'Somewhere Else')).toBeNull();
    expect(hit('IPA', 'Nobody')).toBeNull();
    expect(hit('Robust Porter', 'Stoup')).toBe('stoup-robust-porter');
  });
  test('beers that are not on the list stay unlinked', () => {
    for (const [n, b] of [['Deep Seek', 'block 15'], ['Juice Jr.', 'Great Notion Brewing'], ['Interurban IPA', 'Fremont Brewing'], ['Run It Back', 'Hopewell Brewing']]) expect(hit(n, b)).toBeNull();
  });
  test('a saved huntId wins over names', () => {
    expect(hit('Whatever', 'Anyone', 'stoup-citra-ipa')).toBe('stoup-citra-ipa');
  });
});

describe('Card 20 AC2: tried and fill-in', () => {
  const beers = [{ id: 'b1', name: 'Citra', brewery: 'Stoup' }, { id: 'b2', name: 'Deep Seek', brewery: 'block 15' }];
  test('a family rating of a loosely typed beer checks it off; a guest rating does not', () => {
    expect([...triedIds(data, beers, [{ beerId: 'b1', role: 'derek' }])]).toEqual(['stoup-citra-ipa']);
    expect([...triedIds(data, beers, [{ beerId: 'b1', role: 'guest' }])]).toEqual([]);
  });
  test('matchBeer finds the loosely typed beer', () => {
    const x = data.beers.find((b) => b.id === 'stoup-citra-ipa');
    expect(matchBeer(beers, x, null, data).id).toBe('b1');
  });
  test('blanks fill from the list; entered values win', () => {
    const filled = applyHuntFill({ id: 'b1', name: 'Citra', brewery: 'Stoup', abv: 5 }, data);
    expect(filled.abv).toBe(5);
    expect(filled.style).toBeTruthy();
    expect(filled.flavors.length).toBeGreaterThan(0);
    expect(applyHuntFill({ id: 'b2', name: 'Deep Seek', brewery: 'block 15' }, data).style).toBeUndefined();
  });
});

describe('Card 20: Ratings by filter', () => {
  const beers = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
  const ratings = [
    { id: '1', beerId: 'a', role: 'derek', total: 60 }, { id: '2', beerId: 'a', role: 'drew', total: 50 },
    { id: '3', beerId: 'b', role: 'drew', total: 70 }, { id: '4', beerId: 'c', role: 'guest', total: 80 },
  ];
  const ids = (l) => l.map((b) => b.id);
  const f = (who) => ids(filterBeers(beers, ratings, { who }, () => false));
  test('Derek, Drew, Family (with guests), Everyone', () => {
    expect(f('derek')).toEqual(['a']);
    expect(f('drew')).toEqual(['a', 'b']);
    expect(f('family')).toEqual(['a', 'b', 'c']);
    expect(f('all')).toEqual(['a', 'b', 'c']);
    expect(ratingsForWho(ratings, 'family')).toHaveLength(4);
  });
  test('score sort uses only that person\'s ratings', () => {
    expect(ids(sortBeers(beers, ratings, 'score', 'drew'))).toEqual(['b', 'a', 'c']);
  });
  test('the choice is remembered', () => {
    const store = {}; const s = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
    savePrefs(s, { sort: 'score', chip: 'all', who: 'drew' });
    expect(loadPrefs(s).who).toBe('drew');
  });
});
