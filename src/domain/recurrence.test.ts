import { describe, expect, it } from 'vitest';
import {
  describeRecurrence,
  nextDueDate,
  nextOccurrence,
  presetOf,
  presetRecurrence,
  shiftStartDate,
  validateRecurrence,
} from './recurrence';
import type { Recurrence } from './types';

describe('nextOccurrence', () => {
  it('毎日・n 日ごと', () => {
    expect(nextOccurrence({ frequency: 'daily', interval: 1 }, '2026-12-31')).toBe('2027-01-01');
    expect(nextOccurrence({ frequency: 'daily', interval: 3 }, '2026-12-10')).toBe('2026-12-13');
  });

  it('毎週：同じ週の残りの曜日、なければ次の週の最初の曜日', () => {
    const monThu: Recurrence = { frequency: 'weekly', interval: 1, weekdays: [1, 4] };
    // 2026-12-14 は月曜日
    expect(nextOccurrence(monThu, '2026-12-14')).toBe('2026-12-17');
    expect(nextOccurrence(monThu, '2026-12-17')).toBe('2026-12-21');
  });

  it('2 週ごと：週の最後の曜日のあとは 2 週後へ', () => {
    const rule: Recurrence = { frequency: 'weekly', interval: 2, weekdays: [1, 4] };
    expect(nextOccurrence(rule, '2026-12-14')).toBe('2026-12-17');
    expect(nextOccurrence(rule, '2026-12-17')).toBe('2026-12-28');
  });

  it('平日のみ：金曜の次は月曜', () => {
    const weekdays = presetRecurrence('weekdays', '2026-12-18');
    expect(nextOccurrence(weekdays, '2026-12-18')).toBe('2026-12-21');
  });

  it('毎月 31 日：ない月は月末に合わせ、次の月は 31 日に戻る', () => {
    const rule: Recurrence = { frequency: 'monthly', interval: 1, by: 'day', day: 31 };
    expect(nextOccurrence(rule, '2027-01-31')).toBe('2027-02-28');
    expect(nextOccurrence(rule, '2027-02-28')).toBe('2027-03-31');
    expect(nextOccurrence(rule, '2027-03-31')).toBe('2027-04-30');
  });

  it('毎月 第2火曜・最終金曜', () => {
    const secondTue: Recurrence = {
      frequency: 'monthly',
      interval: 1,
      by: 'weekday',
      week: 2,
      weekday: 2,
    };
    expect(nextOccurrence(secondTue, '2026-12-08')).toBe('2027-01-12');
    const lastFri: Recurrence = {
      frequency: 'monthly',
      interval: 1,
      by: 'weekday',
      week: -1,
      weekday: 5,
    };
    expect(nextOccurrence(lastFri, '2026-12-25')).toBe('2027-01-29');
  });

  it('毎年 2 月 29 日：うるう年でなければ 28 日', () => {
    const rule: Recurrence = { frequency: 'yearly', interval: 1, month: 2, day: 29 };
    expect(nextOccurrence(rule, '2028-02-29')).toBe('2029-02-28');
  });
});

describe('nextDueDate', () => {
  it('元の期日から数え、今日より前の回は飛ばす', () => {
    const weekly: Recurrence = { frequency: 'weekly', interval: 1, weekdays: [1] };
    // 12/7(月) が期日のタスクを 12/16 に完了 → 12/14 は過ぎたので 12/21(月)
    expect(nextDueDate(weekly, '2026-12-07', '2026-12-16')).toBe('2026-12-21');
    // 期日どおりに完了 → 1 週後
    expect(nextDueDate(weekly, '2026-12-07', '2026-12-07')).toBe('2026-12-14');
    // 今日が次の回の日なら今日
    expect(nextDueDate(weekly, '2026-12-07', '2026-12-14')).toBe('2026-12-14');
  });

  it('前倒しで完了しても、次の回は元の期日の次', () => {
    const daily: Recurrence = { frequency: 'daily', interval: 1 };
    expect(nextDueDate(daily, '2026-12-20', '2026-12-11')).toBe('2026-12-21');
  });
});

describe('shiftStartDate', () => {
  it('期日との間隔を保つ', () => {
    expect(shiftStartDate('2026-12-05', '2026-12-07', '2026-12-14')).toBe('2026-12-12');
    expect(shiftStartDate(null, '2026-12-07', '2026-12-14')).toBeNull();
  });
});

describe('validateRecurrence', () => {
  it('曜日を並べ替え、重複を除く', () => {
    expect(validateRecurrence({ frequency: 'weekly', interval: 1, weekdays: [4, 1, 4] })).toEqual({
      frequency: 'weekly',
      interval: 1,
      weekdays: [1, 4],
    });
  });

  it('間隔や曜日が正しくなければエラー', () => {
    expect(() => validateRecurrence({ frequency: 'daily', interval: 0 })).toThrow();
    expect(() => validateRecurrence({ frequency: 'weekly', interval: 1, weekdays: [] })).toThrow();
    expect(() =>
      validateRecurrence({ frequency: 'monthly', interval: 1, by: 'day', day: 32 }),
    ).toThrow();
  });
});

describe('プリセットと説明', () => {
  it('期日から既定のルールを作る（12/25 は最終金曜日）', () => {
    expect(presetRecurrence('monthlyWeekday', '2026-12-25')).toEqual({
      frequency: 'monthly',
      interval: 1,
      by: 'weekday',
      week: -1,
      weekday: 5,
    });
    expect(presetRecurrence('monthlyWeekday', '2026-12-08')).toMatchObject({ week: 2, weekday: 2 });
    expect(presetOf(presetRecurrence('weekdays', '2026-12-08'))).toBe('weekdays');
  });

  it('説明の文', () => {
    expect(describeRecurrence({ frequency: 'daily', interval: 2 })).toBe('2 日ごと');
    expect(describeRecurrence({ frequency: 'weekly', interval: 1, weekdays: [1, 4] })).toBe(
      '毎週 月・木',
    );
    expect(describeRecurrence(presetRecurrence('weekdays', '2026-12-08'))).toBe('平日（月〜金）');
    expect(
      describeRecurrence({ frequency: 'monthly', interval: 1, by: 'weekday', week: 2, weekday: 2 }),
    ).toBe('毎月 第2火曜日');
  });
});
