// Setup step 7: seed loading. Each family member loads only their own totals.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails } from '@firebase/rules-unit-testing';
import { seedPlan } from '../seed-data.js';
import { familyScore } from '../scoring.js';
import { DEREK_UID, DREW_UID, fs, people, setupEnv } from './helpers.js';

let env, p;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => { await env.clearFirestore(); p = people(env); });
afterAll(async () => { await env?.cleanup(); });

async function load(store, role, name, uid) {
  const beers = await store.listBeers();
  const ratings = (await Promise.all(beers.map((b) => store.listRatings(b.id)))).flat();
  for (const s of seedPlan(beers, ratings, role)) {
    const beerId = s.beer ? s.beer.id : await store.addBeer({ name: s.seed.name, brewery: s.seed.brewery, style: s.seed.style }, name);
    if (s.needsRating) await store.addSeedRating({ beerId, role, raterName: name, uid, total: s.total });
  }
}

describe('seed loading', () => {
  test('Derek then Drew loading gives Deep Seek 59.5 and Citra IPA 43.5, with no duplicates', async () => {
    await load(p.derek, 'derek', 'Derek', DEREK_UID);
    await load(p.drew, 'drew', 'Drew', DREW_UID);
    await load(p.derek, 'derek', 'Derek', DEREK_UID); // running twice does nothing
    const beers = await p.guest.listBeers();
    expect(beers.map((b) => b.name).sort()).toEqual(['Citra IPA', 'Deep Seek']);
    const score = async (name) => familyScore(await p.guest.listRatings(beers.find((b) => b.name === name).id));
    expect(await score('Deep Seek')).toBe(59.5);
    expect(await score('Citra IPA')).toBe(43.5);
    const all = (await Promise.all(beers.map((b) => p.guest.listRatings(b.id)))).flat();
    expect(all).toHaveLength(4);
    expect(all.every((r) => r.seed && r.scores === null)).toBe(true);
  });

  test('a guest cannot load seed scores', async () => {
    const beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Sam');
    await assertFails(p.guest.addSeedRating({ beerId, role: 'derek', raterName: 'Derek', uid: null, total: 61 }));
  });
});
