// Shared test setup: loads the real firestore.rules into the emulator, with
// test IDs standing in for Derek's and Drew's real user IDs.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import * as fs from 'firebase/firestore';
import { makeStore } from '../data.js';
import { FAMILY } from '../family.js';

export const DEREK_UID = 'test-derek-uid';
export const DREW_UID = 'test-drew-uid';
export const STRANGER_UID = 'test-stranger-uid'; // signed in with Google, but not family

export async function setupEnv() {
  // Swap the real family IDs (from family.js) for test IDs, so the tests
  // never depend on, or impersonate, the real accounts.
  const testUid = { derek: DEREK_UID, drew: DREW_UID };
  let rules = readFileSync('firestore.rules', 'utf8');
  for (const [uid, { role }] of Object.entries(FAMILY)) {
    if (!rules.includes(`'${uid}'`)) throw new Error(`firestore.rules is missing ${role}'s ID from family.js`);
    rules = rules.replace(`'${uid}'`, `'${testUid[role]}'`);
  }
  return initializeTestEnvironment({
    projectId: 'demo-beerscore',
    firestore: { rules },
  });
}

/** Database handles for each kind of person. */
export function people(env) {
  const guestDb = env.unauthenticatedContext().firestore();
  const derekDb = env.authenticatedContext(DEREK_UID).firestore();
  const drewDb = env.authenticatedContext(DREW_UID).firestore();
  const strangerDb = env.authenticatedContext(STRANGER_UID).firestore();
  return {
    guestDb,
    derekDb,
    drewDb,
    strangerDb,
    guest: makeStore(guestDb, fs),
    derek: makeStore(derekDb, fs),
    drew: makeStore(drewDb, fs),
    stranger: makeStore(strangerDb, fs),
  };
}

export const scores = (taste, can, after, smell) => ({ taste, can, after, smell });

export { fs };
