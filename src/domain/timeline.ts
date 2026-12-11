import { addDays, addMonths, endOfMonth, startOfMonth, startOfWeek } from 'date-fns';
import { parseDateOnly, toDateOnly, WEEK_STARTS_ON } from '../lib/date';
import { taskSpan } from './calendar';
import type { DateOnly, Task } from './types';

/** タイムラインの表示期間 */
export type TimelineRange = 'twoWeeks' | 'month' | 'quarter';

export const TIMELINE_RANGES: readonly TimelineRange[] = ['twoWeeks', 'month', 'quarter'];

/** 表示する日付（連続した日）。2 週は基準日の週の始まりから 14 日、1 か月・3 か月は基準日の月の 1 日から */
export function timelineDays(anchor: DateOnly, range: TimelineRange): DateOnly[] {
  const date = parseDateOnly(anchor);
  const first =
    range === 'twoWeeks' ? startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }) : startOfMonth(date);
  const last =
    range === 'twoWeeks'
      ? addDays(first, 13)
      : endOfMonth(range === 'month' ? first : addMonths(first, 2));
  const days: DateOnly[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(toDateOnly(day));
  return days;
}

/** 前・次の期間の基準日（表示している期間の長さだけ動かす） */
export function shiftTimeline(anchor: DateOnly, range: TimelineRange, step: number): DateOnly {
  const date = parseDateOnly(anchor);
  if (range === 'twoWeeks') return toDateOnly(addDays(date, step * 14));
  return toDateOnly(addMonths(startOfMonth(date), step * (range === 'month' ? 1 : 3)));
}

/** プロジェクトの行のキー（プロジェクトなしは NO_PROJECT） */
export const NO_PROJECT = 'none';

/**
 * 帯の端を to の日へ動かしたときの新しい日付。
 * 開始側は期日を越えず、期日側は開始日より前にならない。1 日だけの帯を伸ばすと、もう一方の端を開始日・期日として残す
 */
export function resizeTaskDates(
  task: Task,
  edge: 'start' | 'end',
  to: DateOnly,
): Pick<Task, 'dueDate' | 'startDate'> | null {
  const span = taskSpan(task);
  if (span === null) return null;
  if (edge === 'start') {
    const start = to > span.end ? span.end : to;
    return { startDate: start, dueDate: span.end };
  }
  const end = to < span.start ? span.start : to;
  return { startDate: span.start === end ? task.startDate : span.start, dueDate: end };
}
