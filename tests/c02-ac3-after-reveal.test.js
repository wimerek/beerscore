// Card 02, AC3: after Reveal, everything shows for everyone.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { combinedScore, familyScore, visibleRatings } from '../scoring.js';
import { DEREK_UID, DREW_UID, people, scores, setupEnv } from './helpers.js';

let env, p;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => { await env.clearFirestore(); p = people(env); });
afterAll(async () => { await env?.cleanup(); });

describe('Card 02 AC3: after Reveal', () => {
  test('Deep Seek shows family 59.5 and combined 63 for a guest after Reveal', async () => {
    const beerId = await p.derek.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Derek');
    await p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(7, 6, 6, 3) }); // 28+18+12+3 = 61
    await p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(7, 6, 5, 2) }); // 28+18+10+2 = 58
    await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(7.5, 7, 7, 5) }); // 70

    const view = async () => {
      const beer = (await p.guest.listBeers()).find((b) => b.id === beerId);
      return visibleRatings(beer, await p.guest.listRatings(beerId), () => false);
    };
    expect((await view()).every((r) => r.hidden)).toBe(true);

    await p.derek.reveal(beerId);
    const seen = await view();
    expect(seen.every((r) => !r.hidden)).toBe(true);
    expect(familyScore(seen)).toBe(59.5);
    expect(combinedScore(seen)).toBe(63);
  });
});
