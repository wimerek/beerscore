// AC4, the Counts switch. These hit the real security rules in the emulator.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { combinedScore } from '../scoring.js';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId, guestRatingId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  // Deep Seek: Derek 61, Drew 58, guest 70 → combined 63.
  beerId = await p.derek.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Derek');
  await p.derek.addSeedRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, total: 61 });
  await p.drew.addSeedRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, total: 58 });
  guestRatingId = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(7.5, 7, 7, 5) });
});
afterAll(async () => { await env?.cleanup(); });

const combined = async () => combinedScore(await p.guest.listRatings(beerId));
const guestRatingRef = (db) => fs.doc(db, 'ratings', guestRatingId);

describe('AC4: the Counts switch', () => {
  test('a new guest rating starts with Counts on', async () => {
    const r = (await p.guest.listRatings(beerId)).find((x) => x.id === guestRatingId);
    expect(r.counts).toBe(true);
  });

  test('the database refuses a guest rating that starts with Counts off', async () => {
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'ratings'), {
      beerId, role: 'guest', raterName: 'Sneaky', uid: null, scores: scores(1, 1, 1, 1), total: 10,
      counts: false, seed: false, createdAt: fs.serverTimestamp(),
    }));
  });

  test('signed-in Derek can flip Counts, and the combined score updates', async () => {
    expect(await combined()).toBe(63);
    await assertSucceeds(p.derek.setCounts(guestRatingId, false));
    expect(await combined()).toBe(59.5);
  });

  test('signed-in Drew can flip Counts too', async () => {
    await assertSucceeds(p.drew.setCounts(guestRatingId, false));
    expect(await combined()).toBe(59.5);
  });

  test('the database refuses a guest (not signed in) flipping Counts', async () => {
    await assertFails(p.guest.setCounts(guestRatingId, false));
    expect(await combined()).toBe(63);
  });

  test('the database refuses someone signed in who is not Derek or Drew', async () => {
    await assertFails(p.stranger.setCounts(guestRatingId, false));
    expect(await combined()).toBe(63);
  });

  test('family can only flip Counts, not sneak in other changes', async () => {
    await assertFails(fs.updateDoc(guestRatingRef(p.derekDb), { counts: false, total: 10 }));
  });

  test('Counts only exists on guest ratings: family ratings cannot be switched off', async () => {
    const drewRating = (await p.guest.listRatings(beerId)).find((r) => r.role === 'drew');
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'ratings', drewRating.id), { counts: false }));
  });

  test('Counts must be on or off, nothing else', async () => {
    await assertFails(fs.updateDoc(guestRatingRef(p.derekDb), { counts: 'no' }));
  });

  test('switching Counts off and back on gives the original combined score', async () => {
    await p.derek.setCounts(guestRatingId, false);
    expect(await combined()).toBe(59.5);
    await p.derek.setCounts(guestRatingId, true);
    expect(await combined()).toBe(63);
  });
});
