// Card 14: UI tweaks and a Reveal view. Every "refuses" case hits the real security rules.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { editedLabel, ratingActions } from '../scoring.js';
import { scoreParts } from '../ui.js';
import { DEREK_UID, DREW_UID, fs, people, scores, setupEnv } from './helpers.js';

const app = readFileSync('app.js', 'utf8');
const css = readFileSync('style.css', 'utf8');
const rule = (sel) => css.match(new RegExp(`(^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`))?.[2] ?? '';

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Mosaic Single Hop', brewery: 'Stemma' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const DEREK = { role: 'derek', name: 'Derek' };
const DREW = { role: 'drew', name: 'Drew' };
const derekRates = () => p.derek.addRating({ beerId, role: 'derek', raterName: 'Derek', uid: DEREK_UID, scores: scores(7, 7, 7, 7) });
const drewRates = () => p.drew.addRating({ beerId, role: 'drew', raterName: 'Drew', uid: DREW_UID, scores: scores(6, 6, 6, 6) });
const guestRates = () => p.guest.addRating({ beerId, role: 'guest', raterName: 'Sam', scores: scores(8, 8, 8, 8) });
const get = async (id) => (await p.guest.listRatings(beerId)).find((r) => r.id === id);
const rawUpdate = (db, id, data) => fs.updateDoc(fs.doc(db, 'ratings', id), { ...data, editedAt: fs.serverTimestamp() });
const revealNow = async () => { await derekRates(); const drew = await drewRates(); await p.derek.reveal(beerId); return drew; };

describe('Card 14 AC1: header', () => {
  test('EST. 2026 is much smaller (8px) and the logo is larger (52px, 44px on narrow phones)', () => {
    expect(rule('.est')).toContain('font-size: 8px');
    expect(rule('.logo')).toContain('width: 52px; height: 52px');
    expect(css).toMatch(/@media \(max-width: 400px\) \{[^@]*\.logo \{ width: 44px; height: 44px;/);
  });
});

describe('Card 14 AC2: photo delete', () => {
  test('a small text link under the photo, not positioned on top of it', () => {
    expect(app).toContain("const cap = el('figcaption');");
    expect(app).toContain("cap.append(button('delete photo', 'text-link photo-del',");
    const del = rule('button.photo-del');
    expect(del).toContain('font-size: 12px');
    expect(del).not.toContain('position: absolute');
    expect(rule('button.text-link')).toContain('min-height: 44px'); // still easy to tap
  });
});

describe('Card 14 AC3: edit any rating', () => {
  test('after Reveal, Derek and Drew get edit on every rating; before, only their own; guests never', () => {
    const hidden = { revealed: false };
    const shown = { revealed: true };
    for (const role of ['derek', 'drew', 'guest']) {
      expect(ratingActions({ role }, DEREK, shown).edit).toBe(true);
      expect(ratingActions({ role }, DREW, shown).edit).toBe(true);
      expect(ratingActions({ role }, null, shown).edit).toBe(false);
    }
    expect(ratingActions({ role: 'derek' }, DEREK, hidden).edit).toBe(true);
    expect(ratingActions({ role: 'drew' }, DEREK, hidden).edit).toBe(false);
    expect(ratingActions({ role: 'guest' }, DREW, hidden).edit).toBe(false);
    expect(app).toContain('ratingActions(r, state.member, beer)');
  });

  test('delete stays the same: your own or a guest\'s', () => {
    expect(ratingActions({ role: 'drew' }, DEREK, { revealed: true }).del).toBe(false);
    expect(ratingActions({ role: 'guest' }, DEREK, { revealed: true }).del).toBe(true);
  });

  test("after Reveal, Derek edits Drew's rating and a guest's, and the rows say who edited", async () => {
    const drewId = await revealNow();
    const guestId = await guestRates();
    await assertSucceeds(p.derek.editRating(drewId, scores(7, 6, 6, 6), 'Derek'));
    await assertSucceeds(p.drew.editRating(guestId, scores(5, 5, 5, 5), 'Drew'));
    const drew = await get(drewId);
    expect(drew).toMatchObject({ total: 64, raterName: 'Drew', role: 'drew', editedBy: 'Derek' });
    expect(editedLabel(drew)).toBe('edited by Derek');
    expect(editedLabel(await get(guestId))).toBe('edited by Drew');
  });

  test('editing your own rating still just says "edited"', async () => {
    const id = await derekRates();
    await assertSucceeds(p.derek.editRating(id, scores(8, 7, 7, 7), 'Derek'));
    expect(editedLabel(await get(id))).toBe('edited');
    expect(editedLabel({ raterName: 'Sam' })).toBe(null);
  });

  test('the app sends who is editing, and names whose rating is open', () => {
    expect(app).toContain('store.editRating(editing.id, scores, state.member?.name || null)');
    expect(app).toContain("who.textContent = `Editing ${editing.raterName}'s rating`");
  });
});

describe('Card 14 AC4: the database keeps rating edits clean', () => {
  test('refuses a guest or a stranger, even after Reveal', async () => {
    const id = await revealNow();
    await assertFails(p.guest.editRating(id, scores(1, 1, 1, 1)));
    await assertFails(p.stranger.editRating(id, scores(1, 1, 1, 1)));
  });

  test("refuses editing someone else's rating before Reveal", async () => {
    await derekRates();
    const drewId = await drewRates();
    const guestId = await guestRates();
    await assertFails(p.derek.editRating(drewId, scores(1, 1, 1, 1), 'Derek'));
    await assertFails(p.drew.editRating(guestId, scores(1, 1, 1, 1), 'Drew'));
  });

  test('refuses changing who rated it, scores that don\'t add up, or a false "edited by"', async () => {
    const id = await revealNow();
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, raterName: 'Derek' }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, role: 'derek' }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 74, uid: DEREK_UID }));
    await assertFails(rawUpdate(p.derekDb, id, { scores: scores(8, 7, 7, 7), total: 99, seed: false }));
    await assertFails(p.derek.editRating(id, scores(8, 7, 7, 7), 'Drew'));
    await assertFails(p.derek.editRating(id, scores(8, 7, 7, 7), 'Sam'));
    await assertFails(p.derek.editRating(id, scores(8, 7, 7, 7))); // someone else's edit must say who did it
    expect((await get(id)).total).toBe(60);
  });
});

describe('Card 14 AC5: .5 scores line up', () => {
  test('the ".5" is split off so it can be drawn smaller', () => {
    expect(scoreParts('67.5')).toEqual({ whole: '67', frac: '.5' });
    expect(scoreParts('71')).toEqual({ whole: '71', frac: '' });
    expect(scoreParts('?')).toEqual({ whole: '?', frac: '' });
  });

  test('list glasses have a fixed width and the .5 is smaller, there and on the big numbers', () => {
    expect(rule('.glass')).toContain('width: 46px');
    expect(rule('.frac')).toContain('font-size: 0.85em');
    expect(rule('.duo .who .big .frac')).toContain('font-size: 0.85em; line-height: 68px');
    expect(app).toContain('<span class="n" aria-hidden="true">${scoreHtml(g.text)}</span>');
    expect(app).toContain('big.innerHTML = scoreHtml(g.text)');
  });
});

describe('Card 14 AC6: the Reveal view', () => {
  test('opens full screen over everything when the beer is revealed while you are on its page', () => {
    expect(app).toContain('if (prev === false && revealed) setTimeout(() => openRevealView(beer));');
    expect(app).toMatch(/view\.setAttribute\('role', 'dialog'\)/);
    expect(rule('.reveal-view')).toMatch(/position: fixed; inset: 0; z-index: 30/);
  });

  test("shows the name, Derek's and Drew's rolling numbers, then Drew + Derek and All scores", () => {
    expect(app).toContain('<h2 id="reveal-title">${esc(beer.name)}</h2>');
    expect(app).toContain('box.append(bigScore(g, true));');
    expect(app).toMatch(/<span class="l">Drew \+ Derek<\/span>[\s\S]{0,200}<span class="l">All scores<\/span>/);
    expect(rule('.reveal-after')).toContain('animation: reveal-after 500ms ease-out 1700ms both');
  });

  test('Done, Escape or the phone\'s Back button closes it and leaves you at the top of the beer page', () => {
    expect(app).toMatch(/const close = \(\) => \{[\s\S]{0,80}view\.remove\(\);[\s\S]{0,160}window\.scrollTo\(0, 0\);/);
    expect(app).toContain("button('Done', 'done reveal-done', () => { close(); history.back(); })");
    expect(app).toContain("history.pushState({ reveal: beer.id }, '');");
    expect(app).toContain("window.addEventListener('popstate', close);");
    expect(app).toContain("if (ev.key === 'Escape') done.click();");
  });

  test('"reduce motion" shows the numbers without rolling', () => {
    expect(app).toContain("if (!roll || g.text === '?' || reduceMotion())");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.reveal-after \{ animation: none; \}\s*\.odo \.col \{ transition: none; \}/);
  });
});
