// Card 03, AC1: sort.
import { describe, expect, test } from 'vitest';
import { sortBeers } from '../listing.js';

const beers = [
  { id: 'unrated', name: 'Zeta Lager', revealed: false, createdAt: 4 },
  { id: 'citra', name: 'Citra IPA', createdAt: 2 },
  { id: 'hidden', name: 'Fresh Hop', revealed: false, createdAt: 3 },
  { id: 'deep', name: 'Deep Seek', createdAt: 1 },
];
const r = (beerId, role, total) => ({ beerId, role, total, counts: true, createdAt: 1 });
const ratings = [
  r('deep', 'derek', 61), r('deep', 'drew', 58), r('deep', 'guest', 70), // 63
  r('citra', 'derek', 50), r('citra', 'drew', 37), // 43.5
  r('hidden', 'derek', 90),
];
const names = (list) => list.map((b) => b.id);

describe('Card 03 AC1: sort', () => {
  test('Score: Deep Seek 63, Citra 43.5, then the hidden beer, then the unrated one', () => {
    expect(names(sortBeers(beers, ratings, 'score'))).toEqual(['deep', 'citra', 'hidden', 'unrated']);
  });
  test('Newest first', () => {
    expect(names(sortBeers(beers, ratings, 'newest'))).toEqual(['unrated', 'hidden', 'citra', 'deep']);
  });
  test('Name A–Z', () => {
    expect(names(sortBeers(beers, ratings, 'name'))).toEqual(['citra', 'deep', 'hidden', 'unrated']);
  });
  test('sorting does not change the original list', () => {
    const copy = [...beers];
    sortBeers(beers, ratings, 'name');
    expect(beers).toEqual(copy);
  });
});
