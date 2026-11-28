// Shared test setup: loads the real firestore.rules into the emulator, with
// test IDs standing in for Derek's and Drew's real user IDs.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import * as fs from 'firebase/firestore';
import { makeStore } from '../data.js';

export const DEREK_UID = 'test-derek-uid';
export const DREW_UID = 'test-drew-uid';
export const STRANGER_UID = 'test-stranger-uid'; // signed in with Google, but not family

export async function setupEnv() {
  const rules = readFileSync('firestore.rules', 'utf8')
    .replace('__DEREK_UID__', DEREK_UID)
    .replace('__DREW_UID__', DREW_UID);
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
