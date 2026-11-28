// Card 05: edit or delete a rating. Every "refuses" case hits the real security rules.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { isEdited, ratingActions, visibleRatings } from '../scoring.js';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Fresh Hop', brewery: 'Stoup' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const DEREK = { role: 'derek', name: 'Derek' };
const DREW = { role: 'drew', name: 'Drew' };
const derekRates = () => p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(7, 7, 7, 7) });
const drewRates = () => p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(6, 6, 6, 6) });
const guestRates = () => p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(8, 8, 8, 8) });
const get = async (id) => (await p.guest.listRatings(beerId)).find((r) => r.id === id);
const rawUpdate = (db, id, data) => fs.updateDoc(fs.doc(db, 'ratings', id), { ...data, editedAt: fs.serverTimestamp() });

describe('Card 05 AC1: edit your own rating', () => {
  test('Derek and Drew get Edit on their own rating only; guests get none', () => {
    expect(ratingActions({ role: 'derek' }, DEREK).edit).toBe(true);
    expect(ratingActions({ role: 'drew' }, DEREK).edit).toBe(false);
    expect(ratingActions({ role: 'guest' }, DREW).edit).toBe(false);
    expect(ratingActions({ role: 'derek' }, null).edit).toBe(false);
  });

  test("Derek's 7/7/7/7 (70) edited to 8/7/7/7 becomes 74", async () => {
    const id = await derekRates();
    expect((await get(id)).total).toBe(70);
    await assertSucceeds(p.derek.editRating(id, scores(8, 7, 7, 7)));
    const r = await get(id);
    expect(r.total).toBe(74);
    expect(r.scores).toEqual(scores(8, 7, 7, 7));
    expect(r.raterName).toBe('Derek');
  });

  test('a seed (total-only) rating can be edited into full scores', async () => {
    const id = await p.drew.addSeedRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, total: 58 });
    await assertSucceeds(p.drew.editRating(id, scores(6, 6, 5, 5)));
    const r = await get(id);
    expect(r.seed).toBe(false);
    expect(r.total).toBe(57);
  });

  test("the database refuses a guest, a stranger, or Drew editing Derek's rating", async () => {
    const id = await derekRates();
    await assertFails(p.guest.editRating(id, scores(1, 1, 1, 1)));
    await assertFails(p.stranger.editRating(id, scores(1, 1, 1, 1)));
    await assertFails(p.drew.editRating(id, scores(1, 1, 1, 1)));
    expect((await get(id)).total).toBe(70);
  });

  test('the database refuses family editing a guest rating', async () => {
    const id = await guestRates();
    await assertFails(p.derek.editRating(id, scores(1, 1, 1, 1)));
  });

  test('the database refuses changing anything besides the scores', async () => {
    const id = await derekRates();
    await assertFails(rawUpdate(p.derekDb, id, { raterName: 'Drew' }));
    await assertFails(rawUpdate(p.derekDb, id, { beerId: 'other' }));
    await assertFails(rawUpdate(p.derekDb, id, { counts: false }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, role: 'drew' }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, counts: false }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, raterName: 'Drew' }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, uid: 'someone-else' }));
  });

  test("the database refuses a total that doesn't match, or scores off the half steps", async () => {
    const id = await derekRates();
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 99 }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(7.3, 7, 7, 7), total: 71.2 }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(11, 7, 7, 7), total: 79 }));
  });

  test('the database refuses a made-up edit time', async () => {
    const id = await derekRates();
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'ratings', id), {
      scores: scores(8, 7, 7, 7), total: 74, editedAt: new Date('2020-01-01'),
    }));
  });
});

describe('Card 05 AC2: "edited" tag', () => {
  test('a rating shows edited only after it is changed', async () => {
    const id = await derekRates();
    expect(isEdited(await get(id))).toBe(false);
    await p.derek.editRating(id, scores(8, 7, 7, 7));
    expect(isEdited(await get(id))).toBe(true);
  });

  test('editing before Reveal stays blind to others', async () => {
    const id = await derekRates();
    await drewRates();
    await p.derek.editRating(id, scores(8, 7, 7, 7));
    const beer = (await p.guest.listBeers()).find((b) => b.id === beerId);
    const seenByDrew = visibleRatings(beer, await p.guest.listRatings(beerId), (r) => r.role === 'drew');
    const derekSeen = seenByDrew.find((r) => r.id === id);
    expect(derekSeen.hidden).toBe(true);
    expect(derekSeen.total).toBeNull();
    expect(derekSeen.scores).toBeNull();
  });
});

describe('Card 05 AC3: delete', () => {
  test('Delete shows on own and guest ratings only', () => {
    expect(ratingActions({ role: 'derek' }, DEREK).del).toBe(true);
    expect(ratingActions({ role: 'guest' }, DEREK).del).toBe(true);
    expect(ratingActions({ role: 'drew' }, DEREK).del).toBe(false);
    expect(ratingActions({ role: 'guest' }, null).del).toBe(false);
  });

  test('Derek and Drew can delete their own ratings', async () => {
    const d = await derekRates();
    const w = await drewRates();
    await assertSucceeds(p.derek.deleteRating(d));
    await assertSucceeds(p.drew.deleteRating(w));
    expect(await p.guest.listRatings(beerId)).toHaveLength(0);
  });

  test('Derek and Drew can delete any guest rating', async () => {
    const a = await guestRates();
    const b = await guestRates();
    await assertSucceeds(p.derek.deleteRating(a));
    await assertSucceeds(p.drew.deleteRating(b));
  });

  test('the database refuses a guest or stranger deleting any rating', async () => {
    const d = await derekRates();
    const g = await guestRates();
    for (const id of [d, g]) {
      await assertFails(p.guest.deleteRating(id));
      await assertFails(p.stranger.deleteRating(id));
    }
    expect(await p.guest.listRatings(beerId)).toHaveLength(2);
  });

  test("the database refuses Derek or Drew deleting the other's rating", async () => {
    const d = await derekRates();
    const w = await drewRates();
    await assertFails(p.drew.deleteRating(d));
    await assertFails(p.derek.deleteRating(w));
  });
});
