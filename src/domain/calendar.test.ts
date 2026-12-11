import { describe, expect, it } from 'vitest';
import {
  calendarWeeks,
  layoutWeek,
  moveTaskDates,
  shiftAnchor,
  taskSpan,
  undatedTasks,
} from './calendar';
import type { Task } from './types';

let order = 0;
function task(id: string, overrides: Partial<Task> = {}): Task {
  order += 1;
  return {
    id,
    title: id,
    statusId: 'todo',
    priority: null,
    dueDate: null,
    dueTime: null,
    startDate: null,
    startTime: null,
    tagIds: [],
    projectId: null,
    parentId: null,
    body: '',
    order,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    deletedAt: null,
    recurrence: null,
    recurrenceSourceId: null,
    inbox: false,
    color: null,
    ...overrides,
  };
}

describe('calendarWeeks', () => {
  it('月表示は、その月を含む日曜始まりの週を並べる', () => {
    const weeks = calendarWeeks('2026-12-10', 'month');
    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.[0]).toBe('2026-11-29');
    expect(weeks[4]?.[6]).toBe('2027-01-02');
  });

  it('週表示は、その日を含む 1 週', () => {
    expect(calendarWeeks('2026-12-10', 'week')).toEqual([
      [
        '2026-12-06',
        '2026-12-07',
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
        '2026-12-11',
        '2026-12-12',
      ],
    ]);
  });
});

describe('1 日表示', () => {
  it('その日だけを表示し、1 日ずつ動かす', () => {
    expect(calendarWeeks('2026-12-10', 'day')).toEqual([['2026-12-10']]);
    expect(shiftAnchor('2026-12-31', 'day', 1)).toBe('2027-01-01');
    expect(shiftAnchor('2026-12-10', 'day', -1)).toBe('2026-12-09');
  });
});

describe('shiftAnchor', () => {
  it('月は 1 日へ、週は 7 日ずつ動かす', () => {
    expect(shiftAnchor('2026-01-31', 'month', 1)).toBe('2026-02-01');
    expect(shiftAnchor('2026-01-15', 'month', -1)).toBe('2025-12-01');
    expect(shiftAnchor('2026-12-10', 'week', 1)).toBe('2026-12-17');
  });
});

describe('taskSpan', () => {
  it('期日の日に置き、開始日があれば帯にする', () => {
    expect(taskSpan(task('a', { dueDate: '2026-12-10' }))).toEqual({
      start: '2026-12-10',
      end: '2026-12-10',
    });
    expect(taskSpan(task('b', { startDate: '2026-12-08', dueDate: '2026-12-10' }))).toEqual({
      start: '2026-12-08',
      end: '2026-12-10',
    });
  });

  it('開始日が期日より後なら期日だけ、日付がなければ出さない', () => {
    expect(taskSpan(task('c', { startDate: '2026-12-12', dueDate: '2026-12-10' }))).toEqual({
      start: '2026-12-10',
      end: '2026-12-10',
    });
    expect(taskSpan(task('d', { startDate: '2026-12-12' }))).toEqual({
      start: '2026-12-12',
      end: '2026-12-12',
    });
    expect(taskSpan(task('e'))).toBeNull();
    expect(
      undatedTasks([task('e'), task('f', { dueDate: '2026-12-01' })]).map((t) => t.id),
    ).toEqual(['e']);
  });
});

describe('layoutWeek', () => {
  const week = calendarWeeks('2026-12-10', 'week')[0] ?? [];

  it('重ならないように段を分け、週の外へ続く帯は切り取る', () => {
    const tasks = [
      task('長い', { startDate: '2026-12-01', dueDate: '2026-12-08' }),
      task('水曜', { dueDate: '2026-12-09' }),
      task('月〜木', { startDate: '2026-12-07', dueDate: '2026-12-10' }),
      task('来週まで', { startDate: '2026-12-11', dueDate: '2026-12-20' }),
      task('範囲外', { dueDate: '2026-12-30' }),
    ];
    const segments = layoutWeek(week, tasks).map((s) => [
      s.task.id,
      s.startColumn,
      s.endColumn,
      s.lane,
      s.continuesBefore,
      s.continuesAfter,
    ]);
    expect(segments).toEqual([
      ['長い', 0, 2, 0, true, false],
      ['月〜木', 1, 4, 1, false, false],
      ['水曜', 3, 3, 0, false, false],
      ['来週まで', 5, 6, 0, false, true],
    ]);
  });
});

describe('moveTaskDates', () => {
  it('掴んだ日から落とした日までの差だけ、期日と開始日を動かす', () => {
    const t = task('a', { startDate: '2026-12-08', dueDate: '2026-12-10' });
    expect(moveTaskDates(t, '2026-12-09', '2026-12-12')).toEqual({
      startDate: '2026-12-11',
      dueDate: '2026-12-13',
    });
    expect(moveTaskDates(task('b', { dueDate: '2026-12-31' }), '2026-12-31', '2027-01-02')).toEqual(
      {
        startDate: null,
        dueDate: '2027-01-02',
      },
    );
  });
});
