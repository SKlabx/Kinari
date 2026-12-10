import { endOfWeek, startOfWeek } from 'date-fns';
import { formatDateLabel, toDateOnly, WEEK_STARTS_ON } from '../lib/date';
import { isOverdue } from './completion';
import type { QueryContext, QueryResult, TaskGroup } from './query';
import { isTaskDone } from './task';
import type { DateOnly, StatusDef, Task } from './types';

/** あらかじめ用意された、条件の決まったビュー */
export const SMART_VIEW_IDS = ['today', 'week', 'overdue'] as const;
export type SmartViewId = (typeof SMART_VIEW_IDS)[number];

export const SMART_VIEW_LABELS: Record<SmartViewId, string> = {
  today: '今日',
  week: '今週',
  overdue: '期限切れ',
};

export function isSmartViewId(value: string | undefined): value is SmartViewId {
  return SMART_VIEW_IDS.some((id) => id === value);
}

/** 期日の早い順（同じ日なら時刻の早い順、時刻なしはその日の最後）。同じなら並び順 */
function compareDue(a: Task, b: Task): number {
  const dateA = a.dueDate ?? '9999-12-31';
  const dateB = b.dueDate ?? '9999-12-31';
  if (dateA !== dateB) return dateA < dateB ? -1 : 1;
  const timeA = a.dueTime ?? '24:00';
  const timeB = b.dueTime ?? '24:00';
  if (timeA !== timeB) return timeA < timeB ? -1 : 1;
  return a.order - b.order;
}

function byDue(tasks: readonly Task[]): Task[] {
  return [...tasks].sort(compareDue);
}

/** 未完了で、期日が今日より前のタスク（今日の時刻を過ぎたものは「今日」に含める） */
function isOverdueBeforeToday(
  task: Task,
  statuses: readonly StatusDef[],
  today: DateOnly,
): boolean {
  return task.dueDate !== null && task.dueDate < today && !isTaskDone(task, statuses);
}

function selectToday(tasks: readonly Task[], ctx: QueryContext): QueryResult {
  const today = toDateOnly(ctx.now);
  const overdue = byDue(tasks.filter((task) => isOverdueBeforeToday(task, ctx.statuses, today)));
  const dueToday = byDue(tasks.filter((task) => task.dueDate === today));
  const sections: TaskGroup[] = [
    { key: 'overdue', label: '期限切れ', color: 'red', tasks: overdue },
    { key: 'today', label: '今日', color: 'orange', tasks: dueToday },
  ];
  const groups = sections.filter((group) => group.tasks.length > 0);
  return { tasks: [...overdue, ...dueToday], groups };
}

function selectWeek(tasks: readonly Task[], ctx: QueryContext): QueryResult {
  const first = toDateOnly(startOfWeek(ctx.now, { weekStartsOn: WEEK_STARTS_ON }));
  const last = toDateOnly(endOfWeek(ctx.now, { weekStartsOn: WEEK_STARTS_ON }));
  const inWeek = byDue(
    tasks.filter((task) => task.dueDate !== null && task.dueDate >= first && task.dueDate <= last),
  );
  const groups: TaskGroup[] = [];
  for (const task of inWeek) {
    const date = task.dueDate ?? '';
    const group = groups.at(-1);
    if (group?.key === date) {
      group.tasks.push(task);
    } else {
      groups.push({ key: date, label: formatDateLabel(date, ctx.now), color: null, tasks: [task] });
    }
  }
  return { tasks: inWeek, groups };
}

function selectOverdue(tasks: readonly Task[], ctx: QueryContext): QueryResult {
  return {
    tasks: byDue(tasks.filter((task) => isOverdue(task, ctx.statuses, ctx.now))),
    groups: null,
  };
}

/** スマートビューに出すタスクと見出し */
export const SMART_VIEW_SELECTORS: Record<
  SmartViewId,
  (tasks: readonly Task[], ctx: QueryContext) => QueryResult
> = {
  today: selectToday,
  week: selectWeek,
  overdue: selectOverdue,
};

/** サイドバーに出す件数（未完了のタスクだけ数える） */
export function countSmartView(id: SmartViewId, tasks: readonly Task[], ctx: QueryContext): number {
  return SMART_VIEW_SELECTORS[id](tasks, ctx).tasks.filter(
    (task) => !isTaskDone(task, ctx.statuses),
  ).length;
}
