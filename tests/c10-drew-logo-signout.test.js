// Card 10: Drew's ID, the logo, and a quieter Sign out.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { FAMILY, familyMember } from '../family.js';

const rules = readFileSync('firestore.rules', 'utf8');
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('style.css', 'utf8');
const app = readFileSync('app.js', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
const DREW = '0yRGGfxmG6Yno1ucuOcuvD4mJJ32';
const pngSize = (f) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

describe('Card 10 AC1: Drew is family', () => {
  test("Drew's ID is in family.js and the rules, and the placeholder is gone", () => {
    expect(familyMember(DREW)).toEqual({ role: 'drew', name: 'Drew' });
    expect(rules).toContain(`'${DREW}': 'drew'`);
    expect(rules).not.toContain('__DREW_UID__');
    expect(Object.keys(FAMILY)).not.toContain('__DREW_UID__');
  });

  test('family.js and the rules list the same IDs for the same people', () => {
    const map = rules.match(/\{('[^']+': '(?:derek|drew)'(?:, )?)+\}/)[0];
    const fromRules = Object.fromEntries([...map.matchAll(/'([^']+)': '(\w+)'/g)].map((m) => [m[1], m[2]]));
    const fromApp = Object.fromEntries(Object.entries(FAMILY).map(([uid, m]) => [uid, m.role]));
    expect(fromRules).toEqual(fromApp);
  });
});

describe('Card 10 AC2: the logo', () => {
  test('home-screen icons at 192 and 512, plus padded maskable versions', () => {
    for (const purpose of ['any', 'maskable']) {
      for (const size of [192, 512]) {
        const icon = manifest.icons.find((i) => i.purpose === purpose && i.sizes === `${size}x${size}`);
        expect(icon, `${purpose} ${size}`).toBeTruthy();
        expect(existsSync(icon.src)).toBe(true);
        expect(pngSize(icon.src)).toEqual([size, size]);
      }
    }
  });

  test('a 44px logo sits left of the wordmark, and everything is cached for offline', () => {
    expect(html).toMatch(/<img class="logo" src="logo-96\.png" width="44" height="44" alt="">\s*<h1 class="wordmark">/);
    expect(pngSize('logo-96.png')).toEqual([96, 96]);
    for (const f of ['icon-maskable-192.png', 'icon-maskable-512.png', 'logo-96.png']) expect(sw).toContain(`'./${f}'`);
  });
});

describe('Card 10 AC3: a quieter Sign out', () => {
  test('text only, small, at the right, still 44px tall', () => {
    expect(app).toContain("button('Sign out', 'signout', () => signOut(auth))");
    expect(css).toMatch(/button\.signout \{[^}]*background: none; border: 0; box-shadow: none;[^}]*min-height: 44px; font-size: 13px/);
    expect(css).toMatch(/#auth \{ margin-left: auto;[^}]*flex: none; \}/);
    expect(app).toContain("button('Family sign-in', 'secondary small', signIn)");
  });

  test('on narrow phones the brand shrinks so the header never scrolls sideways (checked at 320, 360, 390 in the browser)', () => {
    expect(css).toMatch(/@media \(max-width: 400px\) \{[\s\S]*?\.wordmark \{ font-size: clamp\(24px, 7\.5vw, 30px\); \}/);
    expect(css).toMatch(/@media \(max-width: 370px\) \{ \.est \{ display: none; \} \}/);
    expect(css).toMatch(/\.est \{ white-space: nowrap; \}/);
  });
});
