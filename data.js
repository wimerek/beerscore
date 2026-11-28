// Firestore reads and writes for Beerscore.
// The Firestore functions are passed in (`fs`), so the app can use Google's
// CDN copy of the SDK and the tests can use the npm copy against the emulator.
import { beerErrors, computeTotal, FAMILY_ROLES } from './scoring.js';

export function makeStore(db, fs) {
  const beersCol = fs.collection(db, 'beers');
  const ratingsCol = fs.collection(db, 'ratings');

  return {
    /** AC1: add a beer. Throws with the user-facing messages if it's missing a name or brewery. */
    async addBeer({ name, brewery, style, abv }, addedBy) {
      const errors = beerErrors({ name, brewery, abv });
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
      const ref = await fs.addDoc(beersCol, beer);
      return ref.id;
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

    async listRatings(beerId) {
      const snap = await fs.getDocs(fs.query(ratingsCol, fs.where('beerId', '==', beerId)));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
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
