// Card 03, AC3: sort and chip choices stick on this phone.
import { describe, expect, test } from 'vitest';
import { loadPrefs, savePrefs } from '../listing.js';

function fakeStorage() {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
}

describe('Card 03 AC3: choices stick', () => {
  test('defaults are Score and All', () => {
    expect(loadPrefs(fakeStorage())).toEqual({ sort: 'score', chip: 'all', who: 'all' });
  });
  test('a saved choice comes back after reopening', () => {
    const s = fakeStorage();
    savePrefs(s, { sort: 'name', chip: 'hidden', who: 'all' });
    expect(loadPrefs(s)).toEqual({ sort: 'name', chip: 'hidden', who: 'all' });
  });
  test('the search text is not saved', () => {
    const s = fakeStorage();
    savePrefs(s, { sort: 'newest', chip: 'all', query: 'stoup' });
    expect(JSON.parse(s.getItem('listPrefs'))).toEqual({ sort: 'newest', chip: 'all', who: 'all' });
  });
  test('junk or blocked storage falls back to defaults', () => {
    const s = fakeStorage();
    s.setItem('listPrefs', '{not json');
    expect(loadPrefs(s)).toEqual({ sort: 'score', chip: 'all', who: 'all' });
    s.setItem('listPrefs', JSON.stringify({ sort: 'bogus', chip: 'nope' }));
    expect(loadPrefs(s)).toEqual({ sort: 'score', chip: 'all', who: 'all' });
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadPrefs(blocked)).toEqual({ sort: 'score', chip: 'all', who: 'all' });
    expect(() => savePrefs(blocked, { sort: 'name', chip: 'all', who: 'all' })).not.toThrow();
  });
});
