import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
describe('card 21', () => {
  test('AC1 labels', () => {
    expect(app).toContain('>Drew + Derek</span>');
    expect(app).toContain('>All scores</span>');
    expect(app).not.toMatch(/class="l">(Family|Combined)</);
  });
  test('AC2/AC3 guest toggle, only when guests exist', () => {
    expect(app).toContain("'Show guest scores'");
    expect(app).toContain('Hide guest scores');
    expect(app).toMatch(/if \(guests\.length\)/);
    expect(app).toContain('list.hidden = true');
  });
});
