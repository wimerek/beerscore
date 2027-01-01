// Beerscore app (card 01): add a beer, rate it, see family and combined scores.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, signOut, onAuthStateChanged, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import * as fs from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { familyMember } from './family.js';
import { makeStore } from './data.js';
import { beerMeta, flavorChipsHtml, flavorLookupUrl, flavorPickerHtml, pickerStep } from './flavors.js';
import { LOCATIONS_FILE, applyLocationOverrides } from './locations.js';
import { FILL_INS_FILE, applyFillIns, sourceLinksHtml } from './fillins.js';
import { HUNT_FILE, LISTS, beerFromHunt, beerPage, breweryFromHunt, byBeer, byBrewery, extendedChips, extendedFor, huntErrors, huntRoute, initials, loadHuntPrefs, saveHuntPrefs, logoUrl, mapCaps, applyHuntFill, matchBeer, placeOf, triedIds } from './hunt.js';
import { CHIPS, SORTS, WHO, filterBeers, loadPrefs, savePrefs, sortBeers } from './listing.js';
import { NOT_SOURCED, PAPER, STYLES_FILE, srmHex, styleCard, stylesErrors, stylesRoute, wheelSlices } from './styles.js';
import { makeThumb, shrinkPhoto, thumbPlan } from './photos.js';
import { allPinsView, breweryKey, lookupBrewery, mapView, searchPlace } from './geo.js';
import { accountView, backLabel, countLabel, mapPins, pageFor, rollDigits, rowGlasses, linkErrorText, scoreParts, sliderText, signInErrorText } from './ui.js';
import {
  CATEGORIES, CATEGORY_LABELS, SCORE_STEPS, WEIGHTS,
  combinedScore, computeTotal, familyScore, formatScore,
  canReveal, editedLabel, isRevealed, ratedAfterReveal, ratingActions, visibleRatings,
} from './scoring.js';

// Local testing only: add ?emulator to the address to use the Firebase emulator.
const useEmulator = new URLSearchParams(location.search).has('emulator')
  && ['localhost', '127.0.0.1'].includes(location.hostname);

const app = initializeApp(useEmulator ? { ...firebaseConfig, projectId: 'demo-beerscore' } : firebaseConfig);
const auth = getAuth(app);
// Keeps the last-loaded data on the phone, so the installed app opens offline (card 03, AC4).
const db = fs.initializeFirestore(app, {
  localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
});
if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
const store = makeStore(db, fs);

const state = { user: null, member: null, beers: [], ratings: [], openRate: null, editing: null, query: '', thumbs: null, breweries: null, seenRevealed: new Map() };
Object.assign(state, loadPrefs(safeStorage()));

function safeStorage() {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; }
}
const $ = (sel) => document.querySelector(sel);

// ---- Guest name, remembered on this phone ----
function savedGuestName() {
  try { return localStorage.getItem('guestName') || ''; } catch { return ''; }
}
function rememberGuestName(name) {
  try { localStorage.setItem('guestName', name); } catch { /* private mode: fine */ }
}
function myRatingIds() {
  try { return new Set(JSON.parse(localStorage.getItem('myRatings') || '[]')); } catch { return new Set(); }
}
function rememberMyRating(id) {
  try { localStorage.setItem('myRatings', JSON.stringify([...myRatingIds(), id])); } catch { /* fine */ }
}
function currentName() {
  return state.member ? state.member.name : savedGuestName();
}

// ---- Sign-in ----
// Card 12: arriving from an emailed sign-in link finishes signing in, then tidies the address.
if (isSignInWithEmailLink(auth, location.href)) {
  let email = null;
  try { email = localStorage.getItem('emailForSignIn'); } catch { /* fine */ }
  if (!email) email = window.prompt('Which email did you use for the sign-in link?');
  const link = location.href;
  history.replaceState(null, '', location.pathname); // never leave the one-time code in the address bar
  if (email && email.trim()) {
    signInWithEmailLink(auth, email.trim(), link)
      .then(() => { try { localStorage.removeItem('emailForSignIn'); } catch { /* fine */ } })
      .catch((e) => alert(linkErrorText(e?.code)));
  }
}
onAuthStateChanged(auth, (user) => {
  state.user = user;
  state.member = user ? familyMember(user.uid) : null;
  renderAuth();
  showAddForm();
  renderBeers();
});

// Shown at the bottom of the name menu, so a phone running stale files is easy to spot. Keep in step with sw.js CACHE.
const APP_VERSION = 'v21';

// ---- Card 12: the name menu (top right) and "Sign in another way" ----
const CARET = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>';
state.menuOpen = false;
state.otherSignIn = false;
state.showId = false;

function renderAuth() {
  const box = $('#auth');
  const view = accountView({ member: state.member, user: state.user, guestName: savedGuestName() });
  // Keep a half-typed email and password across re-renders.
  const typed = box.querySelector('.other-signin') ? Object.fromEntries(new FormData(box.querySelector('.other-signin'))) : null;
  box.replaceChildren();
  const btn = el('button', 'account');
  btn.type = 'button';
  btn.id = 'account-btn';
  btn.setAttribute('aria-expanded', String(state.menuOpen));
  btn.setAttribute('aria-controls', 'account-menu');
  btn.innerHTML = `<span class="who-name">${esc(view.label)}</span>${CARET}`;
  btn.addEventListener('click', () => { state.menuOpen ? closeMenu(true) : openMenu(); });
  box.append(btn);
  if (!state.menuOpen) return;

  const menu = el('div', 'account-menu');
  menu.id = 'account-menu';
  for (const item of view.items) {
    if (item === 'sign-out') menu.append(button('Sign out', 'menu-item', () => { closeMenu(); signOut(auth); }));
    if (item === 'family-sign-in') menu.append(button('Family sign-in (Google)', 'menu-item', () => { closeMenu(); signIn(); }));
    if (item === 'show-id') {
      menu.append(button(state.showId ? 'Hide my ID' : 'Show my ID', 'menu-item show-id', () => { state.showId = !state.showId; renderAuth(); $('#account-menu .show-id')?.focus(); }));
      if (state.showId) {
        const p = el('p', 'menu-note');
        p.innerHTML = `Not on the family list yet. Send this ID to Derek:<br><code>${esc(state.user.uid)}</code>`;
        menu.append(p);
      }
    }
    if (item === 'other-sign-in') {
      if (!state.otherSignIn) {
        menu.append(button('Sign in another way', 'menu-item', () => { state.otherSignIn = true; renderAuth(); box.querySelector('[name=email]')?.focus(); }));
      } else menu.append(otherSignInForm(typed));
    }
  }
  const v = el('p', 'app-version');
  v.textContent = `App ${APP_VERSION}`;
  menu.append(v);
  box.append(menu);
}

function otherSignInForm(typed) {
  const form = el('form', 'other-signin');
  form.noValidate = true;
  form.innerHTML = `
    <label>Email <input name="email" type="email" autocomplete="username" inputmode="email"></label>
    <label>Password <input name="password" type="password" autocomplete="current-password"></label>
    <p class="error" role="alert"></p>
    <button type="submit" class="small">Sign in</button>
    <button type="button" class="menu-link email-link">No password? Email me a sign-in link</button>`;
  if (typed) { form.elements.email.value = typed.email || ''; form.elements.password.value = typed.password || ''; }
  form.querySelector('.email-link').addEventListener('click', async (ev) => {
    const err = form.querySelector('.error');
    const email = form.elements.email.value.trim();
    err.textContent = '';
    if (!email) { err.textContent = 'Type your email first.'; return; }
    ev.currentTarget.disabled = true;
    try {
      await sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname, handleCodeInApp: true });
      try { localStorage.setItem('emailForSignIn', email); } catch { /* fine */ }
      form.replaceChildren(Object.assign(el('p', 'menu-note'), { textContent: `Check ${email} for a sign-in link. It opens in your browser, so you'll be signed in there. In the home-screen app, use the password instead.` }));
    } catch (e) {
      err.textContent = linkErrorText(e?.code);
      ev.currentTarget.disabled = false;
    }
  });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.error');
    const go = form.querySelector('button');
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    err.textContent = '';
    if (!email || !password) { err.textContent = 'Type your email and password.'; return; }
    go.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      closeMenu();
    } catch (e) {
      err.textContent = signInErrorText(e?.code);
      go.disabled = false;
    }
  });
  return form;
}

function openMenu() {
  state.menuOpen = true;
  renderAuth();
  $('#account-menu .menu-item')?.focus();
}
function closeMenu(refocus = false) {
  if (!state.menuOpen) return;
  state.menuOpen = false;
  state.otherSignIn = false;
  state.showId = false;
  renderAuth();
  if (refocus) $('#account-btn')?.focus();
}
// Tap outside or press Escape to close the menu. (The event path, not the target: menu taps
// re-render the menu, so the tapped element may already be gone from the page.)
document.addEventListener('click', (ev) => {
  if (state.menuOpen && !ev.composedPath().includes($('#auth'))) closeMenu();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.menuOpen) closeMenu(true);
});
// Tabbing out of the menu closes it.
$('#auth').addEventListener('focusout', (ev) => {
  if (state.menuOpen && ev.relatedTarget && !$('#auth').contains(ev.relatedTarget)) closeMenu();
});

async function signIn() {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    if (e?.code !== 'auth/popup-closed-by-user') alert(`Sign-in didn't work: ${e.message}`);
  }
}

// ---- Add a beer ----
// Card 23: only Derek and Drew add beers. Everyone else still sees the button, and gets this instead.
const GUEST_ADD_REFUSAL = "Nice try. This is why we can't have nice beers.";
$('#guest-add-note').textContent = GUEST_ADD_REFUSAL;
function showAddForm() {
  $('#beer-form').hidden = !state.member;
  $('#guest-add-note').hidden = Boolean(state.member);
}
$('#beer-form .flavor-slot').outerHTML = flavorPickerHtml('add');
wirePicker($('#beer-form'));
$('#beer-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.currentTarget;
  const err = $('#beer-error');
  err.textContent = '';
  const data = beerFormData(form);
  try {
    const id = await store.addBeer(data, currentName() || 'Guest');
    form.reset();
    syncPicker(form);
    $('#add-beer').open = false;
    location.hash = `#beer/${encodeURIComponent(id)}`;
  } catch (e) {
    err.textContent = friendly(e);
  }
});

// ---- Live data ----
// Card 19: sourced values for blank fields. Optional: if the file can't load, beers just show what was entered.
fetch(FILL_INS_FILE, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((d) => { state.fillIns = d; renderBeers(); }).catch(() => {});

store.watchBeers((beers) => {
  state.beers = beers;
  $('#status').textContent = beers.length ? '' : 'No beers yet. Add the first one above.';
  renderBeers();
}, () => { $('#status').textContent = "Couldn't load beers."; });
store.watchRatings((ratings) => {
  state.ratings = ratings;
  renderBeers();
}, () => { $('#status').textContent = "Couldn't load ratings."; });

// Card 06: list thumbnails, one tiny JPEG per beer.
store.watchThumbs((thumbs) => {
  state.thumbs = thumbs;
  for (const key of thumbCache.keys()) {
    const [beerId, photoId] = key.split('/');
    if (thumbs.get(beerId)?.photoId !== photoId) thumbCache.delete(key);
  }
  renderBeers();
  if (state.photosFor) ensureThumb(state.photosFor);
}, () => { /* the list still works without thumbnails */ });

/**
 * Makes sure the open beer's thumbnail matches one of its photos: makes one if it's missing,
 * and (Derek or Drew only, since only they can delete) remakes it if its photo was deleted.
 */
const thumbTries = new Map(); // beer ID -> attempts this session, so a refused write can't loop
async function ensureThumb(beerId) {
  if (!state.thumbs || state.photosFor !== beerId) return;
  if (state.thumbBusy) { state.thumbAgain = true; return; }
  const photos = state.photos;
  const plan = thumbPlan({
    thumb: state.thumbs.get(beerId), photos, isFamily: Boolean(state.member), fromCache: state.photosFromCache,
  });
  if (!plan.del && !plan.make) return;
  const tries = thumbTries.get(beerId) || 0;
  if (tries >= 3) return;
  thumbTries.set(beerId, tries + 1);
  state.thumbBusy = true;
  try {
    if (plan.del) await store.deleteThumb(beerId);
    const photo = plan.make && photos.find((ph) => ph.id === plan.make);
    if (photo) await store.setThumb({ beerId, photoId: photo.id, data: await makeThumb(photo.data) });
  } catch (e) {
    console.warn('Thumbnail not saved:', e?.message || e); // someone else may have just made it
  } finally {
    state.thumbBusy = false;
    if (state.thumbAgain) { state.thumbAgain = false; ensureThumb(beerId); }
  }
}

// ---- Card 07: brewery locations and the map card ----
// Card 22: sourced street-level pins replace stored city/region guesses. Optional: if the file can't load, stored pins are used.
fetch(LOCATIONS_FILE, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
  state.locationData = d;
  if (state.breweriesStored) { state.breweries = applyLocationOverrides(state.breweriesStored, d); renderBeers(); }
}).catch(() => {});
store.watchBreweries((breweries) => {
  state.breweriesStored = breweries;
  state.breweries = applyLocationOverrides(breweries, state.locationData);
  renderBeers();
}, () => { state.breweriesFailed = true; renderBeers(); });

const breweryTried = new Set(); // brewery keys looked up this session, so we ask the services once
/** Looks up a brewery's location once, if nobody has saved one yet. */
async function ensureBrewery(beer) {
  const key = breweryKey(beer.brewery);
  if (!key || !state.breweries || state.breweries.has(key) || breweryTried.has(key)) return;
  breweryTried.add(key);
  state.locating = key;
  renderBeers();
  try {
    const loc = await lookupBrewery(beer.brewery);
    if (loc && !state.breweries.has(key)) await store.setBrewery(key, { name: beer.brewery.trim(), ...loc });
  } catch (e) {
    console.warn('Brewery lookup failed:', e?.message || e);
  } finally {
    if (state.locating === key) state.locating = null;
    renderBeers();
  }
}

const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
let leafletLoading = null;
/** Loads the map library the first time a map card is shown. */
function loadLeaflet() {
  if (!leafletLoading) {
    leafletLoading = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = `${LEAFLET}leaflet.css`;
      document.head.append(css);
      // Integrity hashes: the browser refuses the files if the CDN ever serves anything else.
      css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      css.crossOrigin = 'anonymous';
      const js = document.createElement('script');
      js.src = `${LEAFLET}leaflet.js`;
      js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      js.crossOrigin = 'anonymous';
      js.onload = () => resolve(window.L);
      js.onerror = () => { leafletLoading = null; reject(new Error("Couldn't load the map.")); };
      document.head.append(js);
    });
  }
  return leafletLoading;
}

// One live map, reused across re-renders while the same location is shown.
let liveMap = null; // { id, box, map }
function mapBox(loc) {
  const id = `${loc.key}@${loc.lat},${loc.lng}`;
  if (liveMap?.id === id) {
    requestAnimationFrame(() => liveMap?.map?.invalidateSize());
    return liveMap.box;
  }
  liveMap?.map?.remove();
  const box = el('div', 'map');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `Map showing ${loc.place || loc.name}`);
  liveMap = { id, box, map: null };
  const mine = liveMap;
  loadLeaflet().then((L) => {
    if (liveMap !== mine) return;
    const map = L.map(box, {
      zoomControl: true, attributionControl: true, scrollWheelZoom: false, dragging: !L.Browser.mobile,
      zoomSnap: 0.25, // lets a country fill the small card more snugly
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const view = mapView(loc);
    if (view.bounds) map.fitBounds(view.bounds, { maxZoom: view.maxZoom });
    else map.setView(view.center, view.zoom);
    L.circleMarker([loc.lat, loc.lng], {
      radius: 9, weight: 2, color: '#ffffff', fillColor: '#b45309', fillOpacity: 1,
    }).addTo(map);
    mine.map = map;
  }).catch((e) => {
    if (liveMap !== mine) return;
    box.classList.add('map-failed');
    box.textContent = e.message;
    liveMap = null; // try again on the next update (say, back online)
  });
  return box;
}

function mapCard(beer) {
  const key = breweryKey(beer.brewery);
  const card = el('section', 'map-card');
  const h = el('h3');
  h.textContent = 'Brewery';
  card.append(h);
  if (!key) return el('span');
  const loc = state.breweries?.get(key);
  if (loc) {
    const where = el('p', 'muted where');
    where.textContent = `📍 ${loc.place || loc.name}`;
    card.append(mapBox(loc), where);
    // Derek or Drew can replace a wrong match with a typed place, in one step.
    if (state.member && state.fixingBrewery === key) card.append(locateForm(beer, key, true));
    else if (state.member) {
      card.append(button('edit location', 'text-link', () => { state.fixingBrewery = key; renderBeers(); }));
    }
    return card;
  }
  if (state.breweriesFailed) {
    const p = el('p', 'muted');
    p.textContent = "Couldn't load brewery locations.";
    card.append(p);
    return card;
  }
  if (!state.breweries || state.locating === key || !breweryTried.has(key)) {
    const p = el('p', 'muted');
    p.textContent = 'Finding the brewery…';
    card.append(p);
    return card;
  }
  // Not found automatically: let anyone type where it is.
  card.append(locateForm(beer, key, false));
  return card;
}

/** "Where is it?" form. `fixing` replaces a saved location (Derek or Drew only). */
function locateForm(beer, key, fixing) {
  // Reuse the form so typing survives live updates.
  const existing = document.querySelector(`.locate[data-key="${CSS.escape(key)}"][data-fixing="${fixing}"]`);
  if (existing) return existing;
  const form = el('form', 'locate');
  form.dataset.fixing = String(fixing);
  form.noValidate = true;
  form.innerHTML = `
    <label>${fixing ? 'Where is it really?' : `Where is ${esc(beer.brewery)}?`}
      <input name="place" autocomplete="off" placeholder="City, country (or just a country)"></label>
    <p class="error" role="alert"></p>
    <div class="row"><button type="submit" class="small">Find on map</button>
    ${fixing ? '<button type="button" class="small secondary cancel">Cancel</button>' : ''}</div>`;
  form.querySelector('.cancel')?.addEventListener('click', () => { state.fixingBrewery = null; renderBeers(); });
  form.dataset.key = key;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.error');
    const btn = form.querySelector('button');
    err.textContent = '';
    if (!form.elements.place.value.trim()) { err.textContent = 'Type a city or a country.'; return; }
    btn.disabled = true;
    try {
      const loc = await searchPlace(form.elements.place.value);
      if (!loc) { err.textContent = "Couldn't find that place. Try a nearby city, or just the country."; return; }
      await store.setBrewery(key, { name: beer.brewery.trim(), ...loc });
      if (fixing) { state.fixingBrewery = null; renderBeers(); }
    } catch (e) {
      err.textContent = friendly(e);
    } finally {
      btn.disabled = false;
    }
  });
  return form;
}

// ---- Card 09: the map page, one pin per brewery ----
let allMap = null; // { map, markers: Map(key -> { marker, sig }), fitted }
let allMapFailed = false; // after a failed load, wait until the map page is opened again
function renderMapPage() {
  const { pins, missing } = mapPins(state.beers, ratingsFor, state.breweries);
  const note = $('#map-note');
  if (state.breweriesFailed) note.textContent = "Couldn't load brewery locations.";
  else if (!state.breweries) note.textContent = 'Loading the map…';
  else if (!pins.length) note.textContent = 'No breweries on the map yet. Open a beer to find its brewery.';
  else note.textContent = `${pins.length} ${pins.length === 1 ? 'brewery' : 'breweries'} on the map.`;
  const miss = $('#map-missing');
  miss.replaceChildren();
  if (missing.length && state.breweries) {
    const h = el('p', 'missing-title');
    h.textContent = 'Not on the map yet:';
    const ul = el('ul', 'missing');
    for (const m of missing) {
      const li = el('li');
      const a = el('a');
      a.href = `#beer/${encodeURIComponent(m.beerId)}`;
      a.textContent = m.name;
      li.append(a);
      ul.append(li);
    }
    miss.append(h, ul);
  }
  if (allMapFailed) return;
  const box = $('#all-map');
  loadLeaflet().then((L) => {
    if (pageFor(location.hash) !== 'map') return;
    box.classList.remove('map-failed');
    if (!allMap) {
      box.textContent = '';
      const map = L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, zoomSnap: 0.25 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      // Opening a pin with the keyboard moves focus to its first beer.
      map.on('popupopen', (e) => e.popup.getElement()?.querySelector('.pin-pop a')?.focus({ preventScroll: true }));
      allMap = { map, markers: new Map(), fitted: null };
    }
    // The page may have been hidden or the phone rotated: measure before framing.
    allMap.map.invalidateSize();
    // Only rebuild a pin when something on it changed, so other open popups stay open.
    const icon = L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -14] });
    const seen = new Set();
    for (const pin of pins) {
      seen.add(pin.key);
      const sig = JSON.stringify(pin);
      const old = allMap.markers.get(pin.key);
      if (old?.sig === sig) continue;
      const wasOpen = old?.marker.isPopupOpen();
      old?.marker.remove();
      const label = `${pin.name}, ${pin.beers.length} ${pin.beers.length === 1 ? 'beer' : 'beers'}`;
      const marker = L.marker([pin.lat, pin.lng], { icon, title: label, keyboard: true })
        .bindPopup(() => pinPopup(pin), { maxWidth: 260, minWidth: 200 })
        .addTo(allMap.map);
      marker.getElement()?.setAttribute('aria-label', label);
      allMap.markers.set(pin.key, { marker, sig });
      if (wasOpen) marker.openPopup();
    }
    for (const [key, { marker }] of allMap.markers) {
      if (!seen.has(key)) { marker.remove(); allMap.markers.delete(key); }
    }
    // Frame the pins when the set of places changes (not on every score update).
    const where = JSON.stringify(pins.map((p) => [p.lat, p.lng]));
    if (where !== allMap.fitted) {
      allMap.fitted = where;
      const view = allPinsView(pins);
      if (!view) allMap.map.setView([30, 0], 1.5);
      else if (view.bounds) allMap.map.fitBounds(view.bounds, { maxZoom: view.maxZoom, padding: [36, 36] });
      else allMap.map.setView(view.center, view.zoom);
    }
  }).catch((e) => {
    if (allMap) return;
    allMapFailed = true;
    box.classList.add('map-failed');
    box.textContent = `${e.message} Open the Map tab again to retry.`;
  });
}

function pinPopup(pin) {
  const div = el('div', 'pin-pop');
  div.innerHTML = `<strong class="pop-name">${esc(pin.name)}</strong>
    ${pin.place ? `<span class="muted pop-place">${esc(pin.place)}</span>` : ''}
    <ul>${pin.beers.map((b) => `<li><a href="#beer/${encodeURIComponent(b.id)}">${esc(b.name)}</a>
      <span class="pop-scores">${b.glasses.map((g) => `<span class="${g.role}" aria-label="${esc(g.label)}">${esc(g.name)} ${esc(g.text)}</span>`).join(' ')}</span></li>`).join('')}</ul>`;
  return div;
}

function time(x) {
  return x.createdAt?.toMillis ? x.createdAt.toMillis() : 0;
}

// ---- Views: a compact list, and one beer's detail (card 02, AC6) ----
// The address ends in #beer/<id> on the detail view, so the phone's Back button returns to the list.
function currentBeerId() {
  const m = location.hash.match(/^#beer\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}
window.addEventListener('hashchange', (ev) => {
  const from = new URL(ev.oldURL).hash;
  state.cameFromList = pageFor(from) !== 'detail';
  state.backLabel = backLabel(from);
  if (pageFor(location.hash) === 'map') allMapFailed = false; // coming to the map tries loading it again
  state.openRate = null;
  if (state.rateAfterNav && state.rateAfterNav === currentBeerId()) state.openRate = state.rateAfterNav; // card 16: Rate it
  state.rateAfterNav = null;
  if (pageFor(from) === 'hunt' && huntRoute(from)?.view !== 'beer') state.huntBack = from; // the beer page's back link
  state.huntFrom = from;
  state.stylesFrom = from; // card 17: closing a style card goes Back only if it came from the map
  // Card 16: an unknown Hunt List address goes to the map instead of a blank screen.
  if (pageFor(location.hash) === 'hunt' && !huntRoute(location.hash)) { location.replace('#hunt'); return; }
  state.editing = null;
  state.fixingBrewery = null;
  state.editingBeer = null;
  document.querySelector('.reveal-view')?.remove(); // leaving the page closes the Reveal view (card 14)
  document.body.classList.remove('revealing');
  renderBeers();
  window.scrollTo(0, 0);
});

function renderBeers() {
  const id = currentBeerId();
  const beer = id && state.beers.find((b) => b.id === id);
  const onMap = !beer && pageFor(location.hash) === 'map';
  const onHunt = !beer && pageFor(location.hash) === 'hunt'; // card 16
  const onStyles = !beer && pageFor(location.hash) === 'styles'; // card 17
  document.body.classList.toggle('detail', Boolean(beer));
  document.body.classList.toggle('on-map', onMap);
  document.body.classList.toggle('on-hunt', onHunt);
  document.body.classList.toggle('on-styles', onStyles);
  // Card 16: the bar is Beers · Rate · Hunt List; the rated-beers map belongs to Beers.
  $('#tab-beers').classList.toggle('on', !onHunt);
  $('#tab-hunt').classList.toggle('on', onHunt);
  if (onHunt) $('#tab-hunt').setAttribute('aria-current', 'page'); else $('#tab-hunt').removeAttribute('aria-current');
  if (!onHunt) $('#tab-beers').setAttribute('aria-current', 'page'); else $('#tab-beers').removeAttribute('aria-current');
  $('#map-page').hidden = !onMap;
  $('#hunt-page').hidden = !onHunt;
  $('#styles-page').hidden = !onStyles;
  if (!onStyles) closeStyleCard(true);
  const list = $('#beers');
  if (onStyles) {
    stopPhotos();
    list.replaceChildren();
    renderStyles();
  } else if (onHunt) {
    stopPhotos();
    list.replaceChildren();
    renderHunt();
  } else if (onMap) {
    stopPhotos();
    list.replaceChildren();
    renderMapPage();
  } else if (beer) {
    // Keep an open rating form (and what's typed in it) across live updates.
    const open = list.querySelector('.rate-form');
    const openForm = state.openRate === beer.id && open && (open.dataset.editing || null) === state.editing && open;
    // Typing in a form shouldn't lose focus (and close the phone keyboard) when a live update re-renders.
    const focused = list.contains(document.activeElement) && document.activeElement.matches('input[name]') ? document.activeElement : null;
    const caret = focused && typeof focused.selectionStart === 'number' ? [focused.selectionStart, focused.selectionEnd] : null;
    list.replaceChildren(beerDetail(beer, openForm));
    if (focused && focused.isConnected && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
      if (caret) try { focused.setSelectionRange(...caret); } catch { /* not a text field */ }
    }
  } else {
    stopPhotos();
    renderControls();
    const shown = sortBeers(
      filterBeers(state.beers, state.ratings, { query: state.query, chip: state.chip, who: state.who }, ratedByMe),
      state.ratings, state.sort, state.who);
    list.replaceChildren(...shown.map(beerRow));
    $('#count').textContent = countLabel(shown.length);
    if (state.beers.length && !shown.length) $('#status').textContent = 'No beers match.';
    else if (state.beers.length) $('#status').textContent = '';
  }
}

// ---- Sort and filter controls (card 03) ----
function ratedByMe(beer, beerRatings) {
  if (state.member) return beerRatings.some((r) => r.role === state.member.role);
  const mine = myRatingIds();
  return beerRatings.some((r) => mine.has(r.id));
}

// Card 08: one quiet line (count, Sort, Filter) that opens a bottom sheet; an active filter shows as a chip.
const CHEVRON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>';
const FILTER_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"></path></svg>';
function setPref(key, value) {
  state[key] = value;
  savePrefs(safeStorage(), { sort: state.sort, chip: state.chip, who: state.who });
  // Re-rendering replaces the pills; keep keyboard focus on the one just picked.
  const inSheet = !$('#sheet').hidden;
  renderBeers();
  if (inSheet) $(`#${{ sort: 'sorts', chip: 'chips', who: 'whos' }[key]} .pill.on`)?.focus();
}
function renderControls() {
  const pills = (container, options, current, key) => {
    container.replaceChildren(...Object.entries(options).map(([value, label]) => {
      const b = button(label, value === current ? 'pill on' : 'pill', () => setPref(key, value));
      b.setAttribute('aria-pressed', String(value === current));
      return b;
    }));
  };
  pills($('#sorts'), SORTS, state.sort, 'sort');
  pills($('#chips'), CHIPS, state.chip, 'chip');
  pills($('#whos'), WHO, state.who, 'who');
  $('#sort-btn').innerHTML = `Sort: ${esc(SORTS[state.sort] || SORTS.score)} ${CHEVRON}`;
  const chipOn = state.chip && state.chip !== 'all';
  const whoOn = state.who && state.who !== 'all';
  const filtered = chipOn || whoOn;
  $('#filter-btn').innerHTML = `${FILTER_ICON}Filter${filtered ? ` (${(chipOn ? 1 : 0) + (whoOn ? 1 : 0)})` : ''}`;
  const active = $('#active-filter');
  active.replaceChildren();
  const X = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" role="img" aria-label="Clear filter"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
  if (chipOn) {
    const chip = button(CHIPS[state.chip], 'chip', () => setPref('chip', 'all'));
    chip.insertAdjacentHTML('beforeend', X);
    active.append(chip);
  }
  if (whoOn) {
    const chip = button(`${WHO[state.who]} ratings`, 'chip', () => setPref('who', 'all'));
    chip.insertAdjacentHTML('beforeend', X);
    active.append(chip);
  }
}

let sheetOpener = null;
function openSheet(ev) {
  sheetOpener = ev?.currentTarget || $('#sort-btn');
  $('#sheet').hidden = false;
  $('#sheet .pill.on')?.focus();
}
function closeSheet() {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = true;
  (sheetOpener || $('#sort-btn')).focus();
}
$('#sort-btn').addEventListener('click', openSheet);
$('#filter-btn').addEventListener('click', openSheet);
$('#sheet .done').addEventListener('click', closeSheet);
$('#sheet .sheet-backdrop').addEventListener('click', closeSheet);
// While the sheet is open: Escape closes it, and Tab stays inside it.
document.addEventListener('keydown', (ev) => {
  if ($('#sheet').hidden) return;
  if (ev.key === 'Escape') { closeSheet(); return; }
  if (ev.key !== 'Tab') return;
  const items = [...$('#sheet .sheet-panel').querySelectorAll('button')];
  const first = items[0];
  const last = items[items.length - 1];
  if (!$('#sheet .sheet-panel').contains(document.activeElement)) { ev.preventDefault(); first.focus(); }
  else if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
});

// ---- The bottle-cap Rate button: twists, then opens Add a beer ----
function crown(cx, cy) {
  const pts = [];
  for (let i = 0; i <= 252; i++) {
    const t = (i / 252) * Math.PI * 2;
    const r = 36.5 + 2.6 * Math.cos(21 * t);
    pts.push(`${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}
$('#cap .cap-crown').setAttribute('d', crown(40, 40));
$('#cap .cap-shadow').setAttribute('d', crown(43, 43));
$('#cap').addEventListener('click', () => {
  // A little twist that springs back, so the plus always ends upright.
  const cap = $('#cap');
  cap.classList.remove('twist');
  void cap.offsetWidth; // restart the animation on every tap
  cap.classList.add('twist');
  if (pageFor(location.hash) !== 'list') location.hash = '#';
  const add = $('#add-beer');
  add.open = true;
  requestAnimationFrame(() => {
    add.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (state.member) add.querySelector('[name=name]').focus({ preventScroll: true });
  });
});

$('#search').addEventListener('input', (ev) => { state.query = ev.target.value; renderBeers(); });

// ---- Install and offline (card 03, AC4) ----
if ('serviceWorker' in navigator && !useEmulator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* app still works without it */ });
}

function ratingsFor(beer) {
  return state.ratings.filter((r) => r.beerId === beer.id).sort((a, b) => time(a) - time(b));
}

function beerRow(beer) {
  const li = el('li', 'beer-row');
  const a = el('a');
  a.href = `#beer/${encodeURIComponent(beer.id)}`;
  a.append(thumbFor(beer));
  const meta = [beer.brewery, beer.style].filter(Boolean).join(' · ');
  // Card 08: Derek's glass (green) then Drew's (orange), filling 10 to 100.
  const glasses = rowGlasses(beer, ratingsFor(beer)).map((g) => `
      <span class="glass ${g.role}" role="img" aria-label="${esc(g.label)}">
        <span class="cup"><span class="fill" style="height:${g.fill}"></span><i></i><i></i><i></i></span>
        <span class="n" aria-hidden="true">${scoreHtml(g.text)}</span>
      </span>`).join('');
  a.insertAdjacentHTML('beforeend', `
    <span class="row-text"><strong>${esc(beer.name)}</strong><span class="muted">${esc(meta)}</span></span>
    <span class="glasses">${glasses}</span>`);
  li.append(a);
  return li;
}

// Reuse each thumbnail <img> across re-renders.
const thumbCache = new Map();
function thumbFor(beer) {
  const t = state.thumbs?.get(beer.id);
  if (!t) {
    const empty = el('span', 'thumb empty');
    empty.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"></rect><path d="M7 7h10"></path></svg>';
    return empty;
  }
  const key = `${beer.id}/${t.photoId}`;
  let img = thumbCache.get(key);
  if (!img) {
    img = el('img', 'thumb');
    img.src = t.data;
    img.alt = '';
    img.width = 44;
    img.height = 56;
    thumbCache.set(key, img);
  }
  return img;
}

// Card 14: a score with its ".5" drawn smaller, so whole and half scores line up.
function scoreHtml(text) {
  const { whole, frac } = scoreParts(text);
  return `${esc(whole)}${frac ? `<span class="frac">${esc(frac)}</span>` : ''}`;
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** A big Derek or Drew number. With `roll`, it rolls like an odometer (card 08), as in the Reveal view (card 14). */
function bigScore(g, roll = false) {
  const big = el('span', 'big');
  big.setAttribute('role', 'img');
  big.setAttribute('aria-label', g.label);
  if (!roll || g.text === '?' || reduceMotion()) {
    big.innerHTML = scoreHtml(g.text);
    return big;
  }
  const { whole, frac } = scoreParts(g.text);
  const cols = rollDigits(whole + frac, g.role === 'drew' ? 350 : 0); // Drew's lands a beat after Derek's
  let target = big;
  cols.forEach((c, i) => {
    if (i === whole.length) { target = el('span', 'frac'); big.append(target); } // the ".5" part, drawn smaller
    if (!c.digit) { const s = el('span'); s.textContent = c.ch; target.append(s); return; }
    const odo = el('span', 'odo');
    const col = el('span', 'col');
    col.setAttribute('aria-hidden', 'true');
    for (let n = 0; n < 20; n++) { const d = el('span'); d.textContent = String(n % 10); col.append(d); }
    col.style.transitionDelay = `${c.delayMs}ms`;
    odo.append(col);
    target.append(odo);
    // Start at 0, then roll to the digit on the next frame.
    requestAnimationFrame(() => requestAnimationFrame(() => { col.style.transform = `translateY(${-c.stop * 64}px)`; }));
  });
  return big;
}

// ---- Card 14: the Reveal view. A full screen of its own, so the roll can't happen out of sight. ----
function openRevealView(beer) {
  if (document.querySelector('.reveal-view')) return;
  const shownBeer = { ...beer, revealed: true };
  const ratings = ratingsFor(beer);
  const view = el('div', 'reveal-view');
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-labelledby', 'reveal-title');
  view.innerHTML = `
    <div class="reveal-card">
      <p class="kicker">The reveal</p>
      <h2 id="reveal-title">${esc(beer.name)}</h2>
      <p class="meta">${esc(beer.brewery || '')}</p>
      <div class="duo"></div>
      <div class="scores reveal-after">
        <div class="score"><span class="n">${scoreHtml(formatScore(familyScore(ratings)))}</span><span class="l">Drew + Derek</span></div>
        <div class="score"><span class="n">${scoreHtml(formatScore(combinedScore(ratings)))}</span><span class="l">All scores</span></div>
      </div>
    </div>`;
  const duo = view.querySelector('.duo');
  for (const g of rowGlasses(shownBeer, ratings)) {
    const box = el('div', `who ${g.role}`);
    box.innerHTML = `<span class="l">${esc(g.name)}</span>`;
    box.append(bigScore(g, true));
    duo.append(box);
  }
  const close = () => {
    if (!view.isConnected) return;
    view.remove();
    document.body.classList.remove('revealing');
    window.removeEventListener('popstate', close);
    window.scrollTo(0, 0);
    document.querySelector('.beer .back')?.focus({ preventScroll: true });
  };
  // The phone's Back button closes the view instead of leaving the beer's page.
  history.pushState({ reveal: beer.id }, '');
  window.addEventListener('popstate', close);
  const done = button('Done', 'done reveal-done', () => { close(); history.back(); });
  view.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') done.click(); });
  // Card 21: guests' scores stay tucked away until someone asks to see them.
  const guests = ratings.filter((r) => r.role === 'guest')
    .sort((a, b) => String(a.raterName).localeCompare(String(b.raterName)));
  if (guests.length) {
    const list = el('ul', 'guest-scores');
    list.hidden = true;
    for (const r of guests) {
      const li = el('li');
      li.innerHTML = `<span class="guest-name">${esc(r.raterName)}${r.counts === false ? ' <span class="tag">not counted</span>' : ''}</span><span class="guest-n">${scoreHtml(formatScore(r.total))}</span>`;
      list.append(li);
    }
    const show = button('Show guest scores', 'text-link guest-toggle', () => {
      list.hidden = !list.hidden;
      show.textContent = list.hidden ? 'Show guest scores' : 'Hide guest scores';
      show.setAttribute('aria-expanded', String(!list.hidden));
    });
    show.setAttribute('aria-expanded', 'false');
    view.querySelector('.reveal-card').append(show, list);
  }
  view.querySelector('.reveal-card').append(done);
  document.body.append(view);
  document.body.classList.add('revealing');
  done.focus({ preventScroll: true });
}

function isMine(r) {
  if (state.member) return r.role === state.member.role && r.uid === state.user?.uid;
  return myRatingIds().has(r.id);
}

function beerDetail(entered, openForm) {
  const { beer, sources } = applyFillIns(hunt?.data ? applyHuntFill(entered, hunt.data) : entered, state.fillIns); // cards 19 and 20: blanks only
  if (state.photoWatch?.beerId !== beer.id) {
    stopPhotos();
    const unsub = store.watchPhotos(beer.id,
      (photos, fromCache) => {
        state.photos = photos;
        state.photosFromCache = fromCache;
        state.photosFor = beer.id;
        state.photoError = null;
        renderBeers();
        ensureThumb(beer.id);
      },
      () => { state.photoError = "Couldn't load photos."; renderBeers(); });
    state.photoWatch = { beerId: beer.id, unsub };
  }
  const ratings = ratingsFor(beer);
  const shown = visibleRatings(beer, ratings, isMine);
  const revealed = isRevealed(beer);
  const li = el('li', 'panel beer');
  li.dataset.beer = beer.id;
  const meta = beerMeta(beer); // card 15 adds IBU; blanks are skipped
  const fam = revealed ? scoreHtml(formatScore(familyScore(ratings))) : '?';
  const comb = revealed ? scoreHtml(formatScore(combinedScore(ratings))) : '?';
  li.innerHTML = `
    <a href="#" class="back">${esc(state.backLabel || backLabel(''))}</a>
    <div class="title-row"><h2>${esc(beer.name)}</h2></div>
    <p class="meta">${esc(meta)}</p>${flavorChipsHtml(beer)}${sourceLinksHtml(sources)}
    <div class="duo"></div>
    <div class="scores">
      <div class="score"><span class="n">${fam}</span><span class="l">Drew + Derek</span></div>
      <div class="score"><span class="n">${comb}</span><span class="l">All scores</span></div>
    </div>`;
  // Card 13: Derek or Drew can fix the name, brewery, style and ABV.
  if (state.member && state.editingBeer === beer.id) {
    li.querySelector('.title-row').replaceWith(beerEditForm(entered));
    li.querySelector('.meta').remove();
    li.querySelector('.flavor-chips')?.remove();
    li.querySelector('.fill-source')?.remove();
  } else if (state.member) {
    const edit = button('edit', 'text-link beer-edit-link', () => { state.editingBeer = beer.id; renderBeers(); document.querySelector('.beer-edit [name=name]')?.focus(); });
    edit.setAttribute('aria-label', 'Edit beer details');
    li.querySelector('.title-row').append(edit);
  }
  // Card 08: Derek's and Drew's scores, big. Card 14: when Reveal happens while you're on this page
  // (your tap or the other phone's), the Reveal view opens and the numbers roll there.
  const prev = state.seenRevealed.get(beer.id);
  if (prev === false && revealed) setTimeout(() => openRevealView(beer));
  state.seenRevealed.set(beer.id, revealed);
  const duo = li.querySelector('.duo');
  for (const g of rowGlasses(beer, ratings)) {
    const box = el('div', `who ${g.role}`);
    box.innerHTML = `<span class="l">${esc(g.name)}</span>`;
    box.append(bigScore(g));
    duo.append(box);
  }
  // Back to the list without leaving an extra history entry, so the phone's Back button stays sensible.
  li.querySelector('.back').addEventListener('click', (ev) => {
    ev.preventDefault();
    if (state.cameFromList) history.back();
    else location.replace('#');
  });
  li.append(photoSection(beer));
  if (!revealed) {
    const note = el('p', 'muted blind-note');
    note.textContent = 'Blind: scores stay hidden until Derek or Drew presses Reveal.';
    li.append(note);
  }

  const ul = el('ul', 'ratings');
  for (const r of shown) ul.append(ratingRow(r, beer));
  if (shown.length) li.append(ul);

  if (state.member && canReveal(beer, ratings)) {
    const b = button('Reveal scores', 'reveal', async () => {
      if (!confirm(`Reveal everyone's scores for ${beer.name}? This can't be undone.`)) return;
      b.disabled = true;
      try { await store.reveal(beer.id); } catch (e) { alert(friendly(e)); b.disabled = false; }
    });
    li.append(b);
  }

  if (state.openRate === beer.id) {
    li.append(openForm || rateForm(beer));
  } else {
    li.append(button('Rate this beer', '', () => { state.openRate = beer.id; state.editing = null; renderBeers(); }));
  }
  li.append(mapCard(beer));
  setTimeout(() => ensureBrewery(beer)); // after this render, since it re-renders
  return li;
}

// ---- Photos (card 04). Only the open beer's photos are downloaded. ----
// Reuse each photo's <img> across re-renders, so live updates don't re-decode full-size images.
const imgCache = new Map();
function photoImg(ph, beer) {
  let img = imgCache.get(ph.id);
  if (!img) {
    img = document.createElement('img');
    img.src = ph.data;
    img.alt = `Photo of ${beer.name}`;
    img.loading = 'lazy';
    imgCache.set(ph.id, img);
  }
  return img;
}

function stopPhotos() {
  imgCache.clear();
  state.photoWatch?.unsub();
  state.photoWatch = null;
  state.photos = [];
  state.photosFor = null;
}

function photoSection(beer) {
  const wrap = el('div', 'photos');
  const strip = el('div', 'photo-strip');
  for (const ph of state.photos || []) {
    const fig = el('figure', 'photo');
    fig.append(photoImg(ph, beer));
    if (state.member) {
      // Card 14: a small text link under the photo, not on top of it.
      const cap = el('figcaption');
      fig.append(cap);
      cap.append(button('delete photo', 'text-link photo-del', async () => {
        if (!confirm('Delete this photo? This can\'t be undone.')) return;
        try { await store.deletePhoto(ph.id); } catch (e) { alert(friendly(e)); }
      }));
    }
    strip.append(fig);
  }
  if (strip.children.length) wrap.append(strip);
  // Live updates rebuild the view; keep the strip where the user had swiped it.
  const prevScroll = document.querySelector('.photo-strip')?.scrollLeft || 0;
  if (prevScroll) requestAnimationFrame(() => { strip.scrollLeft = prevScroll; });
  if (state.photoError) {
    const err = el('p', 'error');
    err.textContent = state.photoError;
    wrap.append(err);
  }

  const pick = el('label', 'add-photo');
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.disabled = Boolean(state.photoBusy); // one upload at a time
  const label = el('span');
  label.textContent = state.photoBusy ? 'Adding photo…' : '📷 Add photo';
  pick.append(input, label);
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file || state.photoBusy) return;
    state.photoBusy = true;
    input.disabled = true;
    label.textContent = 'Adding photo…';
    try {
      const data = await shrinkPhoto(file);
      await store.addPhoto({ beerId: beer.id, data, addedBy: currentName() || 'Guest' });
      ensureThumb(beer.id);
    } catch (e) {
      alert(friendly(e));
    } finally {
      state.photoBusy = false;
      renderBeers();
    }
  });
  wrap.append(pick);
  return wrap;
}

function beerEditForm(beer) {
  // Reuse the open form so typing survives live updates.
  const existing = document.querySelector(`.beer-edit[data-beer="${CSS.escape(beer.id)}"]`);
  if (existing) return existing;
  const form = el('form', 'beer-edit');
  form.dataset.beer = beer.id;
  form.noValidate = true;
  form.innerHTML = `
    <label>Name <input name="name" autocomplete="off"></label>
    <label>Brewery <input name="brewery" autocomplete="off"></label>
    <label>Style <span class="opt">(optional)</span> <input name="style" autocomplete="off"></label>
    <div class="num-pair">
      <label>ABV % <span class="opt">(optional)</span> <input name="abv" inputmode="decimal" autocomplete="off"></label>
      <label>IBU <span class="opt">(optional)</span> <input name="ibu" inputmode="numeric" autocomplete="off"></label>
    </div>
    ${flavorPickerHtml('edit')}
    <p class="error" role="alert"></p>
    <div class="row"><button type="submit" class="small">Save</button><button type="button" class="text-link cancel">cancel</button><button type="button" class="text-link danger beer-delete">delete beer</button></div>`;
  form.elements.name.value = beer.name || '';
  form.elements.brewery.value = beer.brewery || '';
  form.elements.style.value = beer.style || '';
  form.elements.abv.value = beer.abv ?? '';
  form.elements.ibu.value = beer.ibu ?? '';
  for (const box of form.querySelectorAll('input[name=flavors]')) box.checked = (beer.flavors || []).includes(box.value);
  wirePicker(form);
  form.querySelector('.cancel').addEventListener('click', () => { state.editingBeer = null; renderBeers(); $('.beer-edit-link')?.focus(); });
  // Card 23: delete the whole beer.
  form.querySelector('.beer-delete').addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const n = state.ratings.filter((r) => r.beerId === beer.id).length;
    if (!confirm(`Delete ${beer.name}? Everyone's ratings (${n}) and photos go with it. This can't be undone.`)) return;
    btn.disabled = true;
    try {
      stopPhotos(); // so the open page doesn't react to its photos disappearing
      await store.deleteBeer(beer.id);
      state.editingBeer = null;
      if (currentBeerId() === beer.id) location.replace('#');
    } catch (e) {
      // The form may already be gone (the screen updates before the database answers), so use a popup.
      alert(friendly(e));
      btn.disabled = false;
      renderBeers();
    }
  });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.error');
    const save = form.querySelector('[type=submit]');
    err.textContent = '';
    save.disabled = true;
    try {
      await store.editBeer(beer.id, beerFormData(form));
      state.editingBeer = null;
      renderBeers();
      $('.beer-edit-link')?.focus();
    } catch (e) {
      err.textContent = friendly(e);
      save.disabled = false;
    }
  });
  return form;
}

function ratingRow(r, beer) {
  const row = el('li');
  const off = r.role === 'guest' && r.counts === false;
  const detail = r.hidden ? 'rated, score hidden'
    : r.scores ? CATEGORIES.map((c) => `${CATEGORY_LABELS[c]} ${r.scores[c]}`).join(', ')
    : 'total only';
  const late = ratedAfterReveal(beer, r) ? '<span class="tag">rated after reveal</span>' : '';
  const editedTag = editedLabel(r);
  const edited = editedTag ? `<span class="tag">${esc(editedTag)}</span>` : '';
  row.innerHTML = `
    <span class="name ${off ? 'off' : ''}">${esc(r.raterName)} ${r.role === 'guest' ? '<span class="tag">guest</span>' : ''}
      ${r.seed ? '<span class="tag">seed</span>' : ''} ${late} ${edited}<br><span class="muted" style="font-size:0.8rem">${esc(detail)}</span></span>
    <span class="t ${off ? 'off' : ''}">${r.hidden ? '✓' : formatScore(r.total)}</span>`;
  if (r.role === 'guest' && state.member && isRevealed(beer)) {
    // Card 13: a text toggle, "counts" / "doesn't count".
    const counts = r.counts !== false;
    const t = button(counts ? 'counts' : "doesn't count", `text-link counts ${counts ? '' : 'off'}`, async () => {
      t.disabled = true;
      try { await store.setCounts(r.id, !counts); } catch (e) { alert(friendly(e)); } finally { t.disabled = false; }
    });
    t.setAttribute('aria-pressed', String(counts));
    t.setAttribute('aria-label', `${r.raterName}'s rating ${counts ? 'counts' : "doesn't count"} in the All scores number. Tap to change.`);
    row.append(t);
  }
  // Card 05: Edit and Delete, family only. Card 14: edit anyone's rating once the beer is revealed.
  const can = ratingActions(r, state.member, beer);
  if (can.edit || can.del) {
    const acts = el('span', 'row-actions');
    if (can.edit) {
      const edit = button('edit', 'text-link', () => {
        state.openRate = beer.id;
        state.editing = r.id;
        renderBeers();
      });
      edit.setAttribute('aria-label', `Edit ${r.raterName}'s rating`);
      acts.append(edit);
    }
    if (can.del) {
      const del = button('delete', 'text-link danger', async () => {
        if (!confirm(`Delete ${r.raterName}'s rating of ${beer.name}? This can't be undone.`)) return;
        del.disabled = true;
        try {
          await store.deleteRating(r.id);
          if (state.editing === r.id) { state.editing = null; state.openRate = null; renderBeers(); }
        } catch (e) { alert(friendly(e)); del.disabled = false; }
      });
      acts.append(del);
    }
    row.append(acts);
  }
  return row;
}

// ---- Rating form ----
function rateForm(beer) {
  const form = $('#rate-template').content.firstElementChild.cloneNode(true);
  // Card 05: editing one of your own ratings reuses this form, filled with the saved scores.
  const editing = state.editing && state.ratings.find((r) => r.id === state.editing && r.beerId === beer.id);
  // The rating may have vanished (say, deleted on another phone): fall back to a fresh form.
  if (!editing) state.editing = null;
  if (editing) form.dataset.editing = editing.id;
  const nameBox = form.querySelector('.guest-name');
  if (state.member) nameBox.remove();
  else form.querySelector('[name=raterName]').value = savedGuestName();

  // Card 08: a snap slider per category (1 to 10 in half steps). It counts only once it's been moved.
  const sliders = form.querySelector('.sliders');
  for (const cat of CATEGORIES) {
    const box = el('label', 'slider untouched');
    box.innerHTML = `
      <span class="head"><span class="lab">${esc(CATEGORY_LABELS[cat])}<small>×${WEIGHTS[cat]}</small></span>
      <span class="val" aria-hidden="true">–</span></span>`;
    const range = document.createElement('input');
    range.type = 'range';
    range.name = cat;
    range.min = String(SCORE_STEPS[0]);
    range.max = String(SCORE_STEPS[SCORE_STEPS.length - 1]);
    range.step = '0.5';
    range.value = '5.5';
    range.dataset.touched = '';
    const show = () => {
      const touched = range.dataset.touched === '1';
      box.classList.toggle('untouched', !touched);
      box.querySelector('.val').textContent = sliderText(range.value, touched);
      range.setAttribute('aria-valuetext', touched ? sliderText(range.value, true) : 'not set');
    };
    const touch = () => { if (range.dataset.touched !== '1') { range.dataset.touched = '1'; show(); showTotal(); } };
    range.addEventListener('input', () => { range.dataset.touched = '1'; show(); });
    // Tapping the thumb where it already sits (5.5) fires no input event; count it as a choice too.
    range.addEventListener('pointerup', touch);
    range.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') touch(); });
    if (editing?.scores) { range.value = String(editing.scores[cat]); range.dataset.touched = '1'; }
    show();
    const ticks = el('span', 'ticks');
    ticks.setAttribute('aria-hidden', 'true');
    ticks.innerHTML = '<span>1</span><span>5</span><span>10</span>';
    box.append(range, ticks);
    sliders.append(box);
  }

  const totalEl = form.querySelector('.total-value');
  const readScores = () => Object.fromEntries(CATEGORIES.map((c) => [c, form.elements[c].dataset.touched === '1' ? Number(form.elements[c].value) : null]));
  const showTotal = () => {
    try { totalEl.textContent = formatScore(computeTotal(readScores())); } catch { totalEl.textContent = '–'; }
  };
  form.addEventListener('input', showTotal);
  if (editing) {
    showTotal();
    form.querySelector('[type=submit]').textContent = 'Save changes';
    if (state.member && editing.role !== state.member.role) {
      const who = el('p', 'editing-who');
      who.textContent = `Editing ${editing.raterName}'s rating`;
      form.prepend(who);
    }
  }

  // Close this form, unless another one (say, Edit on a different rating) has opened since.
  const closeForm = () => {
    if (state.openRate !== beer.id || state.editing !== (editing ? editing.id : null)) return;
    state.openRate = null;
    state.editing = null;
    renderBeers();
  };
  form.querySelector('.cancel').addEventListener('click', closeForm);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.error');
    err.textContent = '';
    const scores = readScores();
    if (CATEGORIES.some((c) => scores[c] == null)) { err.textContent = 'Please slide all four scores.'; return; }
    const raterName = state.member ? state.member.name : form.elements.raterName.value;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      if (editing) {
        await store.editRating(editing.id, scores, state.member?.name || null);
        closeForm();
        return;
      }
      const ratingId = await store.addRating({
        beerId: beer.id,
        role: state.member ? state.member.role : 'guest',
        raterName,
        uid: state.member ? state.user.uid : null,
        scores,
      });
      if (!state.member) { rememberGuestName(raterName.trim()); rememberMyRating(ratingId); renderAuth(); }
      closeForm();
    } catch (e) {
      err.textContent = friendly(e);
      submit.disabled = false;
    }
  });
  return form;
}

// ---- Card 17: the Style Map ----
// A zoomable wheel of beer styles from data/beer-styles.json (loaded once, the first time it opens).
// Families sit in the middle, main styles around them, sub-styles in the outer ring; each slice is
// filled with the beer's color. Tap a slice for its card. #styles/<id> is the card, so Back closes it.
state.styles = null; // { data } once loaded, { error } if it couldn't be
state.stylesLoading = null;
state.styleHop = null;
function loadStyles() {
  if (!state.stylesLoading) {
    state.stylesLoading = fetch(STYLES_FILE, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((data) => {
        const problems = stylesErrors(data);
        if (problems.length) console.warn('Style Map file problems:', problems);
        state.styles = { data };
      })
      .catch((e) => { console.warn("Couldn't load the Style Map:", e?.message || e); state.styles = { error: true }; state.stylesLoading = null; })
      .finally(() => { if (pageFor(location.hash) === 'styles') renderBeers(); });
  }
  return state.stylesLoading;
}

const SVGNS = 'http://www.w3.org/2000/svg';
const WHEEL = { r0: 40, r1: 82, r2: 150, r3: 182, size: 384 };
function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}
function arcPath(r0, r1, a0, a1) {
  const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)}Z`;
}
function radialText(text, r, a0, a1, cls) {
  const mid = (a0 + a1) / 2;
  const deg = (mid * 180) / Math.PI;
  const norm = ((deg % 360) + 360) % 360;
  const rot = norm > 90 && norm < 270 ? deg + 180 : deg;
  const x = r * Math.cos(mid); const y = r * Math.sin(mid);
  const t = svgEl('text', { x: x.toFixed(2), y: y.toFixed(2), class: cls, transform: `rotate(${rot.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`, 'dominant-baseline': 'central', 'text-anchor': 'middle' });
  t.textContent = text;
  return t;
}
// Card 18: label sizes, in wheel units at full view. Labels keep the same size on screen as you zoom
// (like a map); a label that won't fit inside its slice shrinks a little, and hides if it still won't.
const LABEL_SIZE = { 2: 9.5, 3: 9 };
const LABEL_MIN = 0.72; // smallest shrink before a label hides
const LABEL_PAD = 2.5; // room left between a label and its slice's edges, in wheel units at full view
function buildWheel(data) {
  const half = WHEEL.size / 2;
  const svg = svgEl('svg', { viewBox: `${-half} ${-half} ${WHEEL.size} ${WHEEL.size}`, class: 'wheel', role: 'img', 'aria-label': 'Beer styles wheel. Families in the middle, main styles around them, sub-styles on the outside.' });
  // "Varies" slices: the guides say these come in any color, so they show the whole pale-to-black range.
  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: 'srm-varies', x1: '0', y1: '0', x2: '1', y2: '1' });
  ['#FFE699', '#F39C00', '#C35900', '#8E2900', '#4C0505'].forEach((c, i, all) => grad.append(svgEl('stop', { offset: `${(i / (all.length - 1)) * 100}%`, 'stop-color': c })));
  defs.append(grad);
  svg.append(defs);
  const rings = { 1: [WHEEL.r0, WHEEL.r1], 2: [WHEEL.r1, WHEEL.r2], 3: [WHEEL.r2, WHEEL.r3] };
  const labels = svgEl('g', { 'aria-hidden': 'true' });
  svg.wheelLabels = [];
  for (const s of wheelSlices(data)) {
    const [ra, rb] = rings[s.ring];
    const cls = `slice ring${s.ring}${s.notSourced ? ' not-sourced' : ''}${s.varies ? ' varies' : ''}`;
    svg.append(svgEl('path', { d: arcPath(ra, rb, s.a0, s.a1), fill: s.varies ? 'url(#srm-varies)' : s.fill, class: cls, 'data-id': s.id }));
    if (s.ring === 1) {
      const mid = (s.a0 + s.a1) / 2; const r = (ra + rb) / 2;
      const t = svgEl('text', { x: (r * Math.cos(mid)).toFixed(2), y: (r * Math.sin(mid)).toFixed(2), class: 'wl fam', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
      t.textContent = s.id === 'wild-sour' ? 'SOUR' : s.name.toUpperCase();
      labels.append(t);
    } else {
      const t = radialText(s.name, (ra + rb) / 2, s.a0, s.a1, `wl ${s.ring === 2 ? 'main' : 'sub'}${s.dark ? ' inv' : ''}${s.varies ? ' halo' : ''}`);
      Object.assign(t.dataset, { ra, rb, a0: s.a0, a1: s.a1 }); // its slice, for the fit check in the tests
      labels.append(t);
      svg.wheelLabels.push({ el: t, ring: s.ring, ra, rb, span: s.a1 - s.a0, f0: LABEL_SIZE[s.ring], len0: 0 });
    }
  }
  svg.append(svgEl('circle', { r: WHEEL.r0, class: 'hub' }));
  const hub = svgEl('text', { class: 'wl hubtext', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'aria-hidden': 'true' });
  hub.textContent = 'Beer';
  svg.append(labels, hub);
  return svg;
}

/**
 * Card 18: fit every slice label at zoom k (view width / full width). A label runs along the radius,
 * so its length must fit the ring's depth, and its height must fit the slice's width where the label
 * starts (the narrow, inner end). Lengths are measured once in the real font, then scaled.
 */
function fitWheelLabels(svg, k) {
  for (const L of svg.wheelLabels || []) {
    const pad = LABEL_PAD * k;
    if (!L.len0) {
      L.el.style.fontSize = `${L.f0}px`;
      L.el.style.visibility = '';
      L.len0 = L.el.getComputedTextLength() || 0;
      if (!L.len0) continue; // not on screen yet; measured next time
    }
    const size = L.f0 * k; // the same size on screen at every zoom
    const room = L.rb - L.ra - 2 * pad;
    let scale = Math.min(1, room / (L.len0 * k));
    const len = L.len0 * k * scale;
    const rIn = (L.ra + L.rb) / 2 - len / 2; // where the label starts, nearest the middle
    const width = L.span * rIn - 2 * pad; // the slice's width there
    scale = Math.min(scale, width / (size * 1.05));
    const fits = scale >= LABEL_MIN;
    L.el.style.fontSize = `${(size * Math.min(1, scale)).toFixed(3)}px`;
    L.el.style.visibility = fits ? '' : 'hidden';
    L.el.dataset.fit = fits ? 'yes' : 'no';
  }
}

// Pinch, drag, scroll or double-tap to zoom, like a map. A tap (no real movement) opens a slice.
function wheelGestures(svg) {
  const full = WHEEL.size;
  const view = { cx: 0, cy: 0, w: full };
  const pts = new Map();
  let pinch = null; let tap = null; let moved = false;
  const apply = () => {
    view.w = Math.max(70, Math.min(full, view.w));
    const lim = (full - view.w) / 2;
    view.cx = Math.max(-lim, Math.min(lim, view.cx));
    view.cy = Math.max(-lim, Math.min(lim, view.cy));
    svg.setAttribute('viewBox', `${(view.cx - view.w / 2).toFixed(2)} ${(view.cy - view.w / 2).toFixed(2)} ${view.w.toFixed(2)} ${view.w.toFixed(2)}`);
    svg.style.setProperty('--k', (view.w / full).toFixed(3)); // family and hub labels stay the same size on screen
    fitWheelLabels(svg, view.w / full); // style names show only where they fit inside their slice
  };
  const toSvg = (clientX, clientY) => {
    const r = svg.getBoundingClientRect();
    return { x: view.cx - view.w / 2 + ((clientX - r.left) / r.width) * view.w, y: view.cy - view.w / 2 + ((clientY - r.top) / r.height) * view.w };
  };
  const zoomAt = (clientX, clientY, factor) => {
    const p = toSvg(clientX, clientY);
    const w = Math.max(70, Math.min(full, view.w / factor));
    const k = w / view.w;
    view.cx = p.x + (view.cx - p.x) * k; view.cy = p.y + (view.cy - p.y) * k; view.w = w;
    apply();
  };
  svg.addEventListener('pointerdown', (ev) => {
    svg.setPointerCapture?.(ev.pointerId);
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size === 1) { tap = { x: ev.clientX, y: ev.clientY, id: ev.target?.dataset?.id || null }; moved = false; }
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; tap = null;
    }
  });
  svg.addEventListener('pointermove', (ev) => {
    const prev = pts.get(ev.pointerId);
    if (!prev) return;
    const now = { x: ev.clientX, y: ev.clientY };
    pts.set(ev.pointerId, now);
    const scale = view.w / svg.getBoundingClientRect().width;
    if (pts.size === 1) {
      if (tap && Math.hypot(now.x - tap.x, now.y - tap.y) > 8) moved = true;
      if (moved) { view.cx -= (now.x - prev.x) * scale; view.cy -= (now.y - prev.y) * scale; apply(); }
    } else if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
      view.cx -= (mx - pinch.mx) * scale; view.cy -= (my - pinch.my) * scale; // two fingers drag the map
      zoomAt(mx, my, d / pinch.d); // and spread or pinch it
      pinch.d = d; pinch.mx = mx; pinch.my = my;
    }
  });
  // One tap opens the slice after a short wait; a second tap inside that wait zooms in instead.
  let pending = null; // { timer, x, y }
  const up = (ev) => {
    const wasTap = tap && !moved && pts.size === 1 && ev.type === 'pointerup';
    pts.delete(ev.pointerId);
    if (pts.size < 2) pinch = null;
    if (wasTap) {
      if (pending && Math.hypot(ev.clientX - pending.x, ev.clientY - pending.y) < 40) {
        clearTimeout(pending.timer); pending = null;
        zoomAt(ev.clientX, ev.clientY, 2);
      } else {
        if (pending) clearTimeout(pending.timer);
        const id = tap.id;
        pending = { x: ev.clientX, y: ev.clientY, timer: setTimeout(() => { pending = null; if (id) location.hash = `#styles/${encodeURIComponent(id)}`; }, 260) };
      }
    }
    if (!pts.size) tap = null;
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomAt(ev.clientX, ev.clientY, ev.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  svg.addEventListener('dblclick', (ev) => ev.preventDefault()); // double-tap is handled above, for mouse and touch alike
  svg.refit = apply;
  apply();
}

function renderStyles() {
  const route = stylesRoute(location.hash) || { id: null };
  const status = $('#styles-status');
  const box = $('#style-wheel');
  if (!state.styles) { status.textContent = 'Loading the Style Map…'; loadStyles(); closeStyleCard(true); return; }
  if (state.styles.error) {
    status.textContent = "Couldn't load the Style Map. Check your connection and try again.";
    state.styles = null; // the next visit (or a Back and forward) tries again
    closeStyleCard(true); return;
  }
  status.textContent = '';
  const { data } = state.styles;
  if (!box.firstChild) {
    const svg = buildWheel(data);
    box.append(svg);
    wheelGestures(svg);
    // The real fonts can arrive after the first draw: measure the labels again then.
    document.fonts?.ready.then(() => { for (const L of svg.wheelLabels) L.len0 = 0; svg.refit?.(); });
    // For screen readers and keyboards: every slice as a plain link.
    $('#ns-key').hidden = !wheelSlices(data).some((s) => s.notSourced);
    const list = $('#style-links');
    for (const s of wheelSlices(data)) {
      const li = el('li'); const a = el('a');
      a.href = `#styles/${encodeURIComponent(s.id)}`; a.textContent = s.ring === 1 ? `${s.name} (family)` : s.name;
      li.append(a); list.append(li);
    }
  }
  if (route.id) openStyleCard(styleCard(data, route.id));
  else closeStyleCard(true);
}

function barHtml(b) {
  if (b.varies) return `<div class="sbar"><span class="sbar-l">${esc(b.label)}</span>
    <div><div class="sbar-track varies"></div><div class="sbar-ends"><span>${esc(b.ends[0])}</span><span>${esc(b.ends[1])}</span></div></div>
    <span class="sbar-n"><b>${esc(b.text)}</b></span></div>`;
  if (b.notSourced) return `<div class="sbar"><span class="sbar-l">${esc(b.label)}</span><div class="sbar-track empty"></div><span class="sbar-n muted">${esc(NOT_SOURCED)}</span></div>`;
  return `<div class="sbar"><span class="sbar-l">${esc(b.label)}</span>
    <div><div class="sbar-track${b.key === 'srm' ? ' ramp' : ''}"><i style="left: ${b.pct.toFixed(1)}%"></i></div>
    <div class="sbar-ends"><span>${esc(b.ends[0])}</span><span>${esc(b.ends[1])}</span></div></div>
    <span class="sbar-n"><b>${esc(b.text)}</b> <span class="muted">${esc(b.range)}</span></span></div>`;
}
let styleCardOpener = null;
let styleCardShown = null; // what the open card shows, so live updates don't rebuild it (and lose focus)
function openStyleCard(card) {
  const sheet = $('#style-sheet');
  const panel = $('#style-card');
  const sig = `${card?.id ?? ''}|${state.styleHop ?? ''}`;
  if (!sheet.hidden && styleCardShown === sig) return;
  styleCardShown = sig;
  if (!card) { panel.innerHTML = '<p>That style isn\'t on the map.</p><button type="button" class="done">Close</button>'; }
  else {
    const srmBar = card.bars.find((b) => b.key === 'srm');
    const fill = srmBar?.varies ? 'linear-gradient(135deg, #FFE699, #F39C00, #8E2900, #4C0505)' : srmBar && !srmBar.notSourced ? srmHex(srmBar.mid) : null;
    const hop = card.hops.find((h) => h.id === state.styleHop);
    panel.innerHTML = `
      <div class="sc-head">${card.line !== 'BEER FAMILY' ? `<span class="sc-cap${fill ? '' : ' not-sourced'}" style="--fill: ${fill || PAPER}" aria-hidden="true"></span>` : ''}
        <div><h2 id="style-card-name">${esc(card.name)}</h2><p class="sc-line">${esc(card.line)}</p></div></div>
      <p class="sc-def">${esc(card.definition)}</p>
      ${card.distinct.length ? `<ul class="sc-distinct">${card.distinct.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      ${card.bars.length ? `<div class="sc-bars">${card.bars.map(barHtml).join('')}</div>` : ''}
      ${card.notes.length ? `<p class="sc-notes">${card.notes.map(esc).join(' · ')}</p>` : ''}
      ${card.tags.length ? `<div class="sc-tags">${card.tags.map((t) => `<span class="sc-tag">${esc(t)}</span>`).join('')}</div>` : ''}
      ${card.hops.length ? `<p class="sc-hop-title">THE HOP NAME TELLS YOU THE FLAVOR</p>
        <div class="sc-hops">${card.hops.map((h) => `<button type="button" class="sc-hop" data-hop="${esc(h.id)}" aria-pressed="${h.id === state.styleHop}">${esc(h.name)}</button>`).join('')}</div>
        ${hop ? `<div class="sc-hop-card"><h3>${esc(hop.name)}</h3><p>${esc(hop.aroma)}</p><div class="sc-tags">${hop.tags.map((t) => `<span class="sc-tag">${esc(t)}</span>`).join('')}</div><p class="muted">${esc(hop.origin)}</p></div>` : ''}` : ''}
      ${card.source ? `<p class="sc-source">${esc(card.source)}</p>` : ''}
      <button type="button" class="done">Close</button>`;
    panel.querySelectorAll('.sc-hop').forEach((b) => b.addEventListener('click', () => {
      state.styleHop = state.styleHop === b.dataset.hop ? null : b.dataset.hop;
      openStyleCard(card);
      panel.querySelector(`.sc-hop[data-hop="${CSS.escape(b.dataset.hop)}"]`)?.focus();
    }));
  }
  panel.querySelector('.done').addEventListener('click', () => leaveStyleCard());
  if (sheet.hidden) {
    styleCardOpener = document.activeElement;
    sheet.hidden = false;
    panel.scrollTop = 0;
    panel.querySelector('.done').focus({ preventScroll: true });
  }
}
function closeStyleCard(quiet) {
  const sheet = $('#style-sheet');
  if (sheet.hidden) return;
  sheet.hidden = true;
  state.styleHop = null;
  styleCardShown = null;
  if (!quiet && styleCardOpener?.isConnected) styleCardOpener.focus();
}
// Closing the card goes back to #styles (Back would do the same).
function leaveStyleCard() {
  if (state.stylesFrom === '#styles') history.back(); else location.replace('#styles');
}
$('#style-sheet .sheet-backdrop').addEventListener('click', () => leaveStyleCard());
document.addEventListener('keydown', (ev) => {
  if ($('#style-sheet').hidden) return;
  if (ev.key === 'Escape') { leaveStyleCard(); return; }
  if (ev.key !== 'Tab') return;
  const items = [...$('#style-card').querySelectorAll('button')];
  const first = items[0]; const last = items[items.length - 1];
  if (!$('#style-card').contains(document.activeElement)) { ev.preventDefault(); first.focus(); }
  else if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
});

// ---- Helpers ----
// ---- Card 16: the Hunt List ----
// The list is a file in the repo (data/hunt-list.json). It's loaded once, the first time the tab opens.
let hunt = null; // { data } once loaded, { error } if it couldn't be
let huntLoading = null;
function loadHunt() {
  if (!huntLoading) {
    huntLoading = fetch(HUNT_FILE, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((data) => {
        const problems = huntErrors(data);
        if (problems.length) console.warn('Hunt List file problems:', problems);
        hunt = { data };
      })
      .catch((e) => { console.warn("Couldn't load the Hunt List:", e?.message || e); hunt = { error: true }; huntLoading = null; })
      .finally(() => { renderBeers(); });
  }
  return huntLoading;
}
Object.assign(state, loadHuntPrefs(safeStorage()));
loadHunt(); // card 20: beer pages use it to fill blanks, so load it up front
state.huntQuery = '';

function renderHunt() {
  const route = huntRoute(location.hash) || { view: 'map' };
  const status = $('#hunt-status');
  $('#hunt-to-map').toggleAttribute('aria-current', route.view === 'map');
  $('#hunt-to-list').toggleAttribute('aria-current', route.view === 'list');
  if (route.view === 'map') $('#hunt-to-map').setAttribute('aria-current', 'page');
  if (route.view === 'list') $('#hunt-to-list').setAttribute('aria-current', 'page');
  $('#hunt-top').hidden = route.view === 'beer';
  $('#hunt-map-view').hidden = route.view !== 'map';
  $('#hunt-list-view').hidden = route.view !== 'list';
  $('#hunt-beer-view').hidden = route.view !== 'beer';
  $('#hunt-which').value = state.huntList;
  if (!hunt) { status.textContent = 'Loading the Hunt List…'; loadHunt(); return; }
  if (hunt.error) { status.textContent = "Couldn't load the Hunt List. Check your connection and try again."; return; }
  status.textContent = '';
  const tried = triedIds(hunt.data, state.beers, state.ratings);
  if (route.view === 'map') renderHuntMap(tried);
  else if (route.view === 'list') renderHuntList(tried);
  else renderHuntBeer(route.id, tried);
}

$('#hunt-which').addEventListener('change', (ev) => {
  state.huntList = Object.hasOwn(LISTS, ev.target.value) ? ev.target.value : 'flagship';
  saveHuntPrefs(safeStorage(), state);
  renderBeers();
});
for (const [id, order] of [['#hunt-by-brewery', 'brewery'], ['#hunt-by-beer', 'beer']]) {
  $(id).addEventListener('click', () => { state.huntOrder = order; saveHuntPrefs(safeStorage(), state); renderBeers(); });
}
$('#hunt-search').addEventListener('input', (ev) => { state.huntQuery = ev.target.value; renderBeers(); });
// Back links that return without piling up history, so the phone's Back button stays sensible.
function goBack(ev, to) {
  ev.preventDefault();
  if (state.huntFrom === to) history.back(); else location.replace(to);
}
$('#map-back').addEventListener('click', (ev) => goBack(ev, pageFor(state.huntFrom) === 'list' ? state.huntFrom : '#')); // card 09: back to the list

/** The crimped bottle-cap outline, as SVG polygon points. */
function crimpPoints(size, teeth = 18) {
  const c = size / 2;
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (Math.PI * i) / teeth - Math.PI / 2;
    const r = i % 2 ? c - 5 : c - 1.5;
    pts.push(`${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}
/** A brewery's bottle cap: its logo in the middle (or its initials), filled with ink once something there is tried. */
function capHtml(brewery, tried, size = 44) {
  const logo = logoUrl(brewery);
  const ini = initials(brewery.name);
  const face = logo
    ? `<img src="${esc(logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-initials="${esc(ini)}">`
    : `<span class="cap-initials">${esc(ini)}</span>`;
  return `<span class="hcap${tried ? ' tried' : ''}" style="width:${size}px;height:${size}px">`
    + `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><polygon points="${crimpPoints(size)}"></polygon></svg>`
    + `<span class="hcap-face">${face}</span></span>`;
}
// A logo that won't load (moved, blocked, offline) turns into the brewery's initials.
document.addEventListener('error', (ev) => {
  const img = ev.target;
  if (img?.tagName === 'IMG' && img.dataset.initials && img.closest('.hcap')) {
    const span = el('span', 'cap-initials');
    span.textContent = img.dataset.initials;
    img.replaceWith(span);
  }
}, true);

function hadIt() { return '<span class="had-it">HAD IT</span>'; }
function huntMeta(x) {
  return [x.style, x.abv != null && x.abv !== '' ? `${x.abv}%` : null].filter(Boolean).join(' · ');
}
function huntBeerHref(x) { return `#hunt/beer/${encodeURIComponent(x.id)}`; }

// AC2: Map A. One cap per brewery; nearby caps pile up and split apart as you zoom in.
let huntMap = null; // { map, group, sig }
let clusterLoading = null;
function loadCluster(L) {
  if (L.markerClusterGroup) return Promise.resolve(L);
  if (!clusterLoading) {
    clusterLoading = new Promise((resolve, reject) => {
      const js = document.createElement('script');
      js.src = 'vendor/leaflet.markercluster-global.js';
      js.onload = () => (window.L.markerClusterGroup ? resolve(window.L) : reject(new Error('No cluster')));
      js.onerror = () => { clusterLoading = null; reject(new Error("Couldn't load the map.")); };
      document.head.append(js);
    });
  }
  return clusterLoading;
}
function renderHuntMap(tried) {
  const caps = mapCaps(hunt.data, state.huntList, tried);
  const box = $('#hunt-map');
  loadLeaflet().then(loadCluster).then((L) => {
    if (huntRoute(location.hash)?.view !== 'map') return;
    box.classList.remove('map-failed');
    if (!huntMap) {
      box.textContent = '';
      const map = L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, zoomSnap: 0.25 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      map.on('popupopen', (e) => e.popup.getElement()?.querySelector('.pin-pop a')?.focus({ preventScroll: true }));
      huntMap = { map, group: null, sig: null, fitted: null };
    }
    huntMap.map.invalidateSize();
    const sig = JSON.stringify([state.huntList, caps.map((c) => c.brewery.id), [...tried].sort()]); // popups show HAD IT per beer
    if (sig !== huntMap.sig) {
      huntMap.sig = sig;
      huntMap.group?.remove();
      const group = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        iconCreateFunction: (cluster) => {
          const n = cluster.getChildCount();
          return L.divIcon({
            className: 'hunt-pile',
            html: `<span class="pile" role="img" aria-label="${n} breweries here. Zoom in"><span class="pile-back"></span><span class="pile-back two"></span><span class="pile-top">${n}</span></span>`,
            iconSize: [56, 56], iconAnchor: [28, 28],
          });
        },
      });
      for (const c of caps) {
        const label = `${c.brewery.name}, ${placeOf(c.brewery)}${c.tried ? ', tried' : ''}`;
        const icon = L.divIcon({ className: 'hunt-cap', html: capHtml(c.brewery, c.tried), iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -18] });
        const marker = L.marker([c.brewery.lat, c.brewery.lng], { icon, title: label, keyboard: true })
          .bindPopup(() => huntPopup(c, tried), { maxWidth: 270, minWidth: 210 });
        marker.breweryId = c.brewery.id;
        group.addLayer(marker);
      }
      group.addTo(huntMap.map);
      huntMap.group = group;
      for (const layer of group.getLayers()) layer.getElement()?.setAttribute('aria-label', layer.options.title);
    }
    if (huntMap.fitted !== state.huntList && caps.length) {
      huntMap.fitted = state.huntList;
      huntMap.map.fitBounds(caps.map((c) => [c.brewery.lat, c.brewery.lng]), { padding: [30, 30], maxZoom: 9 });
    }
    // "Show on map" from a beer page opens that brewery's cap.
    if (state.huntFocus) {
      const target = huntMap.group.getLayers().find((m) => m.breweryId === state.huntFocus);
      state.huntFocus = null;
      if (target) huntMap.group.zoomToShowLayer(target, () => target.openPopup());
    }
  }).catch(() => {
    box.classList.add('map-failed');
    box.textContent = "Couldn't load the map. The list still works.";
  });
}
function huntPopup(c, tried) {
  const wrap = el('div', 'pin-pop');
  wrap.innerHTML = `<span class="pop-name">${esc(c.brewery.name)}</span><span class="pop-place">${esc(placeOf(c.brewery))}</span>`;
  const ul = el('ul');
  for (const x of c.beers) {
    const li = el('li');
    li.innerHTML = `<a href="${huntBeerHref(x)}"><span class="pop-beer">${esc(x.name)}<small>${esc(huntMeta(x))}</small></span>${tried.has(x.id) ? hadIt() : ''}</a>`;
    ul.append(li);
  }
  wrap.append(ul);
  return wrap;
}

// Extended picks: a divider, then more beers to try at the brewery, light to dark. They are not on the list,
// so each one links out to its Untappd page instead of a beer page.
function moreToTryHtml(picks) {
  if (!picks.length) return '';
  const row = (x) => {
    const href = typeof x.source_url === 'string' && /^https:\/\//.test(x.source_url) ? x.source_url : null;
    const body = `<span class="hunt-text"><strong>${esc(x.name)}</strong><span class="muted">${esc(huntMeta(x))}</span>`
      + `<span class="hunt-chips">${extendedChips(x).map((c) => `<span class="tag">${esc(c)}</span>`).join('')}</span></span>`;
    return `<li>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${body}</a>` : `<span class="hunt-more-row">${body}</span>`}</li>`;
  };
  return `<div class="hunt-more"><p class="hunt-more-head">More to try <span class="muted">· light to dark</span></p><ul>${picks.map(row).join('')}</ul></div>`;
}

// AC3: the list, by brewery (List A) or by beer (List C).
function renderHuntList(tried) {
  $('#hunt-by-brewery').setAttribute('aria-pressed', String(state.huntOrder === 'brewery'));
  $('#hunt-by-beer').setAttribute('aria-pressed', String(state.huntOrder === 'beer'));
  if ($('#hunt-search').value !== state.huntQuery) $('#hunt-search').value = state.huntQuery;
  const box = $('#hunt-items');
  const rows = byBeer(hunt.data, state.huntList, state.huntQuery);
  if (state.huntOrder === 'beer') {
    $('#hunt-count').textContent = countLabel(rows.length);
    box.innerHTML = `<ol class="hunt-beers">${rows.map(({ beer: x, brewery }) => `
      <li><a class="hunt-card" href="${huntBeerHref(x)}">
        <span class="rank">${esc(x.rank)}</span>${capHtml(brewery, tried.has(x.id), 40)}
        <span class="hunt-text"><strong>${esc(x.name)}</strong><span class="muted">${esc([brewery.name, brewery.city].filter(Boolean).join(' · '))}</span></span>
        <span class="hunt-side">${x.abv != null && x.abv !== '' ? `<span class="abv">${esc(x.abv)}%</span>` : ''}${x.style ? `<span class="tag">${esc(x.style_family || x.style)}</span>` : ''}</span>
        ${tried.has(x.id) ? hadIt() : ''}</a></li>`).join('')}</ol>`;
  } else {
    const groups = byBrewery(hunt.data, state.huntList, state.huntQuery);
    $('#hunt-count').textContent = `${groups.length} ${groups.length === 1 ? 'brewery' : 'breweries'}`;
    box.innerHTML = groups.map(({ brewery, beers }) => `
      <section class="panel hunt-brewery">
        <div class="hunt-brewery-head">${capHtml(brewery, beers.some((x) => tried.has(x.id)), 38)}
          <div><h3>${esc(brewery.name)}</h3><span class="muted">${esc(placeOf(brewery))}</span></div></div>
        <ul>${beers.map((x) => `<li><a href="${huntBeerHref(x)}"><span class="hunt-text"><strong>${esc(x.name)}</strong><span class="muted">${esc(huntMeta(x))}</span></span>${tried.has(x.id) ? hadIt() : ''}</a></li>`).join('')}</ul>
        ${moreToTryHtml(extendedFor(hunt.data, state.huntList, brewery.id))}
      </section>`).join('');
  }
  if (!rows.length) box.innerHTML = `<p class="muted">${state.huntQuery ? 'Nothing on this list matches.' : 'This list is empty.'}</p>`;
}

// AC5: one beer's page. Blank fields are left out entirely.
function renderHuntBeer(id, tried) {
  const box = $('#hunt-beer-view');
  const page = beerPage(hunt.data, id);
  if (!page) { box.innerHTML = '<a href="#hunt/list" class="back">← Hunt List</a><p class="muted">That beer isn\'t on the Hunt List.</p>'; return; }
  const { beer: x, brewery } = page;
  const had = tried.has(x.id);
  const mini = (r) => `<a class="hunt-mini" href="${huntBeerHref(r)}">${capHtml(r.brewery || { name: '?' }, tried.has(r.id), 36)}<strong>${esc(r.name)}</strong><span class="muted">${esc(r.brewery?.name || '')}</span>${tried.has(r.id) ? hadIt() : ''}</a>`;
  const back = state.huntBack || '#hunt/list';
  box.innerHTML = `
    <div class="panel hunt-detail">
      <a href="${esc(back)}" class="back">← Hunt List</a>
      <p class="hunt-kicker"><span>${esc(page.listLabel.toUpperCase())} · #${esc(x.rank)}</span>${had ? hadIt() : ''}</p>
      <div class="hunt-title">${capHtml(brewery || { name: '?' }, had, 56)}<div><h2>${esc(x.name)}</h2><p class="muted">${esc([brewery?.name, placeOf(brewery)].filter(Boolean).join(' · '))}</p></div></div>
      ${flavorChipsHtml({ flavors: page.flavors })}
      ${page.description ? `<p class="hunt-desc">${esc(page.description)}</p>` : ''}
      ${page.facts.length ? `<dl class="hunt-facts">${page.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${page.awards.length ? `<h3>Awards</h3><ul class="hunt-awards">${page.awards.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
      ${page.release ? `<div class="hunt-release">${page.release.main ? `<strong>${esc(page.release.main)}</strong>` : ''}${page.release.variants ? `<span class="muted">${esc(page.release.variants)}</span>` : ''}</div>` : ''}
      <div class="hunt-rate"><button type="button" class="rate-it">${had ? 'Open in Beerscore' : 'Rate it in Beerscore'}</button>
        <p class="muted">${had ? "You've had this one. It's checked off for both of you." : 'Rating it checks it off the list for both of you.'}</p></div>
      ${page.similar.length ? `<h3>If you liked this</h3><div class="hunt-similar">${page.similar.map(mini).join('')}</div>` : ''}
      ${page.stepUp ? `<h3>Step up</h3>${mini(page.stepUp)}` : ''}
      <h3>Where to find it</h3>
      <div class="hunt-links">${page.links.map(([t, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('')}<a href="#hunt" class="show-on-map">Show on map</a></div>
    </div>`;
  box.querySelector('.show-on-map').addEventListener('click', () => {
    state.huntFocus = brewery?.id || null;
    if (state.huntList !== x.list) { state.huntList = x.list; saveHuntPrefs(safeStorage(), state); } // its cap is on that list's map
  });
  box.querySelector('.back').addEventListener('click', (ev) => goBack(ev, back));
  box.querySelector('.rate-it').addEventListener('click', (ev) => rateFromHunt(x, brewery, ev.currentTarget));
}

/** AC6: open (or make) the Beerscore beer for this Hunt List beer and start rating it. */
async function rateFromHunt(x, brewery, btn) {
  btn.disabled = true;
  try {
    let id = matchBeer(state.beers, x, brewery, hunt?.data)?.id;
    if (!id && !state.member) { // card 23
      btn.disabled = false;
      btn.closest('.hunt-rate').querySelector('p').textContent = GUEST_ADD_REFUSAL;
      return;
    }
    if (!id) id = await store.addBeer(beerFromHunt(x, brewery), currentName() || 'Guest');
    // Save the brewery's location from the list if Beerscore doesn't have one yet (no lookup needed).
    const key = breweryKey(brewery?.name || '');
    const loc = breweryFromHunt(brewery);
    if (key && loc && state.breweries && !state.breweries.has(key)) {
      store.setBrewery(key, loc).catch((e) => console.warn('Brewery location not saved:', e?.message || e));
    }
    state.rateAfterNav = id;
    location.hash = `#beer/${encodeURIComponent(id)}`;
  } catch (e) {
    btn.disabled = false;
    alert(friendly(e));
  }
}

// ---- Card 15: flavor tags and IBU ----
/** Keeps the picker to MAX_FLAVORS, updates the count, and points the look-up link at this beer. */
function wirePicker(form) {
  if (form.dataset.picker) return syncPicker(form);
  form.dataset.picker = '1';
  form.addEventListener('change', (ev) => {
    const box = ev.target;
    if (box?.name !== 'flavors') return;
    const step = pickerStep(form.querySelectorAll('input[name=flavors]:checked').length, box.checked);
    if (step.undo) box.checked = false;
    syncPicker(form, step.undo ? step.count : null);
  });
  form.addEventListener('input', (ev) => {
    if (ev.target?.name === 'name' || ev.target?.name === 'brewery') syncPicker(form);
  });
  syncPicker(form);
}
function syncPicker(form, note) {
  const n = form.querySelectorAll('input[name=flavors]:checked').length;
  const count = form.querySelector('.flavor-count');
  if (count) count.textContent = note || pickerStep(n, false).count;
  const link = form.querySelector('.flavor-lookup');
  if (link) {
    const url = flavorLookupUrl(form.elements.name?.value, form.elements.brewery?.value);
    link.hidden = !url;
    if (url) link.href = url; else link.removeAttribute('href');
  }
}

/** A beer form's values, with every checked flavor (FormData alone would keep only the last one). */
function beerFormData(form) {
  const fd = new FormData(form);
  const data = Object.fromEntries(fd);
  data.flavors = fd.getAll('flavors');
  return data;
}

function friendly(e) {
  if (e?.code === 'permission-denied') return "The database didn't allow that.";
  return e?.message || 'Something went wrong.';
}
function el(tag, cls = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
}
function button(text, cls, onClick) {
  const b = el('button', cls);
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
