// Card 03, AC4: Add to Home screen. Checks what Chrome on Android needs to offer "Install app".
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
const html = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');

function pngSize(file) {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('Card 03 AC4: installable', () => {
  test('the page links the manifest', () => {
    expect(html).toMatch(/<link rel="manifest" href="manifest.webmanifest">/);
  });

  test('the manifest has the name, full-screen display and start URL', () => {
    expect(manifest.name).toBe('Beerscore');
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./');
  });

  test('icons exist at 192 and 512 px', () => {
    for (const size of [192, 512]) {
      const icon = manifest.icons.find((i) => i.sizes === `${size}x${size}`);
      expect(icon, `${size} icon`).toBeTruthy();
      expect(existsSync(icon.src)).toBe(true);
      expect(pngSize(icon.src)).toEqual([size, size]);
    }
  });

  test('the app registers a service worker that handles fetches', () => {
    expect(readFileSync('app.js', 'utf8')).toMatch(/serviceWorker\.register\('\.\/sw\.js'\)/);
    expect(sw).toMatch(/addEventListener\('fetch'/);
  });

  test('every file the service worker pre-caches exists, so install does not fail', () => {
    const list = sw.match(/const APP_FILES = \[([\s\S]*?)\];/)[1];
    const files = [...list.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) expect(existsSync(f), f).toBe(true);
  });

  test('the Firebase SDK files the app imports are pre-cached at install, so a fresh install works offline', () => {
    const sdkImports = [...readFileSync('app.js', 'utf8').matchAll(/from 'https:\/\/www\.gstatic\.com\/firebasejs\/13\.4\.0\/([^']+)'/g)].map((m) => m[1]);
    expect(sdkImports.length).toBe(3);
    for (const f of sdkImports) expect(sw).toContain(`'${f}'`);
    expect(sw).toMatch(/\$\{SDK\}13\.4\.0\//);
  });

  test('only successful responses are cached', () => {
    expect(sw).toMatch(/if \(res\.ok\)/);
  });

  test('every local module the app imports is pre-cached for offline', () => {
    const imports = [...readFileSync('app.js', 'utf8').matchAll(/from '\.\/([^']+)'/g)].map((m) => m[1]);
    for (const f of imports) expect(sw).toContain(`'./${f}'`);
  });

  test("updates show right away: app files skip the browser's own cache", () => {
    // Without this, a phone could mix a new index.html with an old app.js or family.js for ~10 minutes after a deploy.
    expect(sw).toContain("fetch(req, { cache: 'no-cache' })");
    expect(sw).toContain("new Request(f, { cache: 'reload' })");
  });

  test('the app shows its version, matching the service worker cache, so stale phones are easy to spot', () => {
    const v = readFileSync('app.js', 'utf8').match(/const APP_VERSION = '(v\d+)'/)[1];
    expect(sw).toContain(`const CACHE = 'beerscore-${v}'`);
  });
});
