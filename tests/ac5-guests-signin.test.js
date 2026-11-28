// AC5, guests and sign-in. These hit the real security rules in the emulator.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { familyMember } from '../family.js';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Citra IPA', brewery: 'Stoup', style: 'IPA' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const rawRating = (over) => ({
  beerId, role: 'guest', raterName: 'Sam', uid: null, scores: scores(7, 7, 7, 7), total: 70,
  counts: true, seed: false, createdAt: fs.serverTimestamp(), ...over,
});

describe('AC5: guests and sign-in', () => {
  test('a guest can rate by typing a name, without signing in', async () => {
    const id = await assertSucceeds(
      p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(7, 7, 7, 7) }));
    const r = (await p.guest.listRatings(beerId)).find((x) => x.id === id);
    expect(r).toMatchObject({ raterName: 'Sam', role: 'guest', total: 70 });
  });

  test('a guest must type a name', async () => {
    await expect(p.guest.addRating({ beerId, role: 'guest', raterName: ' ', scores: scores(7, 7, 7, 7) }))
      .rejects.toThrow('Please enter your name.');
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'ratings'), rawRating({ raterName: '' })));
  });

  test('signed-in Derek and Drew can rate as themselves', async () => {
    await assertSucceeds(p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(6, 6, 6, 6) }));
    await assertSucceeds(p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(5, 5, 5, 5) }));
  });

  test('the app recognizes nobody as family until the real IDs are filled in', () => {
    expect(familyMember('some-random-uid')).toBeNull();
    expect(familyMember(null)).toBeNull();
  });

  test('the database refuses a guest pretending to be Derek or Drew', async () => {
    const col = fs.collection(p.guestDb, 'ratings');
    await assertFails(fs.addDoc(col, rawRating({ role: 'derek', raterName: 'Derek', uid: DEREK_UID })));
    await assertFails(fs.addDoc(fs.collection(p.strangerDb, 'ratings'),
      rawRating({ role: 'drew', raterName: 'Drew', uid: 'test-stranger-uid' })));
    // Drew can't post as Derek either.
    await assertFails(fs.addDoc(fs.collection(p.drewDb, 'ratings'),
      rawRating({ role: 'derek', raterName: 'Derek', uid: DREW_UID })));
  });

  test('the database refuses a guest changing someone else\'s rating', async () => {
    const derekRating = await p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(6, 6, 6, 6) });
    const otherGuest = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Alex', scores: scores(7, 7, 7, 7) });
    for (const id of [derekRating, otherGuest]) {
      await assertFails(fs.updateDoc(fs.doc(p.guestDb, 'ratings', id), { total: 100 }));
      await assertFails(fs.updateDoc(fs.doc(p.strangerDb, 'ratings', id), { raterName: 'Hacked' }));
    }
  });

  test('the database refuses a guest deleting someone else\'s rating, or a beer', async () => {
    const derekRating = await p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(6, 6, 6, 6) });
    const otherGuest = await p.guest.addRating({ beerId, role: 'guest', raterName: 'Alex', scores: scores(7, 7, 7, 7) });
    for (const id of [derekRating, otherGuest]) {
      await assertFails(fs.deleteDoc(fs.doc(p.guestDb, 'ratings', id)));
      await assertFails(fs.deleteDoc(fs.doc(p.strangerDb, 'ratings', id)));
    }
    await assertFails(fs.deleteDoc(fs.doc(p.guestDb, 'beers', beerId)));
    expect(await p.guest.listRatings(beerId)).toHaveLength(2);
  });

  test('the database refuses seed ratings from anyone but that family member', async () => {
    const seed = { role: 'derek', raterName: 'Derek', scores: null, total: 61, seed: true };
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'ratings'), rawRating({ ...seed, uid: null })));
    await assertFails(fs.addDoc(fs.collection(p.strangerDb, 'ratings'), rawRating({ ...seed, uid: 'test-stranger-uid' })));
    // Drew can't load a seed (or any rating) in Derek's name.
    await assertFails(fs.addDoc(fs.collection(p.drewDb, 'ratings'), rawRating({ ...seed, uid: DREW_UID })));
    await assertSucceeds(fs.addDoc(fs.collection(p.derekDb, 'ratings'), rawRating({ ...seed, uid: DEREK_UID })));
  });

  test('Derek and Drew must rate under their own names', async () => {
    await assertFails(fs.addDoc(fs.collection(p.derekDb, 'ratings'),
      rawRating({ role: 'derek', raterName: 'Drew', uid: DEREK_UID })));
  });
});
