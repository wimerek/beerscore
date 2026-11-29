// Card 07: where each brewery is, and how the map card frames it.
// Lookups use two free services: Open Brewery DB (mostly US breweries) and
// OpenStreetMap's place search (Nominatim) for anything else.

export const MAP_ZOOM = 8;          // a city-level location shows about a state or region
export const PLACE_MAX = 120;
export const OBDB = 'https://api.openbrewerydb.org/v1/breweries/search';
export const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

/** One ID per brewery, so "block 15" and "Block 15" share a location. Keeps letters in any script. */
export function breweryKey(name) {
  return String(name ?? '').toLowerCase().trim()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

const num = (x) => (x === null || x === undefined || x === '' ? NaN : Number(x));
const okLat = (x) => Number.isFinite(x) && x >= -90 && x <= 90;
const okLng = (x) => Number.isFinite(x) && x >= -180 && x <= 180;
const short = (s) => String(s ?? '').slice(0, PLACE_MAX);
const joinPlace = (...parts) => parts.filter((p) => p && String(p).trim()).join(', ');

/**
 * Picks the Open Brewery DB result for our brewery name.
 * Returns a location ({ lat, lng, place, precision: 'point' }), a place to search for
 * ({ query }) when the brewery has a city but no coordinates, or null for no match.
 */
export function pickBreweryMatch(results, name) {
  const want = breweryKey(name);
  if (!want || !Array.isArray(results)) return null;
  const keyed = results.map((r) => ({ r, k: breweryKey(r?.name) }));
  // An exact name wins; otherwise "Stoup" matches "Stoup Brewing", but only if just one brewery fits.
  const prefixed = keyed.filter((x) => x.k.startsWith(`${want}-`));
  const hit = keyed.find((x) => x.k === want) || (prefixed.length === 1 ? prefixed[0] : null);
  if (!hit) return null;
  const r = hit.r;
  const lat = num(r.latitude);
  const lng = num(r.longitude);
  const state = r.state_province || r.state;
  if (okLat(lat) && okLng(lng)) {
    return { lat, lng, place: short(joinPlace(r.city, state, r.country)), precision: 'point' };
  }
  if (r.city) return { query: joinPlace(r.city, state, r.country) };
  return null;
}

/** Turns an OpenStreetMap place-search result into a location, or null. */
export function placeFromSearch(result) {
  if (!result) return null;
  const lat = num(result.lat);
  const lng = num(result.lon);
  if (!okLat(lat) || !okLng(lng)) return null;
  const kind = result.addresstype || result.type || '';
  const precision = kind === 'country' ? 'country'
    : ['state', 'region', 'province', 'county', 'state_district'].includes(kind) ? 'region'
    : 'city';
  const loc = {
    lat, lng,
    place: short(String(result.display_name ?? '').split(',').slice(0, 3).map((s) => s.trim()).join(', ')),
    precision,
  };
  // boundingbox is [south, north, west, east] as strings; saved as [south, west, north, east].
  const bb = Array.isArray(result.boundingbox) ? result.boundingbox.map(num) : [];
  if (precision !== 'city' && bb.length === 4 && okLat(bb[0]) && okLat(bb[1]) && okLng(bb[2]) && okLng(bb[3])) {
    loc.bbox = [bb[0], bb[2], bb[1], bb[3]];
  }
  return loc;
}

/** How the map card frames a location: a country or region fits its outline, anything else zooms to MAP_ZOOM. */
export const WIDE_ZOOM = 3;
export function mapView(loc) {
  if (Array.isArray(loc.bbox) && loc.bbox.length === 4) {
    const [s, w, n, e] = loc.bbox;
    // Countries that cross the 180° line (the US, Russia, Fiji) have outlines spanning the whole
    // world; show a wide view around the pin instead of the entire globe.
    if (e - w > 180 || w > e) return { center: [loc.lat, loc.lng], zoom: WIDE_ZOOM };
    return { bounds: [[s, w], [n, e]], maxZoom: MAP_ZOOM };
  }
  return { center: [loc.lat, loc.lng], zoom: MAP_ZOOM };
}

/** Browser: OpenStreetMap place search for what someone typed ("Tokyo, Japan", "Japan"). */
export async function searchPlace(text, fetchFn = fetch) {
  const q = String(text ?? '').trim();
  if (!q) return null;
  const url = `${NOMINATIM}?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
  let res;
  try {
    res = await fetchFn(url, { headers: { Accept: 'application/json' } });
  } catch {
    throw new Error("Couldn't reach the place search. Are you online?");
  }
  if (!res.ok) throw new Error("The place search didn't answer. Try again in a minute.");
  const list = await res.json();
  const loc = placeFromSearch(list?.[0]);
  return loc && { ...loc, source: 'search' };
}

/** Browser: finds a brewery by name, first in Open Brewery DB, then by its city. Null if not found. */
export async function lookupBrewery(name, fetchFn = fetch) {
  const res = await fetchFn(`${OBDB}?per_page=10&query=${encodeURIComponent(name)}`);
  if (!res.ok) return null;
  const match = pickBreweryMatch(await res.json(), name);
  if (!match) return null;
  if (match.query) {
    const loc = await searchPlace(match.query, fetchFn);
    if (!loc) return null;
    const { bbox, ...city } = loc; // it's the brewery's city, so zoom like a city
    return { ...city, precision: 'city', source: 'openbrewerydb' };
  }
  return { ...match, source: 'openbrewerydb' };
}

/**
 * Card 09: how the map page frames all the pins. One pin frames like the map card;
 * several fit their box, never closer than MAP_ZOOM. Null when there are none.
 */
export function allPinsView(pins) {
  if (!pins.length) return null;
  if (pins.length === 1) return mapView(pins[0]);
  const lats = pins.map((p) => p.lat);
  const lngs = pins.map((p) => p.lng);
  return {
    bounds: [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]],
    maxZoom: MAP_ZOOM,
  };
}
