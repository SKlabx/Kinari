import { describe, expect, it } from 'vitest';
import { postponedDueDate } from './postpone';

const now = new Date(2026, 11, 11, 15, 0); // 2026-12-11

describe('postponedDueDate', () => {
  it('期日の翌日にする（今日・未来）', () => {
    expect(postponedDueDate('2026-12-11', now)).toBe('2026-12-12');
    expect(postponedDueDate('2026-12-20', now)).toBe('2026-12-21');
  });

  it('月や年をまたいでも 1 日延ばす', () => {
    expect(postponedDueDate('2026-12-31', now)).toBe('2027-01-01');
  });

  it('期日が過ぎていれば明日にする', () => {
    expect(postponedDueDate('2026-12-01', now)).toBe('2026-12-12');
    expect(postponedDueDate('2026-12-10', now)).toBe('2026-12-12');
  });

  it('期日がなければ明日にする', () => {
    expect(postponedDueDate(null, now)).toBe('2026-12-12');
  });
});
