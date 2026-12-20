// Card 22: sourced street-level brewery locations. data/brewery-locations.json replaces a stored pin that is
// only city or region precision. Nothing is written to Firebase, and a stored point-precision pin is never touched.

export const LOCATIONS_FILE = './data/brewery-locations.json';
const PRECISIONS = ['point', 'city'];
const isHttp = (s) => { try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; } };

/** Error messages for a whole locations file. Pass knownKeys (a Set of brewery keys in use) to also reject keys no beer uses. */
export function locationErrors(data, knownKeys) {
  const entries = data?.breweries;
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) return ['The file needs a "breweries" object.'];
  const errors = [];
  for (const [key, e] of Object.entries(entries)) {
    if (knownKeys && !knownKeys.has(key)) errors.push(`${key}: no beer uses this brewery.`);
    if (!e || typeof e !== 'object') { errors.push(`${key}: needs lat, lng, place and source.`); continue; }
    if (!(Number.isFinite(e.lat) && e.lat >= -90 && e.lat <= 90)) errors.push(`${key}: lat must be from -90 to 90.`);
    if (!(Number.isFinite(e.lng) && e.lng >= -180 && e.lng <= 180)) errors.push(`${key}: lng must be from -180 to 180.`);
    if (typeof e.place !== 'string' || !e.place.trim()) errors.push(`${key}: needs a place name.`);
    if (!isHttp(e.source)) errors.push(`${key}: needs an http(s) source link.`);
    if (e.precision != null && !PRECISIONS.includes(e.precision)) errors.push(`${key}: precision must be point or city.`);
  }
  return errors;
}

/** A copy of the stored breweries (a Map by key) with overrides applied where the stored pin is city, region or country level. */
export function applyLocationOverrides(breweries, data) {
  if (!(breweries instanceof Map)) return breweries;
  const entries = data?.breweries;
  if (!entries || locationErrors(data).length) return breweries;
  const out = new Map(breweries);
  for (const [key, e] of Object.entries(entries)) {
    const stored = breweries.get(key);
    if (!stored || stored.precision === 'point') continue;
    out.set(key, { ...stored, lat: e.lat, lng: e.lng, place: e.place, precision: e.precision || 'point', source: 'override', bbox: undefined });
  }
  return out;
}
