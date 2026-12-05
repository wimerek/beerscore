// Card 13: small "edit" links. Every "refuses" case hits the real security rules.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { beerErrors } from '../scoring.js';
import { fs, people, setupEnv } from './helpers.js';

const app = readFileSync('app.js', 'utf8');
const css = readFileSync('style.css', 'utf8');

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15', style: 'IPA', abv: '6.8' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const beer = async () => (await p.guest.listBeers()).find((b) => b.id === beerId);
const raw = (db, data) => fs.updateDoc(fs.doc(db, 'beers', beerId), { ...data, editedAt: fs.serverTimestamp() });

describe('Card 13 AC1: edit a beer\'s details', () => {
  test('Derek fixes the name, brewery, style and ABV, and nothing else changes', async () => {
    const before = await beer();
    await assertSucceeds(p.derek.editBeer(beerId, { name: 'Deep Seek ', brewery: 'Block 15 Brewing', style: 'West Coast IPA', abv: '6.5' }));
    const after = await beer();
    expect(after).toMatchObject({ name: 'Deep Seek', brewery: 'Block 15 Brewing', style: 'West Coast IPA', abv: 6.5, addedBy: 'Sam', revealed: false });
    expect(after.createdAt.toMillis()).toBe(before.createdAt.toMillis());
  });

  test('Drew can too, and clearing style or ABV removes them', async () => {
    await assertSucceeds(p.drew.editBeer(beerId, { name: 'Deep Seek', brewery: 'Block 15', style: '', abv: '' }));
    const after = await beer();
    expect('style' in after).toBe(false);
    expect('abv' in after).toBe(false);
  });

  test('the same checks as Add a beer', () => {
    expect(beerErrors({ name: '', brewery: 'x' })).toContain('Please enter the beer name.');
    expect(beerErrors({ name: 'x', brewery: 'x', abv: '120' })).toContain('ABV must be between 0 and 100.');
    expect(beerErrors({ name: 'x'.repeat(81), brewery: 'x' })).toContain('Name must be 80 characters or fewer.');
  });

  test('family see a quiet "edit" beside the name; guests don\'t', () => {
    expect(app).toMatch(/else if \(state\.member\) \{\s*const edit = button\('edit', 'text-link beer-edit-link'/);
    expect(app).toContain("edit.setAttribute('aria-label', 'Edit beer details')");
  });
});

describe('Card 13 AC5: the database keeps beer details clean', () => {
  test('refuses a guest or a stranger', async () => {
    await assertFails(raw(p.guestDb, { name: 'Hacked' }));
    await assertFails(raw(p.strangerDb, { name: 'Hacked' }));
  });

  test('refuses changes to anything but name, brewery, style and ABV', async () => {
    await assertFails(raw(p.derekDb, { addedBy: 'Derek' }));
    await assertFails(raw(p.derekDb, { revealed: true }));
    await assertFails(raw(p.derekDb, { createdAt: fs.serverTimestamp() }));
    await assertFails(raw(p.derekDb, { name: 'OK', extra: 1 }));
  });

  test('refuses bad values', async () => {
    await assertFails(raw(p.derekDb, { name: ' ' }));
    await assertFails(raw(p.derekDb, { brewery: '' }));
    await assertFails(raw(p.derekDb, { name: 'x'.repeat(81) }));
    await assertFails(raw(p.derekDb, { style: 'x'.repeat(81) }));
    await assertFails(raw(p.derekDb, { abv: 101 }));
    await assertFails(raw(p.derekDb, { abv: -1 }));
    await assertFails(raw(p.derekDb, { abv: '6' }));
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'beers', beerId), { name: 'No time' }));
  });

  test('Reveal still works the old way, and a revealed beer can\'t be un-revealed', async () => {
    await assertSucceeds(p.drew.reveal(beerId));
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'beers', beerId), { revealed: false }));
    await assertFails(raw(p.derekDb, { revealed: false }));
    await assertFails(fs.updateDoc(fs.doc(p.derekDb, 'beers', beerId), { revealedAt: fs.serverTimestamp() }));
    await assertFails(raw(p.derekDb, { name: 'Renamed', revealed: false }));
    await assertSucceeds(p.derek.editBeer(beerId, { name: 'Renamed', brewery: 'Block 15' }));
    expect((await beer()).revealed).toBe(true);
  });

  test('a too-long style is caught with a clear message before saving', async () => {
    await expect(p.derek.editBeer(beerId, { name: 'x', brewery: 'y', style: 's'.repeat(81) })).rejects.toThrow('Style must be 80 characters or fewer.');
  });
});

describe('Card 13 AC2–AC4 and AC6: text links everywhere', () => {
  test('rating edit and delete, guest counts toggle, edit location, photo delete', () => {
    expect(app).toContain("const edit = button('edit', 'text-link',"); // card 14 named it, for its aria-label
    expect(app).toContain("button('delete', 'text-link danger',");
    expect(app).toContain("button(counts ? 'counts' : \"doesn't count\", `text-link counts ${counts ? '' : 'off'}`");
    expect(app).toContain("t.setAttribute('aria-pressed', String(counts))");
    expect(app).toContain("button('edit location', 'text-link',");
    expect(app).toContain("cap.append(button('delete photo', 'text-link photo-del',"); // card 14: under the photo
    expect(app).not.toMatch(/'small secondary', \(\) => \{\s*state\.openRate/);
  });

  test('every text link is at least 44px tall', () => {
    expect(css).toMatch(/button\.text-link \{[^}]*min-height: 44px;[^}]*background: none; border: 0; box-shadow: none;/);
  });
});
