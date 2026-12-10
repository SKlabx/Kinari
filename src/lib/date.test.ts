import { describe, expect, it } from 'vitest';
import { combineDateTime, formatDateLabel, formatDue, parseDateOnly, toDateOnly } from './date';

// その土地の時刻で 2026 年 12 月 10 日（木）の 15 時
const now = new Date(2026, 11, 10, 15, 0);

describe('parseDateOnly / toDateOnly', () => {
  it('その土地の 0 時として読み、同じ文字列に戻せる', () => {
    const date = parseDateOnly('2026-12-24');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 11, 24, 0,
    ]);
    expect(toDateOnly(date)).toBe('2026-12-24');
  });
});

describe('combineDateTime', () => {
  it('時刻を合わせる', () => {
    const date = combineDateTime('2026-12-24', '18:30');
    expect([date.getDate(), date.getHours(), date.getMinutes()]).toEqual([24, 18, 30]);
  });

  it('時刻がなければ 0 時', () => {
    expect(combineDateTime('2026-12-24', null).getHours()).toBe(0);
  });
});

describe('formatDateLabel', () => {
  it.each([
    ['2026-12-10', '今日'],
    ['2026-12-11', '明日'],
    ['2026-12-09', '昨日'],
    ['2026-12-24', '12月24日(木)'],
    ['2027-01-05', '2027年1月5日(火)'],
  ])('%s → %s', (value, expected) => {
    expect(formatDateLabel(value, now)).toBe(expected);
  });
});

describe('formatDue', () => {
  it('時刻があれば後ろに付ける', () => {
    expect(formatDue('2026-12-11', '18:30', now)).toBe('明日 18:30');
    expect(formatDue('2026-12-11', null, now)).toBe('明日');
  });
});
