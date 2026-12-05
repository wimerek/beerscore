// Pure scoring and validation rules for Beerscore (card 01, AC1–AC3).
import { flavorErrors, ibuErrors } from './flavors.js';
// No Firebase here, so the same code runs in the app and in the tests.

export const WEIGHTS = { taste: 4, can: 3, after: 2, smell: 1 };
export const CATEGORIES = Object.keys(WEIGHTS);
export const CATEGORY_LABELS = {
  taste: 'Taste',
  can: 'Can design',
  after: 'Aftertaste',
  smell: 'Smell',
};
export const FAMILY_ROLES = ['derek', 'drew'];

// Every allowed score: 1, 1.5, 2, ... 10.
export const SCORE_STEPS = Array.from({ length: 19 }, (_, i) => 1 + i / 2);

/** Returns an error message for a bad score, or null if it's a valid half step from 1 to 10. */
export function scoreError(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Score must be a number.';
  if (value < 1 || value > 10) return 'Score must be from 1 to 10.';
  if (!Number.isInteger(value * 2)) return 'Score must be a whole or half number.';
  return null;
}

/** Weighted total out of 100: taste×4 + can×3 + aftertaste×2 + smell×1. Throws on a bad score. */
export function computeTotal(scores) {
  let total = 0;
  for (const cat of CATEGORIES) {
    const err = scoreError(scores?.[cat]);
    if (err) throw new Error(`${CATEGORY_LABELS[cat]}: ${err}`);
    total += scores[cat] * WEIGHTS[cat];
  }
  return total;
}

/** Checks a new beer. Returns a list of messages; empty means it's fine. */
export function beerErrors(beer) {
  const errors = [];
  if (!isNonEmpty(beer?.name)) errors.push('Please enter the beer name.');
  if (!isNonEmpty(beer?.brewery)) errors.push('Please enter the brewery.');
  for (const [k, label] of [['name', 'Name'], ['brewery', 'Brewery'], ['style', 'Style']]) {
    if (typeof beer?.[k] === 'string' && beer[k].trim().length > 80) errors.push(`${label} must be 80 characters or fewer.`);
  }
  if (beer?.abv != null && beer.abv !== '') {
    const abv = Number(beer.abv);
    if (!Number.isFinite(abv) || abv < 0 || abv > 100) errors.push('ABV must be between 0 and 100.');
  }
  errors.push(...ibuErrors(beer?.ibu), ...flavorErrors(beer?.flavors));
  return errors;
}

function isNonEmpty(s) {
  return typeof s === 'string' && s.trim().length > 0;
}

function timeOf(rating) {
  const t = rating.createdAt;
  if (t == null) return 0;
  if (typeof t === 'number') return t;
  if (typeof t.toMillis === 'function') return t.toMillis();
  return 0;
}

function average(nums) {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/** Each family member's latest total for one beer. */
export function latestFamilyTotals(ratings) {
  const latest = {};
  for (const r of ratings) {
    if (!FAMILY_ROLES.includes(r.role)) continue;
    if (!latest[r.role] || timeOf(r) >= timeOf(latest[r.role])) latest[r.role] = r;
  }
  return Object.fromEntries(Object.entries(latest).map(([role, r]) => [role, r.total]));
}

/** Family score: average of Derek's and Drew's totals (latest each). Null if neither has rated. */
export function familyScore(ratings) {
  return average(Object.values(latestFamilyTotals(ratings)));
}

/**
 * Combined score: average of every rating with Counts on. Family members
 * count once each (their latest rating); every guest rating counts on its own.
 */
export function combinedScore(ratings) {
  const family = Object.values(latestFamilyTotals(ratings));
  const guests = ratings.filter((r) => r.role === 'guest' && r.counts !== false).map((r) => r.total);
  return average([...family, ...guests]);
}

/** Shows a score with at most one decimal, or a dash. */
export function formatScore(score) {
  if (score == null) return '–';
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

// ---- Card 02: blind entry and Reveal ----

/** Beers from before card 02 have no `revealed` field and count as revealed. */
export function isRevealed(beer) {
  return beer?.revealed !== false;
}

/** The Reveal button shows once both Derek and Drew have rated. */
export function canReveal(beer, ratings) {
  if (isRevealed(beer)) return false;
  const roles = new Set(ratings.filter((r) => r.beerId === beer.id).map((r) => r.role));
  return FAMILY_ROLES.every((role) => roles.has(role));
}

/** True for a rating saved after the beer was revealed. */
export function ratedAfterReveal(beer, rating) {
  if (!beer?.revealedAt) return false;
  return timeOf(rating) > timeOf({ createdAt: beer.revealedAt });
}

/**
 * What a viewer may see of one beer's ratings. Before Reveal, other people's
 * scores and totals are hidden; the viewer's own ratings stay visible.
 * `isMine(rating)` says whether a rating belongs to the viewer.
 */
export function visibleRatings(beer, ratings, isMine) {
  if (isRevealed(beer)) return ratings.map((r) => ({ ...r, hidden: false }));
  return ratings.map((r) =>
    isMine(r) ? { ...r, hidden: false } : { ...r, scores: null, total: null, hidden: true });
}

/** The one number shown in the beer list: combined score, 'hidden', or null. */
export function listScore(beer, ratings) {
  if (ratings.length === 0) return null;
  if (!isRevealed(beer)) return 'hidden';
  return combinedScore(ratings);
}

// ---- Card 05: edits ----

/** True for a rating changed after it was first saved. */
export function isEdited(rating) {
  return rating?.editedAt != null;
}

/**
 * Which actions the viewer gets on a rating. Edit: your own any time, and (card 14) anyone's
 * once the beer is revealed, so no blind score is shown early. Delete: your own or a guest's.
 */
export function ratingActions(rating, member, beer = null) {
  if (!member) return { edit: false, del: false };
  const own = rating.role === member.role;
  return { edit: own || (beer != null && isRevealed(beer)), del: own || rating.role === 'guest' };
}

/** Card 14: the tag on an edited rating: "edited", or "edited by Drew" when someone else changed it. */
export function editedLabel(rating) {
  if (!isEdited(rating)) return null;
  return rating.editedBy && rating.editedBy !== rating.raterName ? `edited by ${rating.editedBy}` : 'edited';
}
