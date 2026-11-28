// Beerscore app (card 01): add a beer, rate it, see family and combined scores.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import * as fs from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { familyMember } from './family.js';
import { makeStore } from './data.js';
import {
  CATEGORIES, CATEGORY_LABELS, SCORE_STEPS, WEIGHTS,
  combinedScore, computeTotal, familyScore, formatScore,
} from './scoring.js';

// Local testing only: add ?emulator to the address to use the Firebase emulator.
const useEmulator = new URLSearchParams(location.search).has('emulator')
  && ['localhost', '127.0.0.1'].includes(location.hostname);

const app = initializeApp(useEmulator ? { ...firebaseConfig, projectId: 'demo-beerscore' } : firebaseConfig);
const auth = getAuth(app);
const db = fs.getFirestore(app);
if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
const store = makeStore(db, fs);

const state = { user: null, member: null, beers: [], ratings: [], openRate: null };
const $ = (sel) => document.querySelector(sel);

// ---- Guest name, remembered on this phone ----
function savedGuestName() {
  try { return localStorage.getItem('guestName') || ''; } catch { return ''; }
}
function rememberGuestName(name) {
  try { localStorage.setItem('guestName', name); } catch { /* private mode: fine */ }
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
    await store.addBeer(data, currentName() || 'Guest');
    form.reset();
    $('#add-beer').open = false;
  } catch (e) {
    err.textContent = friendly(e);
  }
});

// ---- Live data ----
store.watchBeers((beers) => {
  state.beers = beers.sort((a, b) => time(b) - time(a));
  $('#status').textContent = beers.length ? '' : 'No beers yet. Add the first one above.';
  renderBeers();
}, () => { $('#status').textContent = "Couldn't load beers."; });
store.watchRatings((ratings) => {
  state.ratings = ratings;
  renderBeers();
}, () => { $('#status').textContent = "Couldn't load ratings."; });

function time(x) {
  return x.createdAt?.toMillis ? x.createdAt.toMillis() : 0;
}

// ---- Beer list ----
function renderBeers() {
  const list = $('#beers');
  // Keep an open rating form (and what's typed in it) across live updates.
  const openForm = state.openRate && list.querySelector(`[data-beer="${CSS.escape(state.openRate)}"] .rate-form`);
  list.replaceChildren(...state.beers.map((beer) => beerCard(beer, openForm)));
}

function beerCard(beer, openForm) {
  const ratings = state.ratings.filter((r) => r.beerId === beer.id).sort((a, b) => time(a) - time(b));
  const li = el('li', 'panel beer');
  li.dataset.beer = beer.id;
  const meta = [beer.brewery, beer.style, beer.abv != null ? `${beer.abv}% ABV` : null].filter(Boolean).join(' · ');
  li.innerHTML = `
    <h2>${esc(beer.name)}</h2>
    <p class="meta">${esc(meta)}</p>
    <div class="scores">
      <div class="score"><span class="n">${formatScore(familyScore(ratings))}</span><span class="l">Family</span></div>
      <div class="score"><span class="n">${formatScore(combinedScore(ratings))}</span><span class="l">Combined</span></div>
    </div>`;

  const ul = el('ul', 'ratings');
  for (const r of ratings) ul.append(ratingRow(r));
  if (ratings.length) li.append(ul);

  if (state.openRate === beer.id) {
    li.append(openForm || rateForm(beer));
  } else {
    li.append(button('Rate this beer', '', () => { state.openRate = beer.id; renderBeers(); }));
  }
  return li;
}

function ratingRow(r) {
  const row = el('li');
  const off = r.role === 'guest' && r.counts === false;
  const detail = r.scores
    ? CATEGORIES.map((c) => `${CATEGORY_LABELS[c]} ${r.scores[c]}`).join(', ')
    : 'total only';
  row.innerHTML = `
    <span class="name ${off ? 'off' : ''}">${esc(r.raterName)} ${r.role === 'guest' ? '<span class="tag">guest</span>' : ''}
      ${r.seed ? '<span class="tag">seed</span>' : ''}<br><span class="muted" style="font-size:0.8rem">${esc(detail)}</span></span>
    <span class="t ${off ? 'off' : ''}">${formatScore(r.total)}</span>`;
  if (r.role === 'guest' && state.member) {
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
  return row;
}

// ---- Rating form ----
function rateForm(beer) {
  const form = $('#rate-template').content.firstElementChild.cloneNode(true);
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
    lab.append(sel);
    sliders.append(lab);
  }

  const totalEl = form.querySelector('.total-value');
  const readScores = () => Object.fromEntries(CATEGORIES.map((c) => [c, form.elements[c].value === '' ? null : Number(form.elements[c].value)]));
  form.addEventListener('change', () => {
    try { totalEl.textContent = formatScore(computeTotal(readScores())); } catch { totalEl.textContent = '–'; }
  });

  form.querySelector('.cancel').addEventListener('click', () => { state.openRate = null; renderBeers(); });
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
      await store.addRating({
        beerId: beer.id,
        role: state.member ? state.member.role : 'guest',
        raterName,
        uid: state.member ? state.user.uid : null,
        scores,
      });
      if (!state.member) rememberGuestName(raterName.trim());
      state.openRate = null;
      renderBeers();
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
