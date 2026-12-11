// Card 16: the Hunt List. Pure helpers (no Firebase, no DOM), shared by the app and the tests.
// The list itself is data/hunt-list.json (from Grok, merged by Derek). Beerscore never writes it.
import { breweryKey } from './geo.js';
import { FLAVORS, cleanFlavors } from './flavors.js';

export const HUNT_FILE = 'data/hunt-list.json';
export const LISTS = { flagship: 'Main list', specialty: 'Specialty' };
export const EXTENDED_REASONS = { core: 'Core beer', new: 'New', top_rated: 'Top rated', style_gap: 'Different style', crowd_favorite: 'Crowd favorite' };
export const EXTENDED_AVAILABILITY = { 'year-round': 'Year-round', seasonal: 'Seasonal', annual: 'Annual', limited: 'Limited' };
export const EXTENDED_MAX = 10;        // picks per brewery
export const EXTENDED_FAMILY_MAX = 3;  // picks per style family per brewery
export const EXTENDED_MIN_SCORE = 3.6;
export const EXTENDED_MIN_RATINGS = 500;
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
  return errors.concat(extendedErrors(data, breweryIds, beerIds));
}

/**
 * Extended picks (extended_beers + extended_ids): everything wrong with them, as readable lines.
 * Both keys are optional, so a file without them is still good.
 */
export function extendedErrors(data, breweryIds, beerIds) {
  if (data.extended_beers == null && data.extended_ids == null) return [];
  const errors = [];
  if (!Array.isArray(data.extended_beers) || !data.extended_ids || typeof data.extended_ids !== 'object' || Array.isArray(data.extended_ids)) {
    return ['Extended picks need an extended_beers list and an extended_ids object.'];
  }
  const mainUrls = new Set(data.beers.map((b) => b.source_url).filter(Boolean));
  const ext = new Map();
  for (const x of data.extended_beers) {
    if (!x?.id || typeof x.id !== 'string') { errors.push('An extended pick has no id.'); continue; }
    if (ext.has(x.id)) errors.push(`Extended pick id "${x.id}" is used twice.`);
    if (beerIds.has(x.id)) errors.push(`Extended pick "${x.id}" has the same id as a main-list beer.`);
    ext.set(x.id, x);
    if (blank(x.name)) errors.push(`Extended pick "${x.id}" has no name.`);
    if (!breweryIds.has(x.brewery_id)) errors.push(`Extended pick "${x.id}" points to a missing brewery "${x.brewery_id}".`);
    if (x.source_url && mainUrls.has(x.source_url)) errors.push(`Extended pick "${x.id}" is already a main-list beer (same Untappd page).`);
    if (!Object.hasOwn(EXTENDED_REASONS, String(x.extended_reason))) errors.push(`Extended pick "${x.id}" has reason "${x.extended_reason}".`);
    if (!blank(x.availability) && !Object.hasOwn(EXTENDED_AVAILABILITY, String(x.availability))) errors.push(`Extended pick "${x.id}" has availability "${x.availability}".`);
    if (typeof x.untappd_score !== 'number' || x.untappd_score < EXTENDED_MIN_SCORE) errors.push(`Extended pick "${x.id}" is under the ${EXTENDED_MIN_SCORE} Untappd floor.`);
    if (typeof x.untappd_count !== 'number' || x.untappd_count < EXTENDED_MIN_RATINGS) errors.push(`Extended pick "${x.id}" is under the ${EXTENDED_MIN_RATINGS}-ratings floor.`);
    if (x.checkins_verified !== true && x.checkins_verified !== false) errors.push(`Extended pick "${x.id}" must say whether its check-ins were verified.`);
    if (x.checkins_verified === true && !(typeof x.checkins_last_month === 'number' && x.checkins_last_month >= 3)) errors.push(`Extended pick "${x.id}" is marked verified but has fewer than 3 check-ins last month.`);
    if (x.checkins_verified === false && !blank(x.checkins_last_month)) errors.push(`Extended pick "${x.id}" is unverified, so it can't carry a check-in count.`);
  }
  const used = new Set();
  for (const [bid, ids] of Object.entries(data.extended_ids)) {
    if (!breweryIds.has(bid)) { errors.push(`extended_ids has a missing brewery "${bid}".`); continue; }
    if (!Array.isArray(ids)) { errors.push(`extended_ids for "${bid}" must be a list.`); continue; }
    if (ids.length > EXTENDED_MAX) errors.push(`"${bid}" has ${ids.length} extended picks (the most is ${EXTENDED_MAX}).`);
    const fams = {};
    let last = 0;
    for (const id of ids) {
      const x = ext.get(id);
      if (!x) { errors.push(`extended_ids for "${bid}" lists a missing pick "${id}".`); continue; }
      if (used.has(id)) errors.push(`Extended pick "${id}" is listed twice.`);
      used.add(id);
      if (x.brewery_id !== bid) errors.push(`Extended pick "${id}" is listed under "${bid}" but belongs to "${x.brewery_id}".`);
      if (!(typeof x.sampler_order === 'number' && x.sampler_order > last)) errors.push(`Extended pick "${id}" is out of sampler order.`);
      last = typeof x.sampler_order === 'number' ? x.sampler_order : last;
      const f = x.style_family || '(none)';
      fams[f] = (fams[f] || 0) + 1;
      if (fams[f] === EXTENDED_FAMILY_MAX + 1) errors.push(`"${bid}" has more than ${EXTENDED_FAMILY_MAX} extended picks in ${f}.`);
    }
  }
  for (const id of ext.keys()) if (!used.has(id)) errors.push(`Extended pick "${id}" isn't listed in extended_ids.`);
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

// Card 20: name first, brewery second. Words that hand-typed names often drop or add.
const NAME_FILLER = new Set(['ipa', 'india', 'pale', 'ale']);
const BREWERY_FILLER = new Set(['brewing', 'brewery', 'brewers', 'brewer', 'company', 'co', 'beer', 'brews', 'the']);
const stripWords = (name, filler) => breweryKey(name).split('-').filter((w) => w && !filler.has(w)).join('-');
const nameCore = (name) => stripWords(name, NAME_FILLER);
const breweryCore = (name) => stripWords(name, BREWERY_FILLER);
const sameBrewery = (a, b) => {
  const x = breweryCore(a);
  const y = breweryCore(b);
  return !!x && !!y && (x === y || x.startsWith(`${y}-`) || y.startsWith(`${x}-`));
};

/**
 * The Hunt List beer a Beerscore beer stands for, or null. In order: its huntId; the same name and brewery;
 * the same name with a brewery that is spelled loosely alike; the same name alone, but only when exactly one
 * Hunt List beer has that name (so "IPA" or "Pilsner" never link by name alone). "Same name" ignores IPA / India Pale Ale / Ale.
 */
export function huntMatchFor(beer, data) {
  const list = data?.beers || [];
  if (beer?.huntId) { const hit = list.find((x) => x.id === beer.huntId); if (hit) return hit; }
  const full = breweryKey(beer?.name);
  const core = nameCore(beer?.name);
  if (!full) return null;
  const brews = breweryMap(data);
  const nameOf = (x) => brews.get(x.brewery_id)?.name;
  const exact = list.find((x) => breweryKey(x.name) === full && breweryKey(nameOf(x)) === breweryKey(beer.brewery));
  if (exact) return exact;
  if (!core) return null;
  const sameName = list.filter((x) => nameCore(x.name) === core);
  const withBrewery = sameName.filter((x) => sameBrewery(nameOf(x), beer.brewery));
  if (withBrewery.length === 1) return withBrewery[0];
  if (sameName.length === 1 && !withBrewery.length) return sameName[0];
  return null;
}

/** The Beerscore beer that stands for a Hunt List beer (see huntMatchFor). Pass `data` for the looser matching. */
export function matchBeer(beers, huntBeer, brewery, data) {
  const byId = (beers || []).find((b) => b.huntId === huntBeer.id);
  if (byId) return byId;
  if (data) return (beers || []).find((b) => !b.huntId && huntMatchFor(b, data)?.id === huntBeer.id) || null;
  const name = breweryKey(huntBeer.name);
  const brew = breweryKey(brewery?.name);
  return (beers || []).find((b) => breweryKey(b.name) === name && breweryKey(b.brewery) === brew) || null;
}

/** Card 20: a beer with its blank style, ABV, IBU and flavors filled from its Hunt List beer. Entered values always win. */
export function applyHuntFill(beer, data) {
  const x = huntMatchFor(beer, data);
  if (!x) return beer;
  const fill = beerFromHunt(x, null);
  const out = { ...beer };
  for (const f of ['style', 'abv', 'ibu', 'flavors']) if (blank(beer[f]) && !blank(fill[f])) out[f] = fill[f];
  return out;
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
    const match = matchBeer(beers, x, brews.get(x.brewery_id), data);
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

/**
 * The extended picks ("More to try") for one brewery card, in sampler order (light to dark).
 * They show under the Main list, and under Specialty only for a brewery with no Main list beer,
 * so every brewery shows its picks exactly once.
 */
export function extendedFor(data, list, breweryId) {
  const ids = data?.extended_ids?.[breweryId];
  if (!Array.isArray(ids) || !ids.length) return [];
  const hasMain = (data.beers || []).some((b) => b.brewery_id === breweryId && b.list === 'flagship');
  if (list !== 'flagship' && !(list === 'specialty' && !hasMain)) return [];
  const byId = new Map((data.extended_beers || []).map((x) => [x.id, x]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

/** The small chips on an extended pick: why it's there, when you can get it, and a note when its activity wasn't checked. */
export function extendedChips(x) {
  const chips = [];
  if (EXTENDED_REASONS[x?.extended_reason]) chips.push(EXTENDED_REASONS[x.extended_reason]);
  if (EXTENDED_AVAILABILITY[x?.availability]) chips.push(EXTENDED_AVAILABILITY[x.availability]);
  if (x && x.checkins_verified === false) chips.push('Not checked');
  return chips;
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
