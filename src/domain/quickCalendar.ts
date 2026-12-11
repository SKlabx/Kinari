import { taskSpan } from './calendar';
import type { DateOnly, Task, TimeOfDay } from './types';

/** その日の予定の 1 件。time は時刻（null は終日） */
export interface DayAgendaItem {
  task: Task;
  time: TimeOfDay | null;
}

/** タスクを表示する時刻。その日が期日なら期日の時刻、開始日なら開始の時刻 */
function timeOn(task: Task, day: DateOnly): TimeOfDay | null {
  if (task.dueDate === day && task.dueTime !== null) return task.dueTime;
  if (task.startDate === day && task.startTime !== null) return task.startTime;
  return null;
}

/**
 * その日にかかるタスク（開始日〜期日にその日を含む）を、時刻のあるもの（早い順）→ 終日の順に並べる。
 * ゴミ箱のタスクと Inbox（未仕分け）のタスクは出さない
 */
export function dayAgenda(tasks: readonly Task[], day: DateOnly): DayAgendaItem[] {
  return tasks
    .filter((task) => {
      if (task.deletedAt !== null || task.inbox) return false;
      const span = taskSpan(task);
      return span !== null && span.start <= day && day <= span.end;
    })
    .map((task) => ({ task, time: timeOn(task, day) }))
    .sort((a, b) => {
      if (a.time !== b.time) {
        if (a.time === null) return 1;
        if (b.time === null) return -1;
        return a.time < b.time ? -1 : 1;
      }
      return a.task.order - b.task.order;
    });
}

/** 予定がある日の集合（週の帯に点を出すため） */
export function daysWithTasks(tasks: readonly Task[], days: readonly DateOnly[]): Set<DateOnly> {
  return new Set(days.filter((day) => dayAgenda(tasks, day).length > 0));
}
