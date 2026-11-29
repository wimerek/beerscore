// Card 12: the name menu (top right) and "Sign in another way" (email and password).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { accountView, linkErrorText, signInErrorText } from '../ui.js';

const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const css = readFileSync('style.css', 'utf8');

describe('Card 12 AC1 and AC5: the name menu replaces the status text', () => {
  test('family see their name, and the menu has Sign out', () => {
    expect(accountView({ member: { name: 'Drew', role: 'drew' }, user: { uid: 'x' } })).toEqual({ label: 'Drew', items: ['sign-out'] });
  });

  test('a guest sees the name they rate under, or "Sign in" before they have one, with both ways to sign in', () => {
    expect(accountView({ guestName: '  Sam ' })).toEqual({ label: 'Sam', items: ['family-sign-in', 'other-sign-in'] });
    expect(accountView({ guestName: '' })).toEqual({ label: 'Sign in', items: ['family-sign-in', 'other-sign-in'] });
  });

  test('someone signed in but not on the family list can show their ID and sign out', () => {
    expect(accountView({ user: { uid: 'u1', displayName: 'Andrew' } })).toEqual({ label: 'Andrew', items: ['show-id', 'sign-out'] });
    expect(accountView({ user: { uid: 'u1', email: 'a@b.c' } }).label).toBe('a@b.c');
  });

  test('the long status line is gone; the app version lives in the menu', () => {
    expect(html).not.toContain('id="who"');
    expect(app).not.toContain("$('#who')");
    expect(app).toContain('v.textContent = `App ${APP_VERSION}`');
  });

  test('the menu opens from a 44px button, closes on Escape or a tap outside', () => {
    expect(css).toMatch(/button\.account \{[^}]*min-height: 44px/);
    expect(app).toContain("btn.setAttribute('aria-expanded', String(state.menuOpen))");
    expect(app).toContain("if (ev.key === 'Escape' && state.menuOpen) closeMenu(true)");
    expect(app).toContain("if (state.menuOpen && !ev.composedPath().includes($('#auth'))) closeMenu()");
  });
});

describe('Card 12 AC2: the email and password form', () => {
  test('wrong details get one plain message that never says whether the email exists', () => {
    for (const code of ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', undefined]) {
      expect(signInErrorText(code)).toBe("That didn't match. Check the email and password.");
    }
    expect(signInErrorText('auth/too-many-requests')).toMatch(/Too many tries/);
  });

  test('it signs in with Firebase email and password', () => {
    expect(app).toContain('await signInWithEmailAndPassword(auth, email, password)');
    expect(app).toContain('autocomplete="current-password"');
  });
});

describe('Card 12 AC4: nothing new to steal', () => {
  test('no account creation or stored passwords in the app', () => {
    expect(app).not.toMatch(/createUserWithEmailAndPassword/);
    expect(app).not.toMatch(/localStorage\.setItem\('(password|email)'/);
  });
});

describe('Card 12 AC2b: or an emailed sign-in link', () => {
  test('sends a link back to this app, remembers the email, and finishes sign-in when the link is opened', () => {
    expect(app).toContain("sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname, handleCodeInApp: true })");
    expect(app).toContain("localStorage.setItem('emailForSignIn', email)");
    expect(app).toContain('if (isSignInWithEmailLink(auth, location.href))');
    expect(app).toContain("signInWithEmailLink(auth, email.trim(), link)");
    expect(app).toContain("history.replaceState(null, '', location.pathname); // never leave");
    expect(app.indexOf("history.replaceState(null, '', location.pathname)")).toBeLessThan(app.indexOf('signInWithEmailLink(auth, email.trim(), link)'));
  });

  test('link problems get their own messages, not the password one', () => {
    expect(linkErrorText('auth/operation-not-allowed')).toMatch(/aren't turned on/);
    expect(linkErrorText('auth/invalid-action-code')).toMatch(/link didn't work/);
    expect(linkErrorText('auth/invalid-action-code')).not.toMatch(/password/);
    expect(css).toMatch(/\.other-signin input \{[^}]*font-size: 16px/);
  });
});
