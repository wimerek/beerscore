// AC2, rate a beer.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails } from '@firebase/rules-unit-testing';
import { computeTotal, scoreError } from '../scoring.js';
import { fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

describe('AC2: rate a beer', () => {
  test('7.5 / 8 / 6 / 5 totals 71', async () => {
    expect(computeTotal(scores(7.5, 8, 6, 5))).toBe(71);
    const id = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(7.5, 8, 6, 5) });
    const saved = (await p.guest.listRatings(beerId)).find((r) => r.id === id);
    expect(saved.total).toBe(71);
  });

  test('all 10s total 100', async () => {
    expect(computeTotal(scores(10, 10, 10, 10))).toBe(100);
    const id = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(10, 10, 10, 10) });
    expect((await p.guest.listRatings(beerId)).find((r) => r.id === id).total).toBe(100);
  });

  test('7.25, 0 and 11 are refused', async () => {
    for (const bad of [7.25, 0, 11]) {
      expect(scoreError(bad)).not.toBeNull();
      expect(() => computeTotal(scores(bad, 8, 6, 5))).toThrow();
      await expect(p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(bad, 8, 6, 5) }))
        .rejects.toThrow();
    }
    expect(await p.guest.listRatings(beerId)).toHaveLength(0);
  });

  test('the database itself refuses 7.25, 0, 11, and a total that does not match the scores', async () => {
    const rating = (s, total) => ({
      beerId, role: 'guest', raterName: 'Sam', uid: null, scores: s, total,
      counts: true, seed: false, createdAt: fs.serverTimestamp(),
    });
    const col = fs.collection(p.guestDb, 'ratings');
    await assertFails(fs.addDoc(col, rating(scores(7.25, 8, 6, 5), 70)));
    await assertFails(fs.addDoc(col, rating(scores(0, 8, 6, 5), 41)));
    await assertFails(fs.addDoc(col, rating(scores(11, 8, 6, 5), 85)));
    await assertFails(fs.addDoc(col, rating(scores(7.5, 8, 6, 5), 99)));
  });
});
