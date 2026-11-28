// Beerscore app (card 01): add a beer, rate it, see family and combined scores.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import * as fs from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { familyMember } from './family.js';
import { makeStore } from './data.js';
import { CHIPS, SORTS, filterBeers, loadPrefs, savePrefs, sortBeers } from './listing.js';
import { makeThumb, shrinkPhoto, thumbPlan } from './photos.js';
import { breweryKey, lookupBrewery, mapView, searchPlace } from './geo.js';
import {
  CATEGORIES, CATEGORY_LABELS, SCORE_STEPS, WEIGHTS,
  combinedScore, computeTotal, familyScore, formatScore,
  canReveal, isEdited, isRevealed, listScore, ratedAfterReveal, ratingActions, visibleRatings,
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

const state = { user: null, member: null, beers: [], ratings: [], openRate: null, editing: null, query: '', thumbs: null, breweries: null };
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
onAuthStateChanged(auth, (user) => {
  state.user = user;
  state.member = user ? familyMember(user.uid) : null;
  renderAuth();
  renderBeers();
});

function renderAuth() {
  const box = $('#auth');
  const who = $('#who');
  box.replaceChildren();
  if (state.user) {
    const out = button('Sign out', 'secondary small', () => signOut(auth));
    box.append(out);
  } else {
    box.append(button('Family sign-in', 'secondary small', signIn));
  }

  if (state.member) {
    who.innerHTML = `Signed in as <strong>${esc(state.member.name)}</strong>. You can turn guest ratings' Counts on or off.`;
  } else if (state.user) {
    who.innerHTML = `Signed in as ${esc(state.user.displayName || state.user.email || 'someone')}, but this account isn't on the family list yet, so you'll rate as a guest.<br>
      <span class="muted">Your user ID (send this to set up family access):</span><br><code>${esc(state.user.uid)}</code>`;
  } else {
    who.innerHTML = `Rating as a guest. Derek and Drew: tap <strong>Family sign-in</strong>.`;
  }
}

async function signIn() {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    if (e?.code !== 'auth/popup-closed-by-user') alert(`Sign-in didn't work: ${e.message}`);
  }
}

// ---- Add a beer ----
$('#beer-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.currentTarget;
  const err = $('#beer-error');
  err.textContent = '';
  const data = Object.fromEntries(new FormData(form));
  try {
    const id = await store.addBeer(data, currentName() || 'Guest');
    form.reset();
    $('#add-beer').open = false;
    location.hash = `#beer/${encodeURIComponent(id)}`;
  } catch (e) {
    err.textContent = friendly(e);
  }
});

// ---- Live data ----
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
store.watchBreweries((breweries) => {
  state.breweries = breweries;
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
      card.append(button('Wrong place? Fix it', 'small secondary', () => { state.fixingBrewery = key; renderBeers(); }));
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
  state.cameFromList = !/#beer\//.test(new URL(ev.oldURL).hash);
  state.openRate = null;
  state.editing = null;
  state.fixingBrewery = null;
  renderBeers();
  window.scrollTo(0, 0);
});

function renderBeers() {
  const id = currentBeerId();
  const beer = id && state.beers.find((b) => b.id === id);
  document.body.classList.toggle('detail', Boolean(beer));
  const list = $('#beers');
  if (beer) {
    // Keep an open rating form (and what's typed in it) across live updates.
    const open = list.querySelector('.rate-form');
    const openForm = state.openRate === beer.id && open && (open.dataset.editing || null) === state.editing && open;
    list.replaceChildren(beerDetail(beer, openForm));
  } else {
    stopPhotos();
    renderControls();
    const shown = sortBeers(
      filterBeers(state.beers, state.ratings, { query: state.query, chip: state.chip }, ratedByMe),
      state.ratings, state.sort);
    list.replaceChildren(...shown.map(beerRow));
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

function renderControls() {
  const pills = (container, options, current, key) => {
    container.replaceChildren(...Object.entries(options).map(([value, label]) => {
      const b = button(label, value === current ? 'pill on' : 'pill', () => {
        state[key] = value;
        savePrefs(safeStorage(), { sort: state.sort, chip: state.chip });
        renderBeers();
      });
      b.setAttribute('aria-pressed', String(value === current));
      return b;
    }));
  };
  pills($('#sorts'), SORTS, state.sort, 'sort');
  pills($('#chips'), CHIPS, state.chip, 'chip');
}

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
  const score = listScore(beer, ratingsFor(beer));
  const a = el('a');
  a.href = `#beer/${encodeURIComponent(beer.id)}`;
  a.append(thumbFor(beer));
  a.insertAdjacentHTML('beforeend', `
    <span class="row-text"><strong>${esc(beer.name)}</strong><span class="muted">${esc(beer.brewery)}</span></span>
    <span class="row-score ${score === 'hidden' ? 'hidden-score' : ''}">${score === 'hidden' ? 'hidden' : formatScore(score)}</span>`);
  li.append(a);
  return li;
}

// Reuse each thumbnail <img> across re-renders.
const thumbCache = new Map();
function thumbFor(beer) {
  const t = state.thumbs?.get(beer.id);
  if (!t) return el('span', 'thumb empty');
  const key = `${beer.id}/${t.photoId}`;
  let img = thumbCache.get(key);
  if (!img) {
    img = el('img', 'thumb');
    img.src = t.data;
    img.alt = '';
    img.width = 48;
    img.height = 48;
    thumbCache.set(key, img);
  }
  return img;
}

function isMine(r) {
  if (state.member) return r.role === state.member.role && r.uid === state.user?.uid;
  return myRatingIds().has(r.id);
}

function beerDetail(beer, openForm) {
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
  const meta = [beer.brewery, beer.style, beer.abv != null ? `${beer.abv}% ABV` : null].filter(Boolean).join(' · ');
  const fam = revealed ? formatScore(familyScore(ratings)) : '?';
  const comb = revealed ? formatScore(combinedScore(ratings)) : '?';
  li.innerHTML = `
    <a href="#" class="back">← All beers</a>
    <h2>${esc(beer.name)}</h2>
    <p class="meta">${esc(meta)}</p>
    <div class="scores">
      <div class="score"><span class="n">${fam}</span><span class="l">Family</span></div>
      <div class="score"><span class="n">${comb}</span><span class="l">Combined</span></div>
    </div>`;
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
      fig.append(button('×', 'photo-del', async () => {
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

function ratingRow(r, beer) {
  const row = el('li');
  const off = r.role === 'guest' && r.counts === false;
  const detail = r.hidden ? 'rated, score hidden'
    : r.scores ? CATEGORIES.map((c) => `${CATEGORY_LABELS[c]} ${r.scores[c]}`).join(', ')
    : 'total only';
  const late = ratedAfterReveal(beer, r) ? '<span class="tag">rated after reveal</span>' : '';
  const edited = isEdited(r) ? '<span class="tag">edited</span>' : '';
  row.innerHTML = `
    <span class="name ${off ? 'off' : ''}">${esc(r.raterName)} ${r.role === 'guest' ? '<span class="tag">guest</span>' : ''}
      ${r.seed ? '<span class="tag">seed</span>' : ''} ${late} ${edited}<br><span class="muted" style="font-size:0.8rem">${esc(detail)}</span></span>
    <span class="t ${off ? 'off' : ''}">${r.hidden ? '✓' : formatScore(r.total)}</span>`;
  if (r.role === 'guest' && state.member && isRevealed(beer)) {
    const lab = el('label', 'counts');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = r.counts !== false;
    box.addEventListener('change', async () => {
      box.disabled = true;
      try { await store.setCounts(r.id, box.checked); } catch (e) { alert(friendly(e)); box.checked = !box.checked; }
      box.disabled = false;
    });
    lab.append(box, 'Counts');
    row.append(lab);
  }
  // Card 05: Edit (own rating) and Delete (own or guest rating), family only.
  const can = ratingActions(r, state.member);
  if (can.edit || can.del) {
    const acts = el('span', 'row-actions');
    if (can.edit) {
      acts.append(button('Edit', 'small secondary', () => {
        state.openRate = beer.id;
        state.editing = r.id;
        renderBeers();
      }));
    }
    if (can.del) {
      const del = button('Delete', 'small danger', async () => {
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

  const sliders = form.querySelector('.sliders');
  for (const cat of CATEGORIES) {
    const lab = el('label');
    lab.textContent = `${CATEGORY_LABELS[cat]} (×${WEIGHTS[cat]})`;
    const sel = document.createElement('select');
    sel.name = cat;
    sel.append(new Option('Pick 1–10', ''));
    for (const s of SCORE_STEPS) sel.append(new Option(String(s), String(s)));
    if (editing?.scores) sel.value = String(editing.scores[cat]);
    lab.append(sel);
    sliders.append(lab);
  }

  const totalEl = form.querySelector('.total-value');
  const readScores = () => Object.fromEntries(CATEGORIES.map((c) => [c, form.elements[c].value === '' ? null : Number(form.elements[c].value)]));
  const showTotal = () => {
    try { totalEl.textContent = formatScore(computeTotal(readScores())); } catch { totalEl.textContent = '–'; }
  };
  form.addEventListener('change', showTotal);
  if (editing) {
    showTotal();
    form.querySelector('[type=submit]').textContent = 'Save changes';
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
    if (CATEGORIES.some((c) => scores[c] == null)) { err.textContent = 'Please pick all four scores.'; return; }
    const raterName = state.member ? state.member.name : form.elements.raterName.value;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      if (editing) {
        await store.editRating(editing.id, scores);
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
      if (!state.member) { rememberGuestName(raterName.trim()); rememberMyRating(ratingId); }
      closeForm();
    } catch (e) {
      err.textContent = friendly(e);
      submit.disabled = false;
    }
  });
  return form;
}

// ---- Helpers ----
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
