// Card 08: small pure helpers for the Screen Print look, shared by the app and tests.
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

/** Slider value as shown beside the label: "7", "7.5", or "–" before it's been moved. */
export function sliderText(value, touched) {
  if (!touched) return '–';
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
