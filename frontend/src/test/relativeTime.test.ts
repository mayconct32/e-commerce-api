import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '../utils/relativeTime';

describe('formatRelativeTime', () => {
  const now = 1_700_000_000_000;

  it.each([
    [0, 'agora mesmo'],
    [29_999, 'agora mesmo'],
    [30_000, 'há menos de 1 min'],
    [59_999, 'há menos de 1 min'],
    [60_000, 'há 1 min'],
    [2 * 60_000 + 15_000, 'há 2 min'],
    [59 * 60_000, 'há 59 min'],
    [60 * 60_000, 'há 1 h'],
    [23 * 60 * 60_000, 'há 23 h'],
    [24 * 60 * 60_000, 'há 1 dia'],
    [3 * 24 * 60 * 60_000, 'há 3 dias'],
  ])('formata %i ms de diferença como "%s"', (elapsed, expected) => {
    expect(formatRelativeTime(now - elapsed, now)).toBe(expected);
  });

  it('não mostra tempo negativo quando o relógio local atrasa', () => {
    expect(formatRelativeTime(now + 5_000, now)).toBe('agora mesmo');
  });
});
