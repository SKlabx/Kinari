import { isTaskDone } from './task';
import type { ID, StatusDef, Task } from './types';

/** サブタスクの進み具合（直下の子だけを数える） */
export interface SubtaskProgress {
  done: number;
  total: number;
}

/** 一覧の 1 行：字下げの深さと、子の有無・折りたたみの状態 */
export interface TaskTreeRow {
  task: Task;
  /** 一覧の中での深さ（親が一覧に出ていないタスクは 0） */
  depth: number;
  /** 一覧に出ている子があるか（折りたたみのボタンを出すか） */
  hasChildren: boolean;
  collapsed: boolean;
  progress: SubtaskProgress | null;
}

/** 親ごとの直下の子の数と、そのうち完了の数（子のないタスクは含めない） */
export function subtaskProgressMap(
  allTasks: readonly Task[],
  statuses: readonly StatusDef[],
): Map<ID, SubtaskProgress> {
  const map = new Map<ID, SubtaskProgress>();
  for (const task of allTasks) {
    if (task.parentId === null) continue;
    const entry = map.get(task.parentId) ?? { done: 0, total: 0 };
    entry.total += 1;
    if (isTaskDone(task, statuses)) entry.done += 1;
    map.set(task.parentId, entry);
  }
  return map;
}

/**
 * 表示するタスク（並び替え済み）を、親の下に子を並べた行にする。
 * - 親が一覧に出ていない子は、最上位の行として出す（絞り込みで親だけ外れた場合など）
 * - 兄弟の順番は、渡された順のまま
 * - 折りたたんだ親の子孫は出さない
 */
export function buildTaskTree(
  tasks: readonly Task[],
  progress: ReadonlyMap<ID, SubtaskProgress>,
  collapsed: ReadonlySet<ID>,
): TaskTreeRow[] {
  const shown = new Set(tasks.map((task) => task.id));
  const children = new Map<ID, Task[]>();
  const roots: Task[] = [];
  for (const task of tasks) {
    if (task.parentId !== null && shown.has(task.parentId) && task.parentId !== task.id) {
      const list = children.get(task.parentId);
      if (list) list.push(task);
      else children.set(task.parentId, [task]);
    } else {
      roots.push(task);
    }
  }

  const rows: TaskTreeRow[] = [];
  const visited = new Set<ID>();
  // 折りたたんだ親の子孫：行は出さないが、たどり済みとして扱う
  const hide = (task: Task) => {
    if (visited.has(task.id)) return;
    visited.add(task.id);
    for (const child of children.get(task.id) ?? []) hide(child);
  };
  const visit = (task: Task, depth: number) => {
    if (visited.has(task.id)) return;
    visited.add(task.id);
    const kids = children.get(task.id) ?? [];
    const isCollapsed = kids.length > 0 && collapsed.has(task.id);
    rows.push({
      task,
      depth,
      hasChildren: kids.length > 0,
      collapsed: isCollapsed,
      progress: progress.get(task.id) ?? null,
    });
    for (const child of kids) {
      if (isCollapsed) hide(child);
      else visit(child, depth + 1);
    }
  };
  for (const root of roots) visit(root, 0);

  // 親子が循環していて、どこからもたどれなかったタスクも落とさない
  for (const task of tasks) {
    if (!visited.has(task.id)) visit(task, 0);
  }
  return rows;
}
