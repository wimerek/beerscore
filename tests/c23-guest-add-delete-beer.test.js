// Card 23: guests can't add beers; Derek and Drew can delete a whole beer.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

let env, p, beerId, otherId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.derek.addBeer({ name: 'Coors Light', brewery: 'Coors' }, 'Derek');
  otherId = await p.drew.addBeer({ name: 'Citra IPA', brewery: 'Stoup' }, 'Drew');
});
afterAll(async () => { await env?.cleanup(); });

const JPEG = 'data:image/jpeg;base64,AAAA';
async function fill(id) {
  await p.derek.addRating({ beerId: id, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(2, 2, 2, 2) });
  const drew = await p.drew.addRating({ beerId: id, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(3, 3, 3, 3) });
  await p.guest.addRating({ beerId: id, role: 'guest', raterName: 'Joker', scores: scores(10, 10, 10, 10) });
  const photoId = await p.guest.addPhoto({ beerId: id, data: JPEG, addedBy: 'Joker' });
  await p.guest.setThumb({ beerId: id, photoId, data: JPEG });
  return drew;
}

describe('Card 23 AC1: guests cannot add a beer', () => {
  test('the database refuses a guest or stranger', async () => {
    await assertFails(p.guest.addBeer({ name: 'Joke', brewery: 'Coors' }, 'Joker'));
    await assertFails(p.stranger.addBeer({ name: 'Joke', brewery: 'Coors' }, 'Joker'));
    expect(await p.guest.listBeers()).toHaveLength(2);
  });

  test('the app shows a refusal instead of the form, and on the Hunt List', () => {
    const app = readFileSync('app.js', 'utf8');
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<form id="beer-form" novalidate hidden>');
    expect(app).toContain("$('#beer-form').hidden = !state.member");
    expect(app).toMatch(/!id && !state\.member[\s\S]*?GUEST_ADD_REFUSAL[\s\S]*?store\.addBeer\(beerFromHunt/);
  });
});

describe('Card 23 AC2: delete a beer', () => {
  for (const who of ['derek', 'drew']) {
    test(`${who} deletes a beer with everything on it, and nothing else`, async () => {
      await fill(beerId);
      await fill(otherId);
      await assertSucceeds(p[who].deleteBeer(beerId));
      expect((await p.guest.listBeers()).map((b) => b.id)).toEqual([otherId]);
      expect(await p.guest.listRatings(beerId)).toHaveLength(0);
      expect(await p.guest.listPhotos(beerId)).toHaveLength(0);
      expect((await p.guest.listThumbs()).map((t) => t.beerId)).toEqual([otherId]);
      expect(await p.guest.listRatings(otherId)).toHaveLength(3);
    });
  }

  test('a beer with no photos or ratings can be deleted', async () => {
    await assertSucceeds(p.derek.deleteBeer(beerId));
  });

  test('a beer with more than 20 ratings can be deleted', async () => {
    await fill(beerId);
    for (let i = 0; i < 25; i++) await p.guest.addRating({ beerId, role: 'guest', raterName: `G${i}`, scores: scores(5, 5, 5, 5) });
    await assertSucceeds(p.derek.deleteBeer(beerId));
    expect(await p.guest.listRatings(beerId)).toHaveLength(0);
  });

  test('a guest or stranger cannot, and nothing is removed', async () => {
    await fill(beerId);
    await assertFails(p.guest.deleteBeer(beerId));
    await assertFails(p.stranger.deleteBeer(beerId));
    expect(await p.guest.listRatings(beerId)).toHaveLength(3);
    expect(await p.guest.listBeers()).toHaveLength(2);
  });
});

describe('Card 23 AC3: card 05 still holds', () => {
  test("Derek can't delete Drew's rating on its own", async () => {
    const drew = await fill(beerId);
    await assertFails(fs.deleteDoc(fs.doc(p.derekDb, 'ratings', drew)));
  });
});
