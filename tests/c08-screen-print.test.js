// Card 08: the Screen Print look. The pure helpers are tested directly; the look itself is
// checked at phone size in the browser (see the PR), with a few guards on the files here.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { countLabel, glassFill, rollDigits, rowGlasses, sliderText } from '../ui.js';

const css = readFileSync('style.css', 'utf8');
const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const r = (role, total, t = 1) => ({ role, total, createdAt: t, beerId: 'b' });

describe('Card 08 AC1: the look', () => {
  test('cream paper, ink, Drew orange and Derek green, from the brief', () => {
    for (const hex of ['#F4ECDD', '#FFF8EC', '#1E2A22', '#4A5248', '#E2621B', '#B9480F', '#2F6B3E', '#E6DCC8']) {
      expect(css).toContain(hex);
    }
    expect(css).toMatch(/--shadow: 4px 4px 0 var\(--ink\)/);
    expect(css).toMatch(/--line: 2\.5px solid var\(--ink\)/);
  });

  test('ink text on orange buttons passes 4.5:1, and the orange numbers pass for large text', () => {
    const lum = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const button = css.match(/--button: (#[0-9A-Fa-f]{6})/)[1];
    expect(ratio('#1E2A22', button)).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#B9480F', '#F4ECDD')).toBeGreaterThanOrEqual(3);
    expect(ratio('#4A5248', '#F4ECDD')).toBeGreaterThanOrEqual(4.5);
  });

  test('one light theme (no dark-mode switch yet)', () => {
    expect(css).not.toMatch(/prefers-color-scheme/);
  });

  test('Fraunces headings and DM Sans body from Google Fonts, with fallbacks for offline', () => {
    expect(html).toContain('https://fonts.googleapis.com/css2?family=Fraunces');
    expect(html).toContain('family=DM+Sans');
    expect(css).toMatch(/--head: 'Fraunces', Georgia/);
    expect(css).toMatch(/--body: 'DM Sans', system-ui/);
  });

  test('header: wordmark, EST. 2026, and the ink rule over orange and green', () => {
    expect(html).toContain('class="wordmark"');
    expect(html).toContain('EST. 2026');
    expect(html).toMatch(/class="rule"/);
  });
});

describe('Card 08 AC2: list rows with two glasses', () => {
  test('glasses fill on a 10 to 100 scale', () => {
    expect(glassFill(10)).toBe('0%');
    expect(glassFill(100)).toBe('100%');
    expect(glassFill(55)).toBe('50%');
    expect(glassFill(61)).toBe('57%');
    expect(glassFill(null)).toBe('0%');
  });

  test("Derek's glass first (green), then Drew's (orange), with their latest totals", () => {
    const g = rowGlasses({ revealed: true }, [r('derek', 58, 1), r('derek', 61, 2), r('drew', 58, 1), r('guest', 99, 3)]);
    expect(g.map((x) => [x.role, x.text])).toEqual([['derek', '61'], ['drew', '58']]);
    expect(g[0].fill).toBe('57%');
  });

  test('before Reveal both glasses are empty with "?"; someone who hasn\'t rated shows "–"', () => {
    const hidden = rowGlasses({ revealed: false }, [r('derek', 61), r('drew', 58)]);
    expect(hidden.map((x) => [x.text, x.fill])).toEqual([['?', '0%'], ['?', '0%']]);
    const half = rowGlasses({ revealed: true }, [r('derek', 61)]);
    expect(half[1]).toMatchObject({ text: '–', fill: '0%' });
  });

  test('no "who won" line', () => {
    expect(app).not.toMatch(/Derek \+\d|Drew \+\d/); // the old "Derek +3" line; the "Drew + Derek" label (card 21) is fine
  });
});

describe('Card 08 AC3: sort and filter sheet', () => {
  test('count line reads "1 beer" / "3 beers"', () => {
    expect(countLabel(1)).toBe('1 beer');
    expect(countLabel(3)).toBe('3 beers');
    expect(countLabel(0)).toBe('0 beers');
  });

  test('Sort and Filter open one sheet with a Done button; an active filter is a chip that clears', () => {
    expect(html).toMatch(/id="sort-btn"/);
    expect(html).toMatch(/id="filter-btn"/);
    expect(html).toMatch(/id="sheet"[^>]*hidden/);
    expect(html).toMatch(/class="done">Done</);
    expect(app).toContain("button(CHIPS[state.chip], 'chip', () => setPref('chip', 'all'))");
  });
});

describe('Card 08 AC4: bottom bar and bottle cap', () => {
  test('Beers, the raised bottle-cap Rate button, and a third tab (Map in card 09, Hunt List since card 16)', () => {
    expect(html).toMatch(/id="tab-beers"/);
    expect(html).toMatch(/id="cap" aria-label="Rate a beer/);
    expect(html).toMatch(/<a href="#hunt" class="tab" id="tab-hunt">/); // card 16 replaced the Map tab
  });

  test('the cap twists and opens Add a beer', () => {
    expect(css).toMatch(/@keyframes twist \{ 0% \{ transform: rotate\(0\); \} 45% \{ transform: rotate\(-30deg\); \} 100% \{ transform: rotate\(0\); \} \}/);
    expect(app).toContain("cap.classList.add('twist')");
    expect(app).toMatch(/\$\('#add-beer'\)[\s\S]{0,40}add\.open = true/);
  });

  test('touch targets are at least 44px', () => {
    const mins = [...css.matchAll(/min-height: (\d+)px/g)].map((m) => Number(m[1]));
    expect(mins.filter((n) => n < 44)).toEqual([]);
    // Card 14: the photo delete became a text link under the photo (44px tall via button.text-link).
    expect(app).toContain("button('delete photo', 'text-link photo-del',");
  });
});

describe('Card 08 AC5: snap sliders', () => {
  test('dragging a slider never scrolls the page (card 11)', () => {
    expect(css).toMatch(/\.slider input\[type=range\] \{ touch-action: none;/);
  });

  test('1 to 10 in half steps, value shown big, "–" until moved', () => {
    expect(app).toContain("range.step = '0.5'");
    expect(sliderText('7', true)).toBe('7');
    expect(sliderText('7.5', true)).toBe('7.5');
    expect(sliderText('5.5', false)).toBe('–');
  });

  test('a slider that was never moved doesn\'t count, so a rating needs all four', () => {
    expect(app).toContain("form.elements[c].dataset.touched === '1' ? Number(form.elements[c].value) : null");
  });
});

describe('Card 08 AC6: rolling-number Reveal', () => {
  test('each digit rolls a full turn and lands on its value; Drew lands a beat later', () => {
    expect(rollDigits('61')).toEqual([
      { digit: true, ch: '6', stop: 16, delayMs: 0 },
      { digit: true, ch: '1', stop: 11, delayMs: 120 },
    ]);
    const drew = rollDigits('58.5', 350);
    expect(drew.map((c) => c.digit ? c.delayMs : c.ch)).toEqual([350, 470, '.', 590]);
  });

  test('"reduce motion" skips the roll', () => {
    expect(app).toContain("(prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
});
