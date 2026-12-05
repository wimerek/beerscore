// Card 15: flavor tags and IBU. Every "refuses" case hits the real security rules.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { beerErrors } from '../scoring.js';
import { FLAVORS, FLAVOR_GROUPS, MAX_FLAVORS, beerMeta, cleanFlavors, flavorChipsHtml, flavorLabel, flavorLookupUrl, flavorPickerHtml, pickerStep } from '../flavors.js';
import { fs, people, setupEnv } from './helpers.js';

const app = readFileSync('app.js', 'utf8');
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('style.css', 'utf8');
const rules = readFileSync('firestore.rules', 'utf8');
const sw = readFileSync('sw.js', 'utf8');

let env, p, beerId;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => {
  await env.clearFirestore();
  p = people(env);
  beerId = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15', style: 'Hazy IPA', abv: '6.8' }, 'Sam');
});
afterAll(async () => { await env?.cleanup(); });

const beer = async (id = beerId) => (await p.guest.listBeers()).find((b) => b.id === id);
const raw = (db, data) => fs.updateDoc(fs.doc(db, 'beers', beerId), { ...data, editedAt: fs.serverTimestamp() });
const rawAdd = (db, extra) => fs.addDoc(fs.collection(db, 'beers'), {
  name: 'X', brewery: 'Y', addedBy: 'Sam', revealed: false, createdAt: fs.serverTimestamp(), ...extra,
});

describe('Card 15 AC1: entry', () => {
  test('anyone adding a beer can give an IBU and up to 6 flavors', async () => {
    const id = await p.guest.addBeer({ name: 'Ripe', brewery: 'Great Notion', ibu: '45', flavors: ['tropical', 'citrus', 'crisp'] }, 'Sam');
    expect(await beer(id)).toMatchObject({ ibu: 45, flavors: ['tropical', 'citrus', 'crisp'] });
  });

  test('both are optional, and blanks save nothing', async () => {
    const id = await p.guest.addBeer({ name: 'Ripe', brewery: 'Great Notion', ibu: '', flavors: [] }, 'Sam');
    const b = await beer(id);
    expect('ibu' in b).toBe(false);
    expect('flavors' in b).toBe(false);
  });

  test('the form has an IBU box beside ABV and a picker in four groups', () => {
    expect(html).toMatch(/<div class="num-pair">[\s\S]*name="abv"[\s\S]*name="ibu" inputmode="numeric"/);
    expect(html).toContain('<div class="flavor-slot"></div>');
    expect(app).toContain("$('#beer-form .flavor-slot').outerHTML = flavorPickerHtml('add');");
    expect(FLAVOR_GROUPS.map(([g]) => g)).toEqual(['Hops', 'Fruit and sour', 'Malt', 'Barrel and spice']);
    const picker = flavorPickerHtml('add');
    expect(picker.match(/<input type="checkbox" name="flavors" value="[^"]+">/g)).toHaveLength(22);
    expect(picker.match(/role="group"/g)).toHaveLength(4);
    expect(picker).toContain('<legend>Flavor <span class="opt">(pick up to 6)</span></legend>');
    expect(picker).toContain('<p class="flavor-count" aria-live="polite"></p>'); // outside the legend, so it isn't part of the group's name
  });

  test('a 7th pick is undone and the count says so', () => {
    expect(MAX_FLAVORS).toBe(6);
    expect(pickerStep(3, true)).toEqual({ undo: false, count: '3 of 6' });
    expect(pickerStep(6, true)).toEqual({ undo: false, count: '6 of 6' });
    expect(pickerStep(7, true)).toEqual({ undo: true, count: 'Up to 6 flavors' });
    expect(pickerStep(5, false)).toEqual({ undo: false, count: '5 of 6' });
    expect(app).toContain("const step = pickerStep(form.querySelectorAll('input[name=flavors]:checked').length, box.checked);");
    expect(app).toContain('if (step.undo) box.checked = false;');
  });

  test('the app checks IBU and flavors before saving', () => {
    expect(beerErrors({ name: 'x', brewery: 'y', ibu: '45.5' })).toContain('IBU must be a whole number from 0 to 150.');
    expect(beerErrors({ name: 'x', brewery: 'y', ibu: '151' })).toContain('IBU must be a whole number from 0 to 150.');
    expect(beerErrors({ name: 'x', brewery: 'y', ibu: 'lots' })).toContain('IBU must be a whole number from 0 to 150.');
    expect(beerErrors({ name: 'x', brewery: 'y', flavors: FLAVORS.slice(0, 7) })).toContain('Pick up to 6 flavors.');
    expect(beerErrors({ name: 'x', brewery: 'y', flavors: ['juicy'] })).toContain('Pick flavors from the list.');
    expect(beerErrors({ name: 'x', brewery: 'y', ibu: '0', flavors: ['smoky'] })).toEqual([]);
  });

  test('every checked flavor is sent, not just the last', () => {
    expect(app).toContain("data.flavors = fd.getAll('flavors');");
  });
});

describe('Card 15 AC2: edit', () => {
  test('family can change IBU and flavors', async () => {
    await assertSucceeds(p.derek.editBeer(beerId, { name: 'Deep Seek', brewery: 'Block 15', ibu: '50', flavors: ['pine', 'resin'] }));
    expect(await beer()).toMatchObject({ ibu: 50, flavors: ['pine', 'resin'] });
  });

  test('clearing IBU or every pill removes them', async () => {
    await p.drew.editBeer(beerId, { name: 'Deep Seek', brewery: 'Block 15', ibu: '50', flavors: ['pine'] });
    await assertSucceeds(p.drew.editBeer(beerId, { name: 'Deep Seek', brewery: 'Block 15', ibu: '', flavors: [] }));
    const b = await beer();
    expect('ibu' in b).toBe(false);
    expect('flavors' in b).toBe(false);
  });

  test('the edit form is filled in with IBU and the picked flavors', () => {
    expect(app).toContain("form.elements.ibu.value = beer.ibu ?? '';");
    expect(app).toContain("box.checked = (beer.flavors || []).includes(box.value);");
    expect(app).toContain("${flavorPickerHtml('edit')}");
  });

  test('guests and strangers still can\'t edit', async () => {
    await assertFails(raw(p.guestDb, { ibu: 40 }));
    await assertFails(raw(p.strangerDb, { flavors: ['pine'] }));
  });
});

describe('Card 15 AC3: display A', () => {
  test('IBU ends the meta line; blanks leave nothing behind', () => {
    expect(beerMeta({ brewery: 'Block 15', style: 'Hazy IPA', abv: 6.8, ibu: 45 })).toBe('Block 15 · Hazy IPA · 6.8% ABV · 45 IBU');
    expect(beerMeta({ brewery: 'Block 15', style: 'Hazy IPA', abv: 6.8 })).toBe('Block 15 · Hazy IPA · 6.8% ABV');
    expect(beerMeta({ brewery: 'Block 15', ibu: 0 })).toBe('Block 15 · 0 IBU');
    expect(app).toContain('const meta = beerMeta(beer);');
  });

  test('flavors show as chips under the meta line, and not at all when there are none', () => {
    expect(app).toContain('<p class="meta">${esc(meta)}</p>${flavorChipsHtml(beer)}');
    expect(flavorChipsHtml({ flavors: ['tropical', 'citrus'] })).toBe('<ul class="flavor-chips" aria-label="Flavors"><li>tropical</li><li>citrus</li></ul>');
    expect(flavorChipsHtml({})).toBe('');
    expect(flavorChipsHtml({ flavors: [] })).toBe('');
    expect(css).toMatch(/\.flavor-chips li \{[^}]*border: 2px solid var\(--ink\)/);
  });
});

describe('Card 15 AC4: the database keeps them clean', () => {
  test('accepts good values on a new beer and an edit', async () => {
    await assertSucceeds(rawAdd(p.guestDb, { ibu: 0, flavors: ['stone-fruit'] }));
    await assertSucceeds(raw(p.derekDb, { ibu: 150, flavors: FLAVORS.slice(0, 6) }));
  });

  test('refuses an IBU that isn\'t a whole number from 0 to 150', async () => {
    for (const ibu of [151, -1, 45.5, '45']) {
      await assertFails(rawAdd(p.guestDb, { ibu }));
      await assertFails(raw(p.derekDb, { ibu }));
    }
  });

  test('refuses more than 6 tags, unknown tags, repeats, an empty list, or a non-list', async () => {
    for (const flavors of [FLAVORS.slice(0, 7), ['juicy'], ['pine', 'pine'], [], 'oak']) {
      await assertFails(rawAdd(p.guestDb, { flavors }));
      await assertFails(raw(p.derekDb, { flavors }));
    }
  });
});

describe('Card 15 AC5: one vocabulary', () => {
  test('firestore.rules lists exactly the words in flavors.js, in order', () => {
    const m = rules.match(/d\.flavors\.hasOnly\(\[([^\]]*)\]\)/);
    expect(m).not.toBeNull();
    const words = m[1].split(',').map((w) => w.trim().replace(/^'|'$/g, ''));
    expect(words).toEqual(FLAVORS);
    expect(FLAVORS).toHaveLength(22);
    expect(new Set(FLAVORS).size).toBe(22);
  });

  test('copying tags from elsewhere keeps known words only', () => {
    expect(cleanFlavors(['Citrus', 'juicy', 'pine', 'citrus', 'stone fruit'])).toEqual(['citrus', 'pine', 'stone-fruit']);
  });

  test('it is the same list as flavor_vocab in data/hunt-list.json, and every Hunt List tag is in it', () => {
    const hunt = JSON.parse(readFileSync('data/hunt-list.json', 'utf8'));
    expect([...hunt.flavor_vocab].sort()).toEqual([...FLAVORS].sort());
    const tags = hunt.beers.flatMap((b) => b.flavor_tags || []);
    expect(tags.filter((t) => !FLAVORS.includes(t))).toEqual([]);
  });

  test('"stone-fruit" reads as "stone fruit" on screen', () => {
    expect(flavorLabel('stone-fruit')).toBe('stone fruit');
    expect(flavorChipsHtml({ flavors: ['stone-fruit'] })).toContain('<li>stone fruit</li>');
    expect(flavorPickerHtml('x')).toContain('value="stone-fruit"><span>stone fruit</span>');
  });
});

describe('Card 15 AC6: look it up', () => {
  test('the link searches Untappd for the beer and brewery, and only once a name is typed', () => {
    expect(flavorLookupUrl('Deep Seek', 'Block 15')).toBe('https://untappd.com/search?q=Deep%20Seek%20Block%2015');
    expect(flavorLookupUrl('', 'Block 15')).toBeNull();
    expect(flavorPickerHtml('add')).toContain('target="_blank" rel="noopener noreferrer" hidden>look up flavors</a>');
    expect(app).toContain('link.hidden = !url;');
    expect(css).toContain('a.flavor-lookup[hidden] { display: none; }');
  });
});

describe('Card 15: housekeeping', () => {
  test('pills are at least 44px tall to tap', () => {
    expect(css).toMatch(/label\.pill-check span \{[^}]*min-height: 44px/);
  });

  test('the offline cache has flavors.js and the new version', () => {
    expect(sw).toContain("'./flavors.js'");
    expect(sw).toContain("const CACHE = 'beerscore-v14';");
    expect(app).toContain("const APP_VERSION = 'v14';");
  });
});
