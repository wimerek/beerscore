// Card 03, AC2: filter.
import { describe, expect, test } from 'vitest';
import { filterBeers } from '../listing.js';

const beers = [
  { id: 'deep', name: 'Deep Seek', brewery: 'Block 15' },
  { id: 'citra', name: 'Citra IPA', brewery: 'Stoup' },
  { id: 'fresh', name: 'Fresh Hop', brewery: 'Fremont', revealed: false },
];
const ratings = [
  { id: 'r1', beerId: 'deep', role: 'derek', total: 61 },
  { id: 'r2', beerId: 'fresh', role: 'guest', total: 70 },
];
const ids = (list) => list.map((b) => b.id);
const derekRated = (beer, rs) => rs.some((r) => r.role === 'derek');

describe('Card 03 AC2: filter', () => {
  test('searching "stoup" shows only Citra IPA', () => {
    expect(ids(filterBeers(beers, ratings, { query: 'stoup' }, derekRated))).toEqual(['citra']);
  });
  test('search matches any part of the name, any case', () => {
    expect(ids(filterBeers(beers, ratings, { query: 'SEE' }, derekRated))).toEqual(['deep']);
    expect(ids(filterBeers(beers, ratings, { query: '  fre ' }, derekRated))).toEqual(['fresh']);
  });
  test('chips: All, Revealed, Hidden', () => {
    expect(ids(filterBeers(beers, ratings, { chip: 'all' }, derekRated))).toEqual(['deep', 'citra', 'fresh']);
    expect(ids(filterBeers(beers, ratings, { chip: 'revealed' }, derekRated))).toEqual(['deep', 'citra']);
    expect(ids(filterBeers(beers, ratings, { chip: 'hidden' }, derekRated))).toEqual(['fresh']);
  });
  test('Not rated by me, as Derek signed in', () => {
    expect(ids(filterBeers(beers, ratings, { chip: 'unrated' }, derekRated))).toEqual(['citra', 'fresh']);
  });
  test('Not rated by me, as a guest on the phone that rated Fresh Hop', () => {
    const mine = new Set(['r2']);
    const guestRated = (beer, rs) => rs.some((r) => mine.has(r.id));
    expect(ids(filterBeers(beers, ratings, { chip: 'unrated' }, guestRated))).toEqual(['deep', 'citra']);
  });
  test('search and chip combine', () => {
    expect(ids(filterBeers(beers, ratings, { query: 'f', chip: 'hidden' }, derekRated))).toEqual(['fresh']);
  });
});
