// Who counts as "family": Derek's and Drew's sign-in IDs.
// firestore.rules holds the same two IDs; keep them in sync.
export const FAMILY = {
  vMJXmlQqdLgXO75Ir2F2OIVPy1p2: { role: 'derek', name: 'Derek' },
  '0yRGGfxmG6Yno1ucuOcuvD4mJJ32': { role: 'drew', name: 'Drew' },
};

export function familyMember(uid) {
  return (uid && FAMILY[uid]) || null;
}
