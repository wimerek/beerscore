// Card 15: flavor tags and IBU.
// One fixed vocabulary, the same as flavor_vocab in data/hunt-list.json (Grok's list, picked 2026-12-04).
// firestore.rules keeps its own copy of FLAVORS; a test checks the two match.

export const FLAVOR_GROUPS = [
  ['Hops', ['citrus', 'tropical', 'pine', 'resin', 'floral', 'herbal', 'crisp']],
  ['Fruit and sour', ['stone-fruit', 'berry', 'tart', 'funky']],
  ['Malt', ['bready', 'malty', 'caramel', 'toffee', 'roast', 'coffee', 'chocolate']],
  ['Barrel and spice', ['vanilla', 'bourbon', 'smoky', 'spicy']],
];
/** How a word reads on screen ("stone-fruit" shows as "stone fruit"). */
export const flavorLabel = (word) => String(word).replace(/-/g, ' ');
export const FLAVORS = FLAVOR_GROUPS.flatMap(([, words]) => words);
export const MAX_FLAVORS = 6;
export const IBU_MAX = 150;

/** Error messages for an IBU value as typed ('' or null means none). */
export function ibuErrors(ibu) {
  if (ibu == null || String(ibu).trim() === '') return [];
  const n = Number(ibu);
  return Number.isInteger(n) && n >= 0 && n <= IBU_MAX ? [] : [`IBU must be a whole number from 0 to ${IBU_MAX}.`];
}

/** Error messages for a list of flavor tags. */
export function flavorErrors(flavors) {
  if (flavors == null) return [];
  if (!Array.isArray(flavors)) return ['Flavors must be a list.'];
  const errors = [];
  if (flavors.length > MAX_FLAVORS) errors.push(`Pick up to ${MAX_FLAVORS} flavors.`);
  if (flavors.some((f) => !FLAVORS.includes(f))) errors.push('Pick flavors from the list.');
  if (new Set(flavors).size !== flavors.length) errors.push('Each flavor can only be picked once.');
  return errors;
}

/** Keeps known words only, once each, in vocabulary order (used when copying tags from elsewhere). */
export function cleanFlavors(list) {
  const set = new Set((Array.isArray(list) ? list : []).map((f) => String(f).trim().toLowerCase().replace(/\s+/g, '-')));
  return FLAVORS.filter((f) => set.has(f)).slice(0, MAX_FLAVORS);
}

/** Untappd search for a beer, so you can read its flavor profile. Null until a name is typed. */
export function flavorLookupUrl(name, brewery) {
  const q = [name, brewery].map((s) => String(s ?? '').trim()).filter(Boolean).join(' ');
  if (!String(name ?? '').trim()) return null;
  return `https://untappd.com/search?q=${encodeURIComponent(q)}`;
}

/** The meta line under a beer's name: brewery · style · ABV · IBU, skipping blanks. */
export function beerMeta(beer) {
  return [
    beer.brewery,
    beer.style,
    beer.abv != null ? `${beer.abv}% ABV` : null,
    beer.ibu != null ? `${beer.ibu} IBU` : null,
  ].filter(Boolean).join(' · ');
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Display A: the beer's flavor tags as chips under the meta line. Nothing at all when there are none. */
export function flavorChipsHtml(beer) {
  const tags = Array.isArray(beer?.flavors) ? beer.flavors : [];
  if (!tags.length) return '';
  return `<ul class="flavor-chips" aria-label="Flavors">${tags.map((t) => `<li>${esc(flavorLabel(t))}</li>`).join('')}</ul>`;
}

/** The flavor picker: one checkbox pill per word in four groups, the count, and the look-up link (hidden until a name is typed). */
export function flavorPickerHtml(prefix) {
  const groups = FLAVOR_GROUPS.map(([group, words]) => `
      <div class="flavor-group" role="group" aria-label="${esc(group)}">
        <span class="flavor-group-name" aria-hidden="true">${esc(group)}</span>
        <div class="pills">${words.map((w) => `<label class="pill-check"><input type="checkbox" name="flavors" value="${esc(w)}"><span>${esc(flavorLabel(w))}</span></label>`).join('')}</div>
      </div>`).join('');
  return `
    <fieldset class="flavor-picker" id="${esc(prefix)}-flavors">
      <legend>Flavor <span class="opt">(pick up to ${MAX_FLAVORS})</span></legend>
      <p class="flavor-count" aria-live="polite"></p>${groups}
      <a class="text-link flavor-lookup" target="_blank" rel="noopener noreferrer" hidden>look up flavors</a>
    </fieldset>`;
}

/**
 * What the picker does after a tap: `checked` is how many are on now (including the tap).
 * Returns whether to undo the tap and what the count line says.
 */
export function pickerStep(checked, tappedOn) {
  if (tappedOn && checked > MAX_FLAVORS) return { undo: true, count: `Up to ${MAX_FLAVORS} flavors` };
  return { undo: false, count: `${checked} of ${MAX_FLAVORS}` };
}
