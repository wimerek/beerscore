// AC1, add a beer.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { assertFails } from '@firebase/rules-unit-testing';
import { beerErrors } from '../scoring.js';
import { fs, people, setupEnv } from './helpers.js';

let env, p;
beforeAll(async () => { env = await setupEnv(); });
beforeEach(async () => { await env.clearFirestore(); p = people(env); });
afterAll(async () => { await env?.cleanup(); });

describe('AC1: add a beer', () => {
  test('a beer with a name and brewery appears in the list', async () => {
    const id = await p.guest.addBeer({ name: 'Deep Seek', brewery: 'Block 15' }, 'Sam');
    const beers = await p.guest.listBeers();
    expect(beers.map((b) => b.id)).toContain(id);
    expect(beers.find((b) => b.id === id)).toMatchObject({ name: 'Deep Seek', brewery: 'Block 15' });
  });

  test('style and ABV are optional, and saved when given', async () => {
    const id = await p.guest.addBeer(
      { name: 'Citra IPA', brewery: 'Stoup', style: 'IPA', abv: '6.5' }, 'Sam');
    const beer = (await p.guest.listBeers()).find((b) => b.id === id);
    expect(beer).toMatchObject({ style: 'IPA', abv: 6.5 });
  });

  test('a beer with no name is refused with a message', async () => {
    expect(beerErrors({ name: '  ', brewery: 'Stoup' })).toContain('Please enter the beer name.');
    await expect(p.guest.addBeer({ name: '', brewery: 'Stoup' }, 'Sam'))
      .rejects.toThrow('Please enter the beer name.');
    expect(await p.guest.listBeers()).toHaveLength(0);
  });

  test('a beer with no brewery is refused with a message', async () => {
    expect(beerErrors({ name: 'Citra IPA', brewery: '' })).toContain('Please enter the brewery.');
    await expect(p.guest.addBeer({ name: 'Citra IPA' }, 'Sam'))
      .rejects.toThrow('Please enter the brewery.');
    expect(await p.guest.listBeers()).toHaveLength(0);
  });

  test('the database itself refuses a beer with no name or no brewery', async () => {
    const t = fs.serverTimestamp();
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'beers'),
      { name: '', brewery: 'Stoup', addedBy: 'Sam', createdAt: t }));
    await assertFails(fs.addDoc(fs.collection(p.guestDb, 'beers'),
      { name: 'Citra IPA', addedBy: 'Sam', createdAt: t }));
  });
});
