// Card 02, AC1: blind entry (hidden in the app, by Derek's choice).
import { describe, expect, test } from 'vitest';
import { visibleRatings } from '../scoring.js';

const beer = { id: 'b1', revealed: false };
const ratings = [
  { id: 'r1', beerId: 'b1', role: 'derek', raterName: 'Derek', total: 61, scores: { taste: 7 } },
  { id: 'r2', beerId: 'b1', role: 'guest', raterName: 'Sam', total: 70, scores: { taste: 8 } },
];

describe('Card 02 AC1: blind entry', () => {
  test('before Reveal, everyone sees who rated but no scores or totals', () => {
    const seen = visibleRatings(beer, ratings, () => false);
    expect(seen.map((r) => r.raterName)).toEqual(['Derek', 'Sam']);
    expect(seen.every((r) => r.hidden && r.total === null && r.scores === null)).toBe(true);
  });

  test('you still see your own rating (Derek signed in)', () => {
    const seen = visibleRatings(beer, ratings, (r) => r.role === 'derek');
    expect(seen.find((r) => r.id === 'r1')).toMatchObject({ hidden: false, total: 61 });
    expect(seen.find((r) => r.id === 'r2')).toMatchObject({ hidden: true, total: null });
  });

  test('a guest sees their own rating on the phone they rated from', () => {
    const mine = new Set(['r2']);
    const seen = visibleRatings(beer, ratings, (r) => mine.has(r.id));
    expect(seen.find((r) => r.id === 'r2')).toMatchObject({ hidden: false, total: 70 });
    expect(seen.find((r) => r.id === 'r1').hidden).toBe(true);
  });
});
