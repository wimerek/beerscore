// Card 08: small pure helpers for the Screen Print look, shared by the app and tests.
import { breweryKey } from './geo.js';
import { formatScore, isRevealed, latestFamilyTotals } from './scoring.js';

/** How full a score glass is, as a CSS percentage: 10 (the lowest total) is empty, 100 is full. */
export function glassFill(total) {
  if (typeof total !== 'number' || Number.isNaN(total)) return '0%';
  const pct = Math.round(((total - 10) / 90) * 100);
  return `${Math.max(0, Math.min(100, pct))}%`;
}

/**
 * The two glasses on a list row: Derek's (green, left) then Drew's (orange, right).
 * Before Reveal both show "?" and stay empty; a person who hasn't rated shows "–".
 */
export function rowGlasses(beer, ratings) {
  const revealed = isRevealed(beer);
  const totals = latestFamilyTotals(ratings);
  return [['derek', 'Derek'], ['drew', 'Drew']].map(([role, name]) => {
    const t = totals[role];
    if (!revealed) return { role, name, text: '?', fill: '0%', label: `${name}: hidden until Reveal` };
    if (t == null) return { role, name, text: '–', fill: '0%', label: `${name}: not rated` };
    return { role, name, text: formatScore(t), fill: glassFill(t), label: `${name}: ${formatScore(t)}` };
  });
}

/** "1 beer", "3 beers". */
export function countLabel(n) {
  return `${n} ${n === 1 ? 'beer' : 'beers'}`;
}

/**
 * Splits a score's text into odometer columns for the Reveal roll: each digit rolls
 * through one full turn and lands on its value; anything else (a "." or "–") stays put.
 * `delayMs` staggers the columns left to right.
 */
export function rollDigits(text, baseDelayMs = 0, stepMs = 120) {
  let i = 0;
  return [...String(text)].map((ch) => {
    if (!/[0-9]/.test(ch)) return { digit: false, ch };
    const d = Number(ch);
    return { digit: true, ch, stop: 10 + d, delayMs: baseDelayMs + stepMs * i++ };
  });
}

/** Card 14: a score split so the ".5" can be drawn smaller: "67.5" -> { whole: '67', frac: '.5' }. */
export function scoreParts(text) {
  const m = String(text).match(/^(\d+)(\.\d+)$/);
  return m ? { whole: m[1], frac: m[2] } : { whole: String(text), frac: '' };
}

/** Slider value as shown beside the label: "7", "7.5", or "–" before it's been moved. */
export function sliderText(value, touched) {
  if (!touched) return '–';
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * Card 09: the map page's pins. One pin per located brewery (its beers A to Z, each with
 * the row glasses), and the unlocated breweries with one beer to open for each.
 * `ratingsFor(beer)` returns that beer's ratings; `breweries` is the Map of saved locations.
 */
export function mapPins(beers, ratingsFor, breweries) {
  const byKey = new Map();
  for (const beer of beers) {
    const key = breweryKey(beer.brewery);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(beer);
  }
  const pins = [];
  const missing = [];
  const az = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  for (const [key, list] of byKey) {
    const loc = breweries?.get(key);
    const name = loc?.name || list[0].brewery.trim(); // spelled as on the first beer added
    list.sort((a, b) => az(a.name, b.name));
    if (loc) {
      pins.push({
        key, name, place: loc.place || '', lat: loc.lat, lng: loc.lng,
        beers: list.map((b) => ({ id: b.id, name: b.name, glasses: rowGlasses(b, ratingsFor(b)) })),
      });
    } else missing.push({ key, name, beerId: list[0].id });
  }
  pins.sort((a, b) => az(a.name, b.name));
  missing.sort((a, b) => az(a.name, b.name));
  return { pins, missing };
}

/** Card 09: which page an address shows: 'detail' (#beer/<id>), 'map' (#map), 'hunt' (#hunt…), 'styles' (#styles…) or 'list'. */
export function pageFor(hash) {
  if (/^#beer\/.+/.test(hash || '')) return 'detail';
  if (hash === '#map') return 'map';
  if (/^#hunt(\/|$)/.test(hash || '')) return 'hunt'; // card 16
  if (/^#styles(\/|$)/.test(hash || '')) return 'styles'; // card 17
  return 'list';
}

/** Card 09: the detail view's back link names the page it returns to. */
export function backLabel(fromHash) {
  const page = pageFor(fromHash);
  return page === 'map' ? '← Map' : page === 'hunt' ? '← Hunt List' : '← All beers';
}

/**
 * Card 12: the name menu in the header. What its button says, and what's inside.
 * Family shows their name; someone signed in but not on the list shows their account name;
 * a guest shows the name they rate under, or "Sign in" before they've rated.
 */
export function accountView({ member, user, guestName }) {
  if (member) return { label: member.name, items: ['sign-out'] };
  if (user) return { label: user.displayName || user.email || 'Signed in', items: ['show-id', 'sign-out'] };
  const name = String(guestName || '').trim();
  return { label: name || 'Sign in', items: ['family-sign-in', 'other-sign-in'] };
}

/** Card 12: one plain message for a failed email sign-in, without saying whether the email exists. */
export function signInErrorText(code) {
  if (code === 'auth/too-many-requests') return 'Too many tries. Wait a minute and try again.';
  if (code === 'auth/network-request-failed') return "Couldn't reach the sign-in service. Are you online?";
  return "That didn't match. Check the email and password.";
}

/** Card 12: messages for the emailed sign-in link (sending it, or opening it). */
export function linkErrorText(code) {
  if (code === 'auth/operation-not-allowed') return "Email links aren't turned on yet. Ask Derek.";
  if (code === 'auth/too-many-requests') return 'Too many tries. Wait a minute and try again.';
  if (code === 'auth/network-request-failed') return "Couldn't reach the sign-in service. Are you online?";
  if (code === 'auth/invalid-email') return "That email doesn't look right.";
  return "That sign-in link didn't work. It may be old or already used; ask for a new one.";
}
