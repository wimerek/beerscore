// Card 03: sorting, filtering, and remembered list choices. Pure functions, shared by the app and tests.
import { isRevealed, listScore } from './scoring.js';

export const SORTS = { score: 'Score', newest: 'Newest', name: 'Name A–Z' };
export const CHIPS = { all: 'All', revealed: 'Revealed', hidden: 'Hidden', unrated: 'Not rated by me' };
// Card 20: whose ratings the list shows. "Family" is Derek, Drew and guests together.
export const WHO = { all: 'Everyone', derek: "Derek's", drew: "Drew's", family: 'Family + guests' };
const DEFAULT_PREFS = { sort: 'score', chip: 'all', who: 'all' };

/** The ratings that count for a `who` choice. */
export function ratingsForWho(ratings, who) {
  if (who === 'derek' || who === 'drew') return ratings.filter((r) => r.role === who);
  if (who === 'family') return ratings.filter((r) => ['derek', 'drew', 'guest'].includes(r.role));
  return ratings;
}

function millis(t) {
  if (t == null) return 0;
  if (typeof t === 'number') return t;
  return typeof t.toMillis === 'function' ? t.toMillis() : 0;
}

function ratingsOf(beer, ratings) {
  return ratings.filter((r) => r.beerId === beer.id);
}

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** Returns a new array of beers in the chosen order. */
export function sortBeers(beers, ratings, sort, who = 'all') {
  const list = [...beers];
  if (sort === 'name') return list.sort(byName);
  if (sort === 'newest') return list.sort((a, b) => millis(b.createdAt) - millis(a.createdAt) || byName(a, b));
  // Score: revealed beers by combined score (high first), then hidden, then unrated.
  const rank = (beer) => {
    const s = listScore(beer, ratingsForWho(ratingsOf(beer, ratings), who));
    if (typeof s === 'number') return { group: 0, score: s };
    if (s === 'hidden') return { group: 1, score: 0 };
    return { group: 2, score: 0 };
  };
  return list
    .map((beer) => ({ beer, ...rank(beer) }))
    .sort((a, b) => a.group - b.group || b.score - a.score || byName(a.beer, b.beer))
    .map((x) => x.beer);
}

/**
 * Filters beers by search text and chip. `ratedByMe(beer, beerRatings)` says
 * whether the current viewer has rated that beer.
 */
export function filterBeers(beers, ratings, { query = '', chip = 'all', who = 'all' }, ratedByMe) {
  const q = query.trim().toLowerCase();
  return beers.filter((beer) => {
    if (q && !`${beer.name} ${beer.brewery}`.toLowerCase().includes(q)) return false;
    if (who !== 'all' && !ratingsForWho(ratingsOf(beer, ratings), who).length) return false;
    if (chip === 'revealed') return isRevealed(beer);
    if (chip === 'hidden') return !isRevealed(beer);
    if (chip === 'unrated') return !ratedByMe(beer, ratingsOf(beer, ratings));
    return true;
  });
}

/** Reads the saved sort and chip. `storage` is localStorage or a stand-in. */
export function loadPrefs(storage) {
  try {
    const saved = JSON.parse(storage.getItem('listPrefs') || '{}');
    return {
      sort: saved.sort in SORTS ? saved.sort : DEFAULT_PREFS.sort,
      chip: saved.chip in CHIPS ? saved.chip : DEFAULT_PREFS.chip,
      who: saved.who in WHO ? saved.who : DEFAULT_PREFS.who,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(storage, { sort, chip, who = 'all' }) {
  try { storage.setItem('listPrefs', JSON.stringify({ sort, chip, who })); } catch { /* private mode: fine */ }
}
