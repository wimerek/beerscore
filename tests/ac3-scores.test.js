// AC3, family and combined scores.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { combinedScore, familyScore } from '../scoring.js';
import { DEREK_UID, DREW_UID, people, scores, setupEnv } from './helpers.js';

const derek = (total, at = 1) => ({ role: 'derek', total, counts: true, createdAt: at });
const drew = (total, at = 1) => ({ role: 'drew', total, counts: true, createdAt: at });
const guest = (total, counts = true) => ({ role: 'guest', total, counts });

describe('AC3: scores (pure)', () => {
  test('Deep Seek family score is (61 + 58) / 2 = 59.5', () => {
    expect(familyScore([derek(61), drew(58)])).toBe(59.5);
  });

  test('a counting guest rating of 70 makes the combined score 63', () => {
    expect(combinedScore([derek(61), drew(58), guest(70)])).toBe(63);
  });

  test('the family score ignores guests', () => {
    expect(familyScore([derek(61), drew(58), guest(70)])).toBe(59.5);
  });

  test('with no ratings, both scores are empty', () => {
    expect(familyScore([])).toBeNull();
    expect(combinedScore([])).toBeNull();
  });

  test('if Derek rates a beer twice, his latest rating is the one that counts', () => {
    expect(familyScore([derek(40, 1), derek(61, 2), drew(58)])).toBe(59.5);
  });
});

describe('AC3: scores from the database', () => {
  let env, p;
  beforeAll(async () => { env = await setupEnv(); });
  beforeEach(async () => { await env.clearFirestore(); p = people(env); });
  afterAll(async () => { await env?.cleanup(); });

  test('Deep Seek seed ratings give 59.5, and a guest 70 gives 63', async () => {
    const beerId = await p.derek.addBeer({ name: 'Deep Seek', brewery: 'Block 15', style: 'West Coast IPA' }, 'Derek');
    await p.derek.addSeedRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, total: 61 });
    await p.derek.addSeedRating({ beerId, role: 'drew', raterName: 'Drew', uid: DEREK_UID, total: 58 });
    let ratings = await p.guest.listRatings(beerId);
    expect(familyScore(ratings)).toBe(59.5);

    // 7 / 8 / 6 / 5 = 28 + 24 + 12 + 5 = 69; 7.5 / 7 / 7 / 5 = 30 + 21 + 14 + 5 = 70
    await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(7.5, 7, 7, 5) });
    ratings = await p.guest.listRatings(beerId);
    expect(combinedScore(ratings)).toBe(63);
    expect(familyScore(ratings)).toBe(59.5);
  });

  test('Drew rating with full scores counts in the family score', async () => {
    const beerId = await p.drew.addBeer({ name: 'Citra IPA', brewery: 'Stoup' }, 'Drew');
    await p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(7.5, 8, 6, 5) });
    expect(familyScore(await p.guest.listRatings(beerId))).toBe(71);
  });
});
