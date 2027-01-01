// Firestore reads and writes for Beerscore.
// The Firestore functions are passed in (`fs`), so the app can use Google's
// CDN copy of the SDK and the tests can use the npm copy against the emulator.
import { beerErrors, computeTotal, FAMILY_ROLES } from './scoring.js';
import { photoError, thumbError } from './photos.js';

const hasValue = (v) => v != null && String(v).trim() !== '';

export function makeStore(db, fs) {
  const beersCol = fs.collection(db, 'beers');
  const ratingsCol = fs.collection(db, 'ratings');
  const photosCol = fs.collection(db, 'photos');
  const thumbsCol = fs.collection(db, 'thumbs');
  const photosOf = (beerId) => fs.query(photosCol, fs.where('beerId', '==', beerId));
  const newestFirst = (list) => list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

  return {
    /** AC1: add a beer. Throws with the user-facing messages if it's missing a name or brewery. */
    async addBeer({ name, brewery, style, abv, ibu, flavors, huntId }, addedBy) {
      const errors = beerErrors({ name, brewery, style, abv, ibu, flavors });
      if (errors.length) throw new Error(errors.join(' '));
      const beer = {
        name: name.trim(),
        brewery: brewery.trim(),
        addedBy: (addedBy || 'Someone').trim(),
        revealed: false,
        createdAt: fs.serverTimestamp(),
      };
      if (style && style.trim()) beer.style = style.trim();
      if (abv != null && abv !== '') beer.abv = Number(abv);
      if (hasValue(ibu)) beer.ibu = Number(ibu); // card 15
      if (flavors?.length) beer.flavors = [...flavors];
      if (typeof huntId === 'string' && huntId) beer.huntId = huntId; // card 16: which Hunt List beer this is
      const ref = await fs.addDoc(beersCol, beer);
      return ref.id;
    },

    /** Card 13: Derek or Drew fixes a beer's details. Empty style, ABV, IBU or flavors removes it (card 15). */
    async editBeer(beerId, { name, brewery, style, abv, ibu, flavors }) {
      const errors = beerErrors({ name, brewery, style, abv, ibu, flavors });
      if (errors.length) throw new Error(errors.join(' '));
      const s = (style || '').trim();
      const hasAbv = abv != null && String(abv).trim() !== '';
      await fs.updateDoc(fs.doc(db, 'beers', beerId), {
        name: name.trim(),
        brewery: brewery.trim(),
        style: s ? s : fs.deleteField(),
        abv: hasAbv ? Number(abv) : fs.deleteField(),
        ibu: hasValue(ibu) ? Number(ibu) : fs.deleteField(),
        flavors: flavors?.length ? [...flavors] : fs.deleteField(),
        editedAt: fs.serverTimestamp(),
      });
    },

    /**
     * Card 23: Derek or Drew deletes a beer along with its ratings, photos and thumbnail.
     * One batch, so it all goes or nothing does. The rules only let the other person's
     * rating go because the beer goes in the same batch.
     */
    async deleteBeer(beerId) {
      const [ratings, photos] = await Promise.all([
        fs.getDocs(fs.query(ratingsCol, fs.where('beerId', '==', beerId))),
        fs.getDocs(photosOf(beerId)),
      ]);
      const batch = fs.writeBatch(db);
      for (const d of [...ratings.docs, ...photos.docs]) batch.delete(d.ref);
      batch.delete(fs.doc(db, 'thumbs', beerId));
      batch.delete(fs.doc(db, 'beers', beerId));
      await batch.commit();
    },

    /** Card 02: Derek or Drew reveals a beer (the rules refuse anyone else). */
    async reveal(beerId) {
      await fs.updateDoc(fs.doc(db, 'beers', beerId), { revealed: true, revealedAt: fs.serverTimestamp() });
    },

    async listBeers() {
      const snap = await fs.getDocs(beersCol);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    /**
     * AC2/AC5: rate a beer. `role` is 'guest' (no sign-in, any name) or a
     * family role ('derek' / 'drew', signed in). Counts always starts on.
     */
    async addRating({ beerId, role, raterName, uid = null, scores }) {
      if (!(role === 'guest' || FAMILY_ROLES.includes(role))) throw new Error('Unknown rater.');
      if (!raterName || !raterName.trim()) throw new Error('Please enter your name.');
      const clean = {
        taste: scores.taste,
        can: scores.can,
        after: scores.after,
        smell: scores.smell,
      };
      const total = computeTotal(clean);
      const ref = await fs.addDoc(ratingsCol, {
        beerId,
        role,
        raterName: raterName.trim(),
        uid: role === 'guest' ? null : uid,
        scores: clean,
        total,
        counts: true,
        seed: false,
        createdAt: fs.serverTimestamp(),
      });
      return ref.id;
    },

    /** Setup step 7: a total-only seed rating, loaded by a signed-in family member. */
    async addSeedRating({ beerId, role, raterName, uid, total }) {
      const ref = await fs.addDoc(ratingsCol, {
        beerId,
        role,
        raterName,
        uid,
        scores: null,
        total,
        counts: true,
        seed: true,
        createdAt: fs.serverTimestamp(),
      });
      return ref.id;
    },

    /** AC4: flip a guest rating's Counts switch (family only; the rules enforce it). */
    async setCounts(ratingId, counts) {
      await fs.updateDoc(fs.doc(db, 'ratings', ratingId), { counts });
    },

    /** Card 05: Derek or Drew edits the scores on their own rating (the rules enforce "own"). */
    /** `editedBy` (card 14) is the family member making the change: Derek or Drew. */
    async editRating(ratingId, scores, editedBy = null) {
      const clean = { taste: scores.taste, can: scores.can, after: scores.after, smell: scores.smell };
      const total = computeTotal(clean);
      const change = { scores: clean, total, seed: false, editedAt: fs.serverTimestamp() };
      if (editedBy) change.editedBy = editedBy;
      await fs.updateDoc(fs.doc(db, 'ratings', ratingId), change);
    },

    async deleteRating(ratingId) {
      await fs.deleteDoc(fs.doc(db, 'ratings', ratingId));
    },

    async listRatings(beerId) {
      const snap = await fs.getDocs(fs.query(ratingsCol, fs.where('beerId', '==', beerId)));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    /** Card 04: save an already-shrunk JPEG data URL for a beer. */
    async addPhoto({ beerId, data, addedBy }) {
      const err = photoError(data);
      if (err) throw new Error(err);
      const ref = await fs.addDoc(photosCol, {
        beerId, data, addedBy: (addedBy || 'Guest').trim(), createdAt: fs.serverTimestamp(),
      });
      return ref.id;
    },

    async listPhotos(beerId) {
      const snap = await fs.getDocs(photosOf(beerId));
      return newestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },

    /** Only used by the detail view, so the list never downloads photos (AC4). */
    watchPhotos(beerId, onChange, onError) {
      // The second argument says whether this is only the phone's saved copy (may be out of date).
      // includeMetadataChanges: without it, a fresh answer that matches the saved copy fires no
      // update, so the app would never learn the list is current (and never make a thumbnail).
      return fs.onSnapshot(photosOf(beerId), { includeMetadataChanges: true }, (snap) =>
        onChange(newestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
          snap.metadata.fromCache),
      onError);
    },

    async deletePhoto(photoId) {
      await fs.deleteDoc(fs.doc(db, 'photos', photoId));
    },

    /** Card 06: save a beer's list thumbnail. Refused if the beer already has one. */
    async setThumb({ beerId, photoId, data }) {
      const err = thumbError(data);
      if (err) throw new Error(err);
      await fs.setDoc(fs.doc(db, 'thumbs', beerId), { photoId, data, createdAt: fs.serverTimestamp() });
    },

    async deleteThumb(beerId) {
      await fs.deleteDoc(fs.doc(db, 'thumbs', beerId));
    },

    async listThumbs() {
      const snap = await fs.getDocs(thumbsCol);
      return snap.docs.map((d) => ({ beerId: d.id, ...d.data() }));
    },

    /** All thumbnails, keyed by beer ID. Small enough for the list to load all of them. */
    watchThumbs(onChange, onError) {
      return fs.onSnapshot(thumbsCol, (snap) =>
        onChange(new Map(snap.docs.map((d) => [d.id, { beerId: d.id, ...d.data() }]))),
      onError);
    },

    /** Card 07: save a brewery's location (refused if it already has one). */
    async setBrewery(key, { name, lat, lng, place, precision, bbox, source }) {
      const doc = { name, lat, lng, place, precision, source, createdAt: fs.serverTimestamp() };
      if (bbox) doc.bbox = bbox;
      await fs.setDoc(fs.doc(db, 'breweries', key), doc);
    },

    async deleteBrewery(key) {
      await fs.deleteDoc(fs.doc(db, 'breweries', key));
    },

    async listBreweries() {
      const snap = await fs.getDocs(fs.collection(db, 'breweries'));
      return snap.docs.map((d) => ({ key: d.id, ...d.data() }));
    },

    watchBreweries(onChange, onError) {
      return fs.onSnapshot(fs.collection(db, 'breweries'), (snap) =>
        onChange(new Map(snap.docs.map((d) => [d.id, { key: d.id, ...d.data() }]))),
      onError);
    },

    watchBeers(onChange, onError) {
      return fs.onSnapshot(beersCol, (snap) =>
        onChange(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
      onError);
    },

    watchRatings(onChange, onError) {
      return fs.onSnapshot(ratingsCol, (snap) =>
        onChange(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
      onError);
    },
  };
}
