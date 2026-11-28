// Card 02, AC6: the number shown in the beer list.
import { describe, expect, test } from 'vitest';
import { listScore } from '../scoring.js';

const r = (role, total, counts = true) => ({ role, total, counts, createdAt: 1 });

describe('Card 02 AC6: beer list score', () => {
  test('a revealed beer shows its combined score', () => {
    expect(listScore({ revealed: true }, [r('derek', 61), r('drew', 58), r('guest', 70)])).toBe(63);
  });
  test('a hidden beer shows "hidden"', () => {
    expect(listScore({ revealed: false }, [r('derek', 61)])).toBe('hidden');
  });
  test('a beer with no ratings shows nothing, hidden or not', () => {
    expect(listScore({ revealed: true }, [])).toBeNull();
    expect(listScore({ revealed: false }, [])).toBeNull();
  });
});
