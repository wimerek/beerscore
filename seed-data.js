// Setup step 7: the two seed beers and each family member's total (card 01, section 3).
export const SEED_BEERS = [
  { name: 'Deep Seek', brewery: 'Block 15', style: 'West Coast IPA', totals: { derek: 61, drew: 58 } },
  { name: 'Citra IPA', brewery: 'Stoup', style: 'IPA', totals: { derek: 50, drew: 37 } },
];

const key = (name, brewery) => `${name.trim().toLowerCase()}|${brewery.trim().toLowerCase()}`;

/**
 * What still needs loading for one family member: which beers to create and
 * which seed totals to add. Running it again after loading gives nothing to do.
 */
export function seedPlan(beers, ratings, role) {
  const byKey = new Map(beers.map((b) => [key(b.name, b.brewery), b]));
  return SEED_BEERS.map((seed) => {
    const beer = byKey.get(key(seed.name, seed.brewery)) || null;
    const already = beer && ratings.some((r) => r.beerId === beer.id && r.role === role && r.seed);
    return { seed, beer, total: seed.totals[role], needsBeer: !beer, needsRating: !already };
  }).filter((step) => step.needsBeer || step.needsRating);
}
