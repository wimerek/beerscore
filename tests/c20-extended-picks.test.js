// Card 20: extended picks ("More to try") on the Hunt List brewery cards. Pure checks, no database.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { EXTENDED_REASONS, HUNT_FILE, extendedChips, extendedErrors, extendedFor, huntErrors } from '../hunt.js';

const app = readFileSync('app.js', 'utf8');
const css = readFileSync('style.css', 'utf8');
const data = JSON.parse(readFileSync(HUNT_FILE, 'utf8'));
const clone = () => JSON.parse(JSON.stringify(data));
const firstWith = (d) => Object.entries(d.extended_ids).find(([, ids]) => ids.length >= 2);

describe('Card 20 AC1: the data', () => {
  test('the real file has extended picks and passes every check', () => {
    expect(data.extended_beers.length).toBeGreaterThan(0);
    expect(huntErrors(data)).toEqual([]);
  });

  test('a file without extended picks is still good', () => {
    const d = clone(); delete d.extended_beers; delete d.extended_ids;
    expect(huntErrors(d)).toEqual([]);
  });

  test('no pick duplicates a main-list beer, and every pick meets the floors', () => {
    const mainUrls = new Set(data.beers.map((b) => b.source_url));
    const mainIds = new Set(data.beers.map((b) => b.id));
    for (const x of data.extended_beers) {
      expect(mainIds.has(x.id)).toBe(false);
      expect(mainUrls.has(x.source_url)).toBe(false);
      expect(x.untappd_score).toBeGreaterThanOrEqual(3.6);
      expect(x.untappd_count).toBeGreaterThanOrEqual(500);
      expect(Object.keys(EXTENDED_REASONS)).toContain(x.extended_reason);
      if (x.checkins_verified) expect(x.checkins_last_month).toBeGreaterThanOrEqual(3);
    }
  });

  test('at most 10 per brewery and 3 per style family; sampler order is increasing', () => {
    for (const [bid, ids] of Object.entries(data.extended_ids)) {
      expect(ids.length).toBeLessThanOrEqual(10);
      const picks = ids.map((id) => data.extended_beers.find((x) => x.id === id));
      const fam = {};
      for (const x of picks) fam[x.style_family || '(none)'] = (fam[x.style_family || '(none)'] || 0) + 1;
      for (const n of Object.values(fam)) expect(n, bid).toBeLessThanOrEqual(3);
      expect(picks.map((x) => x.sampler_order), bid).toEqual([...picks.map((x) => x.sampler_order)].sort((a, b) => a - b));
    }
  });

  test('bad extended data is refused, with a readable line', () => {
    const [bid] = firstWith(data);
    const breakIt = (fn) => { const d = clone(); fn(d); return huntErrors(d).join('\n'); };
    const firstId = data.extended_ids[bid][0];
    const pick = (d, id = firstId) => d.extended_beers.find((x) => x.id === id);
    expect(breakIt((d) => { pick(d).id = d.beers[0].id; d.extended_ids[bid][0] = d.beers[0].id; })).toMatch(/same id as a main-list beer/);
    expect(breakIt((d) => { pick(d).source_url = d.beers.find((b) => b.brewery_id === bid).source_url; })).toMatch(/already a main-list beer/);
    expect(breakIt((d) => { pick(d).brewery_id = 'nowhere'; })).toMatch(/missing brewery "nowhere"/);
    expect(breakIt((d) => { pick(d).untappd_score = 3.5; })).toMatch(/under the 3.6 Untappd floor/);
    expect(breakIt((d) => { pick(d).untappd_count = 499; })).toMatch(/under the 500-ratings floor/);
    expect(breakIt((d) => { pick(d).extended_reason = 'vibes'; })).toMatch(/reason "vibes"/);
    expect(breakIt((d) => { pick(d).availability = 'sometimes'; })).toMatch(/availability "sometimes"/);
    expect(breakIt((d) => { pick(d).checkins_verified = true; pick(d).checkins_last_month = 2; })).toMatch(/fewer than 3 check-ins/);
    expect(breakIt((d) => { pick(d).checkins_verified = false; pick(d).checkins_last_month = 5; })).toMatch(/unverified, so it can't carry a check-in count/);
    expect(breakIt((d) => { d.extended_ids[bid].reverse(); })).toMatch(/out of sampler order/);
    expect(breakIt((d) => { d.extended_ids[bid].push(d.extended_ids[bid][0]); })).toMatch(/listed twice/);
    expect(breakIt((d) => { d.extended_ids[bid].pop(); })).toMatch(/isn't listed in extended_ids/);
    expect(breakIt((d) => { d.extended_ids.nowhere = []; })).toMatch(/missing brewery "nowhere"/);
    expect(extendedErrors({ breweries: [], beers: [], extended_beers: 'x', extended_ids: {} }, new Set(), new Set())).toHaveLength(1);
  });

  test('more than 10 picks, or more than 3 in one style family, is refused', () => {
    const d = clone();
    const bid = 'fremont';
    d.extended_ids[bid] = [];
    d.extended_beers = d.extended_beers.filter((x) => x.brewery_id !== bid);
    for (let i = 1; i <= 11; i++) {
      d.extended_beers.push({ id: `fremont-t${i}`, name: `T${i}`, brewery_id: bid, style_family: 'IPA', untappd_score: 3.9, untappd_count: 900, extended_reason: 'crowd_favorite', checkins_verified: false, sampler_order: i, source_url: `https://untappd.com/b/t${i}/${i}` });
      d.extended_ids[bid].push(`fremont-t${i}`);
    }
    const msg = huntErrors(d).join('\n');
    expect(msg).toMatch(/has 11 extended picks/);
    expect(msg).toMatch(/more than 3 extended picks in IPA/);
  });
});

describe('Card 20 AC2: the card', () => {
  const [bid] = firstWith(data);
  const hasMain = data.beers.some((b) => b.brewery_id === bid && b.list === 'flagship');

  test('extendedFor returns the picks in sampler order on the Main list', () => {
    const picks = extendedFor(data, 'flagship', bid);
    expect(picks.map((x) => x.id)).toEqual(data.extended_ids[bid]);
    expect(extendedFor(data, 'flagship', 'nowhere')).toEqual([]);
    expect(extendedFor({ ...data, extended_ids: {} }, 'flagship', bid)).toEqual([]);
  });

  test('Specialty shows picks only for breweries with no Main list beer, so nothing shows twice', () => {
    for (const [id, ids] of Object.entries(data.extended_ids)) {
      const main = data.beers.some((b) => b.brewery_id === id && b.list === 'flagship');
      expect(extendedFor(data, 'specialty', id).length, id).toBe(main ? 0 : ids.length);
    }
    expect(hasMain).toBeTypeOf('boolean');
  });

  test('chips: reason, availability, and "Not checked" only when unverified', () => {
    expect(extendedChips({ extended_reason: 'core', availability: 'year-round', checkins_verified: true })).toEqual(['Core beer', 'Year-round']);
    expect(extendedChips({ extended_reason: 'top_rated', availability: null, checkins_verified: false })).toEqual(['Top rated', 'Not checked']);
    expect(extendedChips({ extended_reason: 'vibes' })).toEqual([]);
    expect(extendedChips(null)).toEqual([]);
  });

  test('the brewery card renders a divider and the picks after the main beers', () => {
    expect(app).toContain("extendedFor(hunt.data, state.huntList, brewery.id)");
    const start = app.indexOf('<ul>${beers.map((x) =>');
    expect(start).toBeGreaterThan(0);
    expect(app.slice(start, start + 500)).toContain('moreToTryHtml(');
    expect(app).toContain('More to try <span class="muted">· light to dark</span>');
    expect(css).toMatch(/\.hunt-more \{[^}]*border-top: 2px dashed/);
  });
});

describe('Card 20 AC3: links', () => {
  test('extended picks link out over https, in a new tab, and are never marked tried', () => {
    expect(app).toContain('target="_blank" rel="noopener noreferrer"');
    expect(app).toMatch(/\/\^https:\\\/\\\/\/\.test\(x\.source_url\)/);
    for (const x of data.extended_beers) expect(x.source_url).toMatch(/^https:\/\//);
    const fn = app.slice(app.indexOf('function moreToTryHtml'), app.indexOf('// AC3: the list, by brewery'));
    expect(fn).not.toContain('hadIt');
  });
});

describe('Card 20 AC4: small', () => {
  test('rows are at least 52px tall and chips reuse .tag', () => {
    expect(css).toMatch(/\.hunt-more li a, \.hunt-more-row \{[^}]*min-height: 52px/);
    expect(app).toContain('<span class="tag">${esc(c)}</span>');
  });
});

describe('Card 20: light-to-dark sampler order', () => {
  const byId = new Map(data.extended_beers.map((x) => [x.id, x]));
  const names = (bid) => (data.extended_ids[bid] || []).map((id) => byId.get(id).name);

  test("Fremont: Summer Ale comes before its IPAs", () => {
    const list = names('fremont');
    const summer = list.indexOf('Summer Ale');
    expect(summer).toBeGreaterThanOrEqual(0);
    for (const ipa of ['Head Full of Dynomite', 'Head Full of Fresh Hops', 'Interurban IPA']) {
      expect(list.indexOf(ipa), ipa).toBeGreaterThan(summer);
    }
  });

  test('every brewery: extended_ids never goes from darker to lighter, and unknown colors are last', () => {
    for (const [bid, ids] of Object.entries(data.extended_ids)) {
      let prev = null;
      let unknownSeen = false;
      for (const id of ids) {
        const srm = byId.get(id).sampler_srm;
        if (srm == null) { unknownSeen = true; continue; }
        expect(unknownSeen, `${bid}: ${id} has a color but comes after a pick with unknown color`).toBe(false);
        if (prev != null) expect(srm, `${bid}: ${id} (${srm}) is lighter than the pick before it (${prev})`).toBeGreaterThanOrEqual(prev);
        prev = srm;
      }
    }
  });
});
