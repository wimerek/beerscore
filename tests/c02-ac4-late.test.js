// Card 02, AC4: ratings after Reveal.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { combinedScore, ratedAfterReveal } from '../scoring.js';
import { DEREK_UID, DREW_UID, people, scores, setupEnv } from './helpers.js';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Citra IPA', brewery: 'Stoup' }, 'Sam');
  await p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(5, 5, 5, 5) }); // 50
  await p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(4, 4, 4, 4) }); // 40
  await p.derek.reveal(beerId);
});
afterAll(async () => { await env?.cleanup(); });

describe('Card 02 AC4: late ratings', () => {
  test('a rating after Reveal is allowed, tagged, and counts', async () => {
    const lateId = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Alex', scores: scores(6, 6, 6, 6) }); // 60
    const beer = (await p.guest.listBeers()).find((b) => b.id === beerId);
    const ratings = await p.guest.listRatings(beerId);
    const late = ratings.find((r) => r.id === lateId);
    expect(ratedAfterReveal(beer, late)).toBe(true);
    expect(ratings.filter((r) => r.id !== lateId).some((r) => ratedAfterReveal(beer, r))).toBe(false);
    expect(combinedScore(ratings)).toBe(50); // (50 + 40 + 60) / 3
  });

  test('a late guest rating still has a working Counts switch', async () => {
    const lateId = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Alex', scores: scores(6, 6, 6, 6) });
    await p.drew.setCounts(lateId, false);
    expect(combinedScore(await p.guest.listRatings(beerId))).toBe(45);
  });
});
