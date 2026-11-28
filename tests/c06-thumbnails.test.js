// Card 06: list thumbnails. AC4 hits the real security rules in the emulator.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { JPEG_PREFIX, THUMB_MAX_CHARS, THUMB_SIDE, centerSquare, thumbError, thumbPlan } from '../photos.js';
import { fs, people, setupEnv } from './helpers.js';

const jpeg = (chars = 1000) => JPEG_PREFIX + 'A'.repeat(chars - JPEG_PREFIX.length);

let env, p, beerId, otherBeerId, photoId, otherPhotoId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Sam');
  otherBeerId = await p.guest.addBeer({ name: 'Citra IPA', brewery: 'Stoup' }, 'Sam');
  photoId = await p.guest.addPhoto({ beerId, data: jpeg(50000), addedBy: 'Sam' });
  otherPhotoId = await p.guest.addPhoto({ beerId: otherBeerId, data: jpeg(), addedBy: 'Sam' });
});
afterAll(async () => { await env?.cleanup(); });

const thumbDoc = (db, id = beerId) => fs.doc(db, 'thumbs', id);
const rawThumb = (over) => ({ photoId, data: jpeg(5000), createdAt: fs.serverTimestamp(), ...over });
const thumbs = async () => p.guest.listThumbs();

describe('Card 06 AC1: thumbnail in the list', () => {
  test('the list loads every beer\'s thumbnail, not the full photos', async () => {
    await p.guest.setThumb({ beerId, photoId, data: jpeg(5000) });
    const all = await thumbs();
    expect(all.map((t) => t.beerId)).toEqual([beerId]);
    expect(all[0].data.length).toBeLessThan(THUMB_MAX_CHARS);
  });

  test('list rows draw a thumbnail or a placeholder, and the app watches thumbs, not photos, for the list', () => {
    const app = readFileSync('app.js', 'utf8');
    const rowStart = app.indexOf('function beerRow(');
    const rowEnd = app.indexOf('\nfunction ', rowStart + 1);
    const row = app.slice(rowStart, rowEnd);
    expect(row).toContain('thumbFor(beer)');
    expect(row).not.toContain('watchPhotos');
    expect(app).toContain("el('span', 'thumb empty')");
    expect(app).toMatch(/store\.watchThumbs\(/);
  });
});

describe('Card 06 AC2: made automatically', () => {
  test('thumbnails are a 120px square cropped from the middle', () => {
    expect(THUMB_SIDE).toBe(120);
    expect(centerSquare(1280, 960)).toEqual({ sx: 160, sy: 0, side: 960 });
    expect(centerSquare(960, 1280)).toEqual({ sx: 0, sy: 160, side: 960 });
    expect(centerSquare(500, 500)).toEqual({ sx: 0, sy: 0, side: 500 });
  });

  test('a guest can save the first thumbnail for a beer', async () => {
    await assertSucceeds(p.guest.setThumb({ beerId, photoId, data: jpeg(5000) }));
    expect((await thumbs())[0]).toMatchObject({ beerId, photoId });
  });

  test('the photo watcher hears when saved photos are confirmed fresh, so backfill can run', () => {
    // Bug fix: with only the phone's saved copy, a matching fresh answer fired no update,
    // so beers opened before card 06 never got a thumbnail.
    const data = readFileSync('data.js', 'utf8');
    expect(data).toMatch(/onSnapshot\(photosOf\(beerId\), \{ includeMetadataChanges: true \}/);
  });

  test('the app makes a missing thumbnail when photos load and after adding a photo', () => {
    const app = readFileSync('app.js', 'utf8');
    expect([...app.matchAll(/ensureThumb\(beer\.id\)/g)].length).toBeGreaterThanOrEqual(2);
  });
});

describe('Card 06 AC3: stays in sync', () => {
  test('family can delete a stale thumbnail and a new one can be made from the next photo', async () => {
    const second = await p.guest.addPhoto({ beerId, data: jpeg(), addedBy: 'Sam' });
    await p.guest.setThumb({ beerId, photoId, data: jpeg(5000) });
    await p.derek.deletePhoto(photoId);
    await assertSucceeds(p.derek.deleteThumb(beerId));
    await assertSucceeds(p.derek.setThumb({ beerId, photoId: second, data: jpeg(5000) }));
    expect((await thumbs())[0].photoId).toBe(second);
  });

  test('with no photos left, the thumbnail goes away', async () => {
    await p.guest.setThumb({ beerId, photoId, data: jpeg(5000) });
    await p.drew.deletePhoto(photoId);
    await assertSucceeds(p.drew.deleteThumb(beerId));
    expect(await thumbs()).toHaveLength(0);
  });
});

describe('Card 06 AC2/AC3: when the app makes, keeps or remakes a thumbnail', () => {
  const ph = (id) => ({ id });
  const plan = (o) => thumbPlan({ isFamily: false, fromCache: false, ...o });

  test('no thumbnail yet: make one from the newest photo, for anyone', () => {
    expect(plan({ thumb: undefined, photos: [ph('new'), ph('old')] })).toEqual({ del: false, make: 'new' });
  });
  test('no photos and no thumbnail: nothing to do', () => {
    expect(plan({ thumb: undefined, photos: [] })).toEqual({ del: false, make: null });
  });
  test('thumbnail matches a photo: keep it, even when newer photos arrive', () => {
    expect(plan({ thumb: { photoId: 'old' }, photos: [ph('new'), ph('old')] })).toEqual({ del: false, make: null });
  });
  test("thumbnail's photo deleted: family deletes it and remakes from the next photo", () => {
    expect(plan({ thumb: { photoId: 'gone' }, photos: [ph('next')], isFamily: true })).toEqual({ del: true, make: 'next' });
  });
  test('last photo deleted: family deletes the thumbnail', () => {
    expect(plan({ thumb: { photoId: 'gone' }, photos: [], isFamily: true })).toEqual({ del: true, make: null });
  });
  test("guests leave a stale thumbnail alone (they can't delete)", () => {
    expect(plan({ thumb: { photoId: 'gone' }, photos: [ph('next')] })).toEqual({ del: false, make: null });
  });
  test("does nothing from the phone's saved copy, which may be out of date", () => {
    expect(plan({ thumb: { photoId: 'p' }, photos: [], isFamily: true, fromCache: true })).toEqual({ del: false, make: null });
    expect(plan({ thumb: undefined, photos: [ph('p')], fromCache: true })).toEqual({ del: false, make: null });
  });
});

describe('Card 06 AC4: kept small and safe (database rules)', () => {
  test('refuses a thumbnail over 20,000 characters', async () => {
    expect(thumbError(jpeg(THUMB_MAX_CHARS + 1))).toMatch(/too big/);
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ data: jpeg(20001) })));
    await assertSucceeds(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ data: jpeg(20000) })));
  });

  test('refuses anything that is not a JPEG', async () => {
    expect(thumbError('data:image/png;base64,AAAA')).toMatch(/not a JPEG/);
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ data: 'data:image/png;base64,AAAA' })));
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ data: 'data:image/jpeg;base64,<script>' })));
  });

  test("refuses a photo that doesn't exist, or belongs to another beer", async () => {
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ photoId: 'no-such-photo' })));
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ photoId: otherPhotoId })));
  });

  test("refuses a thumbnail for a beer that doesn't exist", async () => {
    await assertFails(fs.setDoc(thumbDoc(p.guestDb, 'no-such-beer'), rawThumb()));
  });

  test('refuses overwriting an existing thumbnail, even by family', async () => {
    await p.guest.setThumb({ beerId, photoId, data: jpeg(5000) });
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ data: jpeg(6000) })));
    await assertFails(fs.setDoc(thumbDoc(p.derekDb), rawThumb({ data: jpeg(6000) })));
  });

  test('refuses extra fields or a made-up time', async () => {
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ addedBy: 'Sam' })));
    await assertFails(fs.setDoc(thumbDoc(p.guestDb), rawThumb({ createdAt: new Date('2020-01-01') })));
  });

  test('only Derek or Drew can delete a thumbnail', async () => {
    await p.guest.setThumb({ beerId, photoId, data: jpeg(5000) });
    await assertFails(p.guest.deleteThumb(beerId));
    await assertFails(p.stranger.deleteThumb(beerId));
    await assertSucceeds(p.drew.deleteThumb(beerId));
  });
});
