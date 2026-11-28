// Card 02, AC5: beers from before card 02 count as revealed.
import { describe, expect, test } from 'vitest';
import { canReveal, isRevealed, listScore, visibleRatings } from '../scoring.js';

const oldBeer = { id: 'deep', name: 'Deep Seek' }; // no `revealed` field
const ratings = [{ id: 'r1', beerId: 'deep', role: 'derek', total: 61, createdAt: 1 }];

describe('Card 02 AC5: beers from before this card', () => {
  test('a beer with no revealed field counts as revealed', () => {
    expect(isRevealed(oldBeer)).toBe(true);
    expect(visibleRatings(oldBeer, ratings, () => false)[0]).toMatchObject({ hidden: false, total: 61 });
    expect(listScore(oldBeer, ratings)).toBe(61);
    expect(canReveal(oldBeer, ratings)).toBe(false);
  });
});
