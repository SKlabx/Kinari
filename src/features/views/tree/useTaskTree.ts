import { useCallback, useMemo, type CSSProperties } from 'react';
import { buildTaskTree, subtaskProgressMap, type TaskTreeRow } from '../../../domain/taskTree';
import type { StatusDef, Task } from '../../../domain/types';
import { useCollapsedIds } from '../../../state/collapsedTasks';

/** 字下げは 6 段まで（それより深くても幅を取りすぎないように） */
const MAX_INDENT = 6;

export function indentStyle(depth: number): CSSProperties {
  return { paddingLeft: `${String(Math.min(depth, MAX_INDENT) * 1.25)}rem` };
}

/**
 * 表示するタスクを、親の下に子を並べた行にする関数を返す（グループごとに呼べるように）。
 * 進み具合は、絞り込みに関係なくすべてのタスクで数える
 */
export function useTaskTree(
  allTasks: readonly Task[],
  statuses: readonly StatusDef[],
): (tasks: readonly Task[]) => TaskTreeRow[] {
  const collapsedIds = useCollapsedIds();
  const progress = useMemo(() => subtaskProgressMap(allTasks, statuses), [allTasks, statuses]);
  const collapsed = useMemo(() => new Set(collapsedIds), [collapsedIds]);
  return useCallback(
    (tasks: readonly Task[]) => buildTaskTree(tasks, progress, collapsed),
    [progress, collapsed],
  );
}
