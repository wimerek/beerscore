// Card 02, AC2: the Reveal button. Revealing hits the real security rules.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { canReveal } from '../scoring.js';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Fresh Hop', brewery: 'Stoup' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const beer = async () => (await p.guest.listBeers()).find((b) => b.id === beerId);
const ratings = () => p.guest.listRatings(beerId);
const derekRates = () => p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(7, 7, 7, 7) });
const drewRates = () => p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(6, 6, 6, 6) });

describe('Card 02 AC2: the Reveal button', () => {
  test('a new beer starts hidden', async () => {
    expect((await beer()).revealed).toBe(false);
  });

  test('Drew rated and Derek has not: no button', async () => {
    await drewRates();
    expect(canReveal(await beer(), await ratings())).toBe(false);
  });

  test('once both have rated, the button appears', async () => {
    await drewRates();
    await derekRates();
    expect(canReveal(await beer(), await ratings())).toBe(true);
  });

  test('guests and guest ratings alone never bring the button', async () => {
    await p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(8, 8, 8, 8) });
    await derekRates();
    expect(canReveal(await beer(), await ratings())).toBe(false);
  });

  test('Derek or Drew can reveal', async () => {
    await assertSucceeds(p.drew.reveal(beerId));
    expect((await beer()).revealed).toBe(true);
  });

  test('the database refuses a guest, or a signed-in stranger, revealing', async () => {
    await assertFails(p.guest.reveal(beerId));
    await assertFails(p.stranger.reveal(beerId));
    expect((await beer()).revealed).toBe(false);
  });

  test('revealing cannot be undone, and nothing else on the beer can change', async () => {
    await p.derek.reveal(beerId);
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'beers', beerId), { revealed: false }));
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'beers', beerId), { name: 'Renamed' }));
    expect((await beer()).revealed).toBe(true);
  });

  test('a new beer cannot be created already revealed', async () => {
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'beers'),
      { name: 'Sneaky', brewery: 'X', addedBy: 'Sam', revealed: true, createdAt: fs.serverTimestamp() }));
  });
});
