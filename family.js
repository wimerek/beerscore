// Who counts as "family". Fill in after Derek and Drew sign in once (setup step 3).
// firestore.rules holds the same two IDs; keep them in sync.
export const FAMILY = {
  vMJXmlQqdLgXO75Ir2F2OIVPy1p2: { role: 'derek', name: 'Derek' },
  __DREW_UID__: { role: 'drew', name: 'Drew' },
};

export function familyMember(uid) {
  return (uid && FAMILY[uid]) || null;
}
