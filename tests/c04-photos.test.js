// Card 04: photos. AC2 and AC3 hit the real security rules in the emulator.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { JPEG_PREFIX, MAX_CHARS, fitWithin, photoError } from '../photos.js';
import { fs, people, setupEnv } from './helpers.js';

const jpeg = (chars = 1000) => JPEG_PREFIX + 'A'.repeat(chars - JPEG_PREFIX.length);

let env, p, beerId, otherBeerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Sam');
  otherBeerId = await p.guest.addBeer({ name: 'Citra IPA', brewery: 'Stoup' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const rawPhoto = (over) => ({ beerId, data: jpeg(), addedBy: 'Sam', createdAt: fs.serverTimestamp(), ...over });

describe('Card 04 AC1: add a photo', () => {
  test('a guest adds a photo and it shows on that beer', async () => {
    const id = await assertSucceeds(p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' }));
    const photos = await p.guest.listPhotos(beerId);
    expect(photos.map((x) => x.id)).toEqual([id]);
    expect(photos[0]).toMatchObject({ beerId, addedBy: 'Sam' });
  });

  test('a beer can have several photos, newest first', async () => {
    const first = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await new Promise((r) => setTimeout(r, 20));
    const second = await p.derek.addPhoto({ beerId, data: jpeg(), addedBy: 'Derek' });
    expect((await p.guest.listPhotos(beerId)).map((x) => x.id)).toEqual([second, first]);
  });

  test('a photo needs a real beer', async () => {
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'photos'), rawPhoto({ beerId: 'no-such-beer' })));
  });
});

describe('Card 04 AC2: kept small', () => {
  test('a 4000×3000 photo is sized to 1280×960; small photos are never enlarged', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1280, height: 960 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 960, height: 1280 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  test('the app refuses anything over the cap or not a JPEG', async () => {
    expect(photoError(jpeg(MAX_CHARS))).toBeNull();
    expect(photoError(jpeg(MAX_CHARS + 1))).not.toBeNull();
    expect(photoError('data:image/png;base64,AAAA')).not.toBeNull();
    await expect(p.guest.addPhoto({ beerId, data: jpeg(MAX_CHARS + 1), addedBy: 'Sam' })).rejects.toThrow();
  });

  test('the database refuses a photo over 300 KB', async () => {
    const col = fs.collection(p.guestDb, 'photos');
    await assertSucceeds(fs.addDoc(col, rawPhoto({ data: jpeg(300000) })));
    await assertFails(fs.addDoc(col, rawPhoto({ data: jpeg(300001) })));
  });

  test('the database refuses anything that is not a JPEG image', async () => {
    const col = fs.collection(p.guestDb, 'photos');
    await assertFails(fs.addDoc(col, rawPhoto({ data: 'data:image/png;base64,AAAA' })));
    await assertFails(fs.addDoc(col, rawPhoto({ data: 'data:text/html;base64,PGgxPg==' })));
    await assertFails(fs.addDoc(col, rawPhoto({ data: `${JPEG_PREFIX}<script>` })));
    await assertFails(fs.addDoc(col, rawPhoto({ extra: 'field' })));
  });
});

describe('Card 04 AC3: delete', () => {
  test('Derek or Drew can delete any photo', async () => {
    const a = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    const b = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await assertSucceeds(p.derek.deletePhoto(a));
    await assertSucceeds(p.drew.deletePhoto(b));
    expect(await p.guest.listPhotos(beerId)).toHaveLength(0);
  });

  test('the database refuses a guest or stranger deleting a photo, even their own', async () => {
    const id = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await assertFails(p.guest.deletePhoto(id));
    await assertFails(p.stranger.deletePhoto(id));
    expect(await p.guest.listPhotos(beerId)).toHaveLength(1);
  });

  test('nobody can edit a photo after it is saved', async () => {
    const id = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await assertFails(fs.updateDoc(fs.doc(p.guestDb, 'photos', id), { addedBy: 'Hacked' }));
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'photos', id), { data: jpeg() }));
  });

  test('the app asks before deleting', () => {
    expect(readFileSync('app.js', 'utf8')).toMatch(/confirm\([^)]*[Dd]elete this photo/);
  });
});

describe('Card 04 AC4: fast list', () => {
  test('a beer only loads its own photos', async () => {
    await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await p.guest.addPhoto({ beerId: otherBeerId, data: jpeg(), addedBy: 'Sam' });
    expect((await p.guest.listPhotos(beerId)).every((x) => x.beerId === beerId)).toBe(true);
    expect(await p.guest.listPhotos(beerId)).toHaveLength(1);
  });

  test('the app only watches photos from the detail view', () => {
    const app = readFileSync('app.js', 'utf8');
    const calls = [...app.matchAll(/store\.watchPhotos\(/g)];
    expect(calls).toHaveLength(1);
    const detailStart = app.indexOf('function beerDetail(');
    const detailEnd = app.indexOf('\nfunction ', detailStart + 1);
    expect(calls[0].index).toBeGreaterThan(detailStart);
    expect(calls[0].index).toBeLessThan(detailEnd);
  });
});
