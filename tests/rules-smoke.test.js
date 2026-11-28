// Proves the test tools work end to end: Vitest drives the Firestore
// emulator, and the emulator enforces our real firestore.rules file.
// Card 01 replaces the deny-all rules, and this check moves into AC4/AC5.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, test } from 'vitest';
import {
  assertFails,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-beerscore',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

test('the locked skeleton rules refuse a signed-out read and write', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'beers/any')));
  await assertFails(setDoc(doc(db, 'beers/any'), { name: 'Deep Seek' }));
});

test('the locked skeleton rules refuse a signed-in read and write', async () => {
  const db = env.authenticatedContext('someone').firestore();
  await assertFails(getDoc(doc(db, 'beers/any')));
  await assertFails(setDoc(doc(db, 'beers/any'), { name: 'Deep Seek' }));
});
