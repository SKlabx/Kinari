import { describe, expect, it } from 'vitest';
import { TRASH_RETENTION_DAYS, trashPurgeCutoff } from './trash';

describe('trashPurgeCutoff', () => {
  it(`${String(TRASH_RETENTION_DAYS)} 日前の同じ時刻を返す`, () => {
    const now = new Date('2026-12-31T12:00:00.000Z');
    expect(trashPurgeCutoff(now).toISOString()).toBe('2026-12-01T12:00:00.000Z');
  });
});
