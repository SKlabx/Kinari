import { combineDateTime, parseDateOnly } from '../lib/date';
import { DomainError } from './errors';
import { sortByOrder } from './order';
import { defaultStatusId, isTaskDone } from './task';
import type { ID, StatusDef, Task } from './types';

/** 「完了」にするときに使うステータス：カテゴリ「完了」の並び順の先頭 */
export function doneStatusId(statuses: readonly StatusDef[]): ID {
  const status = sortByOrder(statuses).find((s) => s.category === 'done');
  if (!status) {
    throw new DomainError('not-found', '種類が「完了」のステータスがありません');
  }
  return status.id;
}

/** チェックボックスで完了／未完了を切り替えるときの移し先のステータス */
export function statusIdForCompletion(statuses: readonly StatusDef[], done: boolean): ID {
  return done ? doneStatusId(statuses) : defaultStatusId(statuses);
}

/**
 * 期限切れか。完了しているタスクは期限切れにしない。
 * 時刻があればその時刻を過ぎたら、日付だけならその日が終わったら期限切れ。
 */
export function isOverdue(task: Task, statuses: readonly StatusDef[], now: Date): boolean {
  if (task.dueDate === null || isTaskDone(task, statuses)) return false;
  if (task.dueTime !== null) {
    return now.getTime() > combineDateTime(task.dueDate, task.dueTime).getTime();
  }
  const dueDay = parseDateOnly(task.dueDate);
  const endOfDueDay = new Date(dueDay.getFullYear(), dueDay.getMonth(), dueDay.getDate() + 1);
  return now.getTime() >= endOfDueDay.getTime();
}
