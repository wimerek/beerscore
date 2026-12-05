// Card 16: the Hunt List. Pure helpers (no Firebase, no DOM), shared by the app and the tests.
// The list itself is data/hunt-list.json (from Grok, merged by Derek). Beerscore never writes it.
import { breweryKey } from './geo.js';
import { FLAVORS, cleanFlavors } from './flavors.js';

export const HUNT_FILE = 'data/hunt-list.json';
export const LISTS = { flagship: 'Main list', specialty: 'Specialty' };
const STATES = ['WA', 'OR', 'ID'];
const FAMILY_ROLES = ['derek', 'drew'];

const blank = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/** AC1: everything wrong with the file, as readable lines. An empty list means it's good. */
export function huntErrors(data) {
  const errors = [];
  if (!data || !Array.isArray(data.breweries) || !Array.isArray(data.beers)) return ['The file needs a breweries list and a beers list.'];
  const breweryIds = new Set();
  for (const b of data.breweries) {
    if (!b?.id || typeof b.id !== 'string') { errors.push('A brewery has no id.'); continue; }
    if (breweryIds.has(b.id)) errors.push(`Brewery id "${b.id}" is used twice.`);
    breweryIds.add(b.id);
    if (blank(b.name)) errors.push(`Brewery "${b.id}" has no name.`);
    if (!STATES.includes(b.state)) errors.push(`Brewery "${b.id}" has state "${b.state}" (must be WA, OR or ID).`);
    if (!blank(b.lat) && !(typeof b.lat === 'number' && b.lat >= -90 && b.lat <= 90)) errors.push(`Brewery "${b.id}" has a bad latitude.`);
    if (!blank(b.lng) && !(typeof b.lng === 'number' && b.lng >= -180 && b.lng <= 180)) errors.push(`Brewery "${b.id}" has a bad longitude.`);
  }
  const beerIds = new Set();
  for (const x of data.beers) {
    if (!x?.id || typeof x.id !== 'string') { errors.push('A beer has no id.'); continue; }
    if (beerIds.has(x.id)) errors.push(`Beer id "${x.id}" is used twice.`);
    beerIds.add(x.id);
  }
  for (const x of data.beers) {
    if (!x?.id) continue;
    if (blank(x.name)) errors.push(`Beer "${x.id}" has no name.`);
    if (!breweryIds.has(x.brewery_id)) errors.push(`Beer "${x.id}" points to a missing brewery "${x.brewery_id}".`);
    if (!Object.hasOwn(LISTS, String(x.list))) errors.push(`Beer "${x.id}" has list "${x.list}" (must be flagship or specialty).`);
    if (typeof x.rank !== 'number') errors.push(`Beer "${x.id}" has no rank.`);
    for (const s of x.similar || []) if (!beerIds.has(s)) errors.push(`Beer "${x.id}" lists a missing similar beer "${s}".`);
    if (!blank(x.step_up) && !beerIds.has(x.step_up)) errors.push(`Beer "${x.id}" has a missing step-up beer "${x.step_up}".`);
    for (const a of x.awards || []) if (!a || (a.medal != null && typeof a.medal !== 'string')) errors.push(`Beer "${x.id}" has an award that isn't readable.`);
    for (const t of x.flavor_tags || []) if (!FLAVORS.includes(t)) errors.push(`Beer "${x.id}" has flavor "${t}", which isn't in the word list.`);
  }
  return errors;
}

/** Breweries by id. */
export function breweryMap(data) {
  return new Map((data?.breweries || []).map((b) => [b.id, b]));
}

/** One list's beers in rank order. */
export function beersIn(data, list) {
  return (data?.beers || []).filter((x) => x.list === list).sort((a, b) => a.rank - b.rank);
}

/** Two letters for a brewery with no logo: "Block 15 Brewing Company" -> "B1", "pFriem Family Brewers" -> "PF". */
const FILLER = new Set(['the', 'brewing', 'brewery', 'brewers', 'company', 'co', 'beer', 'brews', 'fermentation', 'project', 'family', 'and', '&']);
export function initials(name) {
  const words = String(name || '').split(/\s+/).filter(Boolean);
  const keep = words.filter((w) => !FILLER.has(w.toLowerCase().replace(/[^a-z&]/g, '')));
  const use = (keep.length ? keep : words).slice(0, 2);
  const letters = use.length === 1 ? use[0].replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) : use.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')[0] || '').join('');
  return letters.toUpperCase() || '?';
}

/** The Beerscore beer that stands for a Hunt List beer: same huntId, or else the same name and brewery. */
export function matchBeer(beers, huntBeer, brewery) {
  const byId = (beers || []).find((b) => b.huntId === huntBeer.id);
  if (byId) return byId;
  const name = breweryKey(huntBeer.name);
  const brew = breweryKey(brewery?.name);
  return (beers || []).find((b) => breweryKey(b.name) === name && breweryKey(b.brewery) === brew) || null;
}

/**
 * AC6: Hunt List ids that count as tried. A beer is tried when its Beerscore beer has a rating
 * from Derek or Drew. Guest ratings never count.
 */
export function triedIds(data, beers, ratings) {
  const rated = new Set((ratings || []).filter((r) => FAMILY_ROLES.includes(r.role)).map((r) => r.beerId));
  const brews = breweryMap(data);
  const tried = new Set();
  for (const x of data?.beers || []) {
    const match = matchBeer(beers, x, brews.get(x.brewery_id));
    if (match && rated.has(match.id)) tried.add(x.id);
  }
  return tried;
}

/** Search across beer, brewery, city and style. */
export function matchesQuery(x, brewery, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return [x.name, x.style, brewery?.name, brewery?.city].some((s) => String(s || '').toLowerCase().includes(q));
}

/** By beer (List C): one list in rank order, searched. */
export function byBeer(data, list, query) {
  const brews = breweryMap(data);
  // A beer whose brewery is missing is skipped (the file test catches it before merging).
  return beersIn(data, list).filter((x) => brews.has(x.brewery_id) && matchesQuery(x, brews.get(x.brewery_id), query))
    .map((x) => ({ beer: x, brewery: brews.get(x.brewery_id) }));
}

/** By brewery (List A): breweries A to Z, each with its beers from this list in rank order. */
export function byBrewery(data, list, query) {
  const groups = new Map();
  for (const { beer, brewery } of byBeer(data, list, query)) {
    if (!groups.has(brewery.id)) groups.set(brewery.id, { brewery, beers: [] });
    groups.get(brewery.id).beers.push(beer);
  }
  return [...groups.values()].sort((a, b) => a.brewery.name.localeCompare(b.brewery.name, undefined, { sensitivity: 'base' }));
}

/** AC2: one map cap per located brewery with beers on this list. */
export function mapCaps(data, list, tried) {
  return byBrewery(data, list, '')
    .filter((g) => typeof g.brewery.lat === 'number' && typeof g.brewery.lng === 'number')
    .map((g) => ({ ...g, tried: g.beers.some((x) => tried.has(x.id)) }));
}

/** "Seattle, WA". */
export function placeOf(brewery) {
  return [brewery?.city, brewery?.state].filter((s) => !blank(s)).join(', ');
}

const MONTHS = { annual: 'Annual release', 'one-off': 'One-off release', 'taproom-only': 'Taproom only' };

/**
 * AC5: what the beer page shows. Every blank field is simply left out:
 * facts with no value, an empty awards list, no release info, no similar or step-up beers.
 */
export function beerPage(data, id) {
  const x = (data?.beers || []).find((b) => b.id === id);
  if (!x) return null;
  const brews = breweryMap(data);
  const byId = new Map(data.beers.map((b) => [b.id, b]));
  const brewery = brews.get(x.brewery_id) || null;
  const facts = [
    ['Style', x.style],
    ['ABV', blank(x.abv) ? null : `${x.abv}%`],
    ['IBU', blank(x.ibu) ? null : String(x.ibu)],
    ['Untappd', blank(x.untappd_score) ? null : `${x.untappd_score}${blank(x.untappd_count) ? '' : ` · ${Number(x.untappd_count).toLocaleString('en-US')} ratings`}`],
    ['BeerAdvocate', blank(x.ba_score) ? null : `${x.ba_score}${blank(x.ba_count) ? '' : ` · ${Number(x.ba_count).toLocaleString('en-US')} ratings`}`],
  ].filter(([, v]) => !blank(v));
  const awards = (x.awards || []).filter((a) => a && (a.competition || a.medal))
    .map((a) => [typeof a.medal === 'string' && a.medal ? a.medal[0].toUpperCase() + a.medal.slice(1) : null, a.competition, a.year].filter((v) => !blank(v)).join(', '));
  let release = null;
  if (x.list === 'specialty' && (x.release_type || x.release_month || x.any_variant_counts)) {
    const main = [MONTHS[x.release_type] || null, x.release_month || null].filter(Boolean).join(', ');
    release = { main: main || null, variants: x.any_variant_counts ? 'Any year or variant counts' : null };
  }
  const ref = (bid) => {
    const b = byId.get(bid);
    return b ? { id: b.id, name: b.name, brewery: brews.get(b.brewery_id) || null } : null;
  };
  return {
    beer: x,
    brewery,
    listLabel: LISTS[x.list],
    flavors: (x.flavor_tags || []).filter((t) => FLAVORS.includes(t)),
    description: blank(x.description) ? null : x.description,
    facts,
    awards,
    release,
    similar: (x.similar || []).map(ref).filter(Boolean),
    stepUp: blank(x.step_up) ? null : ref(x.step_up),
    links: [
      ['Brewery site', brewery?.website],
      [/^https:\/\/(www\.)?untappd\.com\//.test(x.source_url || '') ? 'Untappd' : 'Source', x.source_url],
      ['Untappd', /^https:\/\/(www\.)?untappd\.com\//.test(x.source_url || '') ? null : brewery?.untappd_url],
    ].filter(([, href]) => typeof href === 'string' && /^https:\/\//.test(href)),
  };
}

/** AC6: a new Beerscore beer filled in from a Hunt List beer (the add form's fields plus huntId). */
export function beerFromHunt(x, brewery) {
  const out = { name: x.name, brewery: brewery?.name || '', huntId: x.id, flavors: cleanFlavors(x.flavor_tags) };
  if (!blank(x.style)) out.style = String(x.style).slice(0, 80);
  if (!blank(x.abv)) out.abv = x.abv;
  if (Number.isInteger(x.ibu) && x.ibu >= 0 && x.ibu <= 150) out.ibu = x.ibu;
  return out;
}

/** AC6: the Beerscore brewery location saved from the list, when Beerscore has none yet. */
export function breweryFromHunt(brewery) {
  if (typeof brewery?.lat !== 'number' || typeof brewery?.lng !== 'number') return null;
  return { name: brewery.name, lat: brewery.lat, lng: brewery.lng, place: placeOf(brewery).slice(0, 120), precision: 'point', source: 'huntlist' };
}

/** Which Hunt List screen an address means: #hunt (map), #hunt/list, #hunt/beer/<id>. */
export function huntRoute(hash) {
  const h = hash || '';
  if (h === '#hunt' || h === '#hunt/map') return { view: 'map' };
  if (h === '#hunt/list') return { view: 'list' };
  const m = h.match(/^#hunt\/beer\/(.+)$/);
  if (m) {
    try { return { view: 'beer', id: decodeURIComponent(m[1]) }; } catch { return { view: 'beer', id: '' }; } // a garbled address shows "not on the list"
  }
  return null;
}

/** Logos only load from https addresses; anything else falls back to initials. */
export function logoUrl(brewery) {
  return typeof brewery?.logo === 'string' && /^https:\/\//.test(brewery.logo) ? brewery.logo : null;
}

/** Remembered Hunt List choices (which list, list order). Bad values fall back to defaults. */
export function loadHuntPrefs(storage) {
  try {
    const saved = JSON.parse(storage.getItem('huntPrefs') || '{}');
    return {
      huntList: Object.hasOwn(LISTS, saved.huntList) ? saved.huntList : 'flagship',
      huntOrder: saved.huntOrder === 'beer' ? 'beer' : 'brewery',
    };
  } catch {
    return { huntList: 'flagship', huntOrder: 'brewery' };
  }
}

export function saveHuntPrefs(storage, { huntList, huntOrder }) {
  try { storage.setItem('huntPrefs', JSON.stringify({ huntList, huntOrder })); } catch { /* private mode: fine */ }
}
