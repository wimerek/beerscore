// Card 19: sourced fill-ins for blank beer fields. No database involved: fill-ins never reach Firebase.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyFillIns, fillInErrors, sourceLinksHtml } from '../fillins.js';

const app = readFileSync('app.js', 'utf8');
const rules = readFileSync('firestore.rules', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const src = 'https://untappd.com/b/deep-seek/1';
const file = (beers) => ({ lastRun: null, beers });

describe('AC1: the patch file', () => {
  test('the shipped file is valid', () => {
    expect(fillInErrors(JSON.parse(readFileSync('data/beer-fill-ins.json', 'utf8')))).toEqual([]);
  });
  test('missing fields are simply absent', () => {
    expect(fillInErrors(file({ b1: { ibu: { value: 45, source: src } } }))).toEqual([]);
  });
});

describe('AC2: yours wins', () => {
  const fill = file({ b1: { ibu: { value: 45, source: src }, abv: { value: 6.8, source: src }, flavors: { value: ['citrus'], source: src } } });
  test('fills only blanks', () => {
    const { beer, sources } = applyFillIns({ id: 'b1', name: 'X', abv: 7.1, ibu: null }, fill);
    expect(beer.abv).toBe(7.1);
    expect(beer.ibu).toBe(45);
    expect(beer.flavors).toEqual(['citrus']);
    expect(Object.keys(sources).sort()).toEqual(['flavors', 'ibu']);
  });
  test('a beer with no entry, or full of entered values, comes back unchanged', () => {
    const b = { id: 'b2', ibu: 10 };
    expect(applyFillIns(b, fill).beer).toBe(b);
    expect(applyFillIns({ id: 'b1', abv: 1, ibu: 0, flavors: ['pine'] }, fill).sources).toEqual({});
  });
  test('the edit form is built from what was entered, so saving never copies fill-ins into Firebase', () => {
    expect(app).toContain('beerEditForm(entered)');
  });
});

describe('AC3: display', () => {
  test('a filled-in value gets a source link; nothing filled in leaves nothing behind', () => {
    expect(sourceLinksHtml({ ibu: src })).toContain('href="https://untappd.com/b/deep-seek/1"');
    expect(sourceLinksHtml({ ibu: src })).toContain('untappd.com</a>');
    expect(sourceLinksHtml({})).toBe('');
  });
  test('the app loads the file and tolerates its absence', () => {
    expect(app).toContain('FILL_INS_FILE');
    expect(app).toMatch(/\.catch\(\(\) => \{\}\)/);
  });
});

describe('AC4: kept clean', () => {
  const bad = (entry) => fillInErrors(file({ b1: entry })).length > 0;
  test('refuses values outside the card 15 limits', () => {
    expect(bad({ ibu: { value: 151, source: src } })).toBe(true);
    expect(bad({ ibu: { value: 4.5, source: src } })).toBe(true);
    expect(bad({ abv: { value: 71, source: src } })).toBe(true);
    expect(bad({ flavors: { value: ['nope'], source: src } })).toBe(true);
    expect(bad({ flavors: { value: ['citrus', 'citrus'], source: src } })).toBe(true);
    expect(bad({ flavors: { value: ['citrus', 'pine', 'resin', 'floral', 'herbal', 'crisp', 'berry'], source: src } })).toBe(true);
  });
  test('refuses a missing or non-http source', () => {
    expect(bad({ ibu: { value: 45 } })).toBe(true);
    expect(bad({ ibu: { value: 45, source: 'javascript:alert(1)' } })).toBe(true);
  });
  test('refuses unknown fields and ids that are not beers', () => {
    expect(bad({ rating: { value: 9, source: src } })).toBe(true);
    expect(fillInErrors(file({ ghost: { ibu: { value: 5, source: src } } }), new Set(['b1']))).toEqual(['ghost: not a beer.']);
  });
  test('a bad entry in the file is ignored by the app instead of shown', () => {
    expect(applyFillIns({ id: 'b1' }, file({ b1: { ibu: { value: 999, source: src } } })).beer.ibu).toBeUndefined();
  });
});

describe('AC5: no rules change, new files cached, App v18', () => {
  test('rules do not mention fill-ins', () => { expect(rules).not.toMatch(/fill/i); });
  test('service worker and version', () => {
    expect(sw).toContain("'./fillins.js', './data/beer-fill-ins.json'");
    expect(sw).toContain("const CACHE = 'beerscore-v18'");
    expect(app).toContain("const APP_VERSION = 'v18'");
  });
});
