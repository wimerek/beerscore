// Card 19: fill-ins for beers. data/beer-fill-ins.json holds sourced values for fields a beer leaves blank.
// They are never written to Firebase, and anything entered by hand always wins.
import { FLAVORS, MAX_FLAVORS, IBU_MAX, cleanFlavors } from './flavors.js';

export const FILL_INS_FILE = './data/beer-fill-ins.json';
export const ABV_MAX = 70;
export const FILL_FIELDS = ['abv', 'ibu', 'style', 'flavors'];

const isHttp = (s) => { try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; } };

function valueErrors(field, value) {
  if (field === 'ibu') return Number.isInteger(value) && value >= 0 && value <= IBU_MAX ? [] : [`IBU must be a whole number from 0 to ${IBU_MAX}.`];
  if (field === 'abv') return typeof value === 'number' && value >= 0 && value <= ABV_MAX ? [] : [`ABV must be a number from 0 to ${ABV_MAX}.`];
  if (field === 'style') return typeof value === 'string' && value.trim() ? [] : ['Style must be some text.'];
  if (!Array.isArray(value)) return ['Flavors must be a list.'];
  const errors = [];
  if (value.length > MAX_FLAVORS) errors.push(`At most ${MAX_FLAVORS} flavors.`);
  if (value.some((f) => !FLAVORS.includes(f))) errors.push('Flavors must come from the list.');
  if (new Set(value).size !== value.length) errors.push('Each flavor only once.');
  return errors;
}

/** Error messages for a whole fill-ins file. Pass knownIds (a Set of beer ids) to also reject ids that are not beers. */
export function fillInErrors(data, knownIds) {
  const errors = [];
  const entries = data?.beers;
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) return ['The file needs a "beers" object.'];
  for (const [id, fields] of Object.entries(entries)) {
    if (knownIds && !knownIds.has(id)) errors.push(`${id}: not a beer.`);
    for (const [field, entry] of Object.entries(fields || {})) {
      if (!FILL_FIELDS.includes(field)) { errors.push(`${id}.${field}: unknown field.`); continue; }
      if (!entry || typeof entry !== 'object') { errors.push(`${id}.${field}: needs a value and a source.`); continue; }
      if (!isHttp(entry.source)) errors.push(`${id}.${field}: needs an http(s) source link.`);
      for (const m of valueErrors(field, entry.value)) errors.push(`${id}.${field}: ${m}`);
    }
  }
  return errors;
}

const blank = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);

/** The beer with blanks filled from its fill-ins. Entered values are untouched. sources maps each filled field to its link. */
export function applyFillIns(beer, fillIns) {
  const mine = fillIns?.beers?.[beer.id];
  if (!mine) return { beer, sources: {} };
  const merged = { ...beer };
  const sources = {};
  for (const field of FILL_FIELDS) {
    const entry = mine[field];
    if (!entry || !blank(beer[field])) continue;
    if (valueErrors(field, entry.value).length || !isHttp(entry.source)) continue;
    merged[field] = field === 'flavors' ? cleanFlavors(entry.value) : entry.value;
    sources[field] = entry.source;
  }
  return { beer: merged, sources };
}

/** "Filled in from untappd.com" links, one per site. Empty string when nothing was filled in. */
export function sourceLinksHtml(sources) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bySite = new Map();
  for (const url of Object.values(sources || {})) bySite.set(new URL(url).hostname.replace(/^www\./, ''), url);
  if (!bySite.size) return '';
  const links = [...bySite].map(([host, url]) => `<a class="text-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(host)}</a>`);
  return `<p class="fill-source">Filled in from ${links.join(', ')}</p>`;
}
