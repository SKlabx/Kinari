import { ORDER_STEP, sortByOrder } from './order';
import type { ID, StatusDef, Task } from './types';

export interface BoardColumn {
  status: StatusDef;
  tasks: Task[];
}

/** ステータスごとの列に分ける（列はステータスの並び順、カードは order 順） */
export function groupTasksByStatus(
  tasks: readonly Task[],
  statuses: readonly StatusDef[],
): BoardColumn[] {
  const byStatus = new Map<ID, Task[]>();
  for (const task of tasks) {
    const list = byStatus.get(task.statusId) ?? [];
    list.push(task);
    byStatus.set(task.statusId, list);
  }
  return sortByOrder(statuses).map((status) => ({
    status,
    tasks: sortByOrder(byStatus.get(status.id) ?? []),
  }));
}

/** 2 つのカードの間に置くときの order（前後がなければ端に置く） */
export function orderBetween(before: number | undefined, after: number | undefined): number {
  if (before === undefined && after === undefined) return ORDER_STEP;
  if (before === undefined) return (after ?? 0) - ORDER_STEP;
  if (after === undefined) return before + ORDER_STEP;
  return (before + after) / 2;
}

export interface CardMove {
  statusId: ID;
  order: number;
}

/**
 * カードを toStatusId の列の toIndex 番目（移動後の位置）に動かすときの、新しいステータスと order。
 * 位置が変わらなければ null。
 */
export function planCardMove(
  columns: readonly BoardColumn[],
  taskId: ID,
  toStatusId: ID,
  toIndex: number,
): CardMove | null {
  const target = columns.find((column) => column.status.id === toStatusId);
  if (!target) return null;
  const task = columns.flatMap((column) => column.tasks).find((t) => t.id === taskId);
  if (!task) return null;

  const others = target.tasks.filter((t) => t.id !== taskId);
  const index = Math.max(0, Math.min(toIndex, others.length));
  const sameColumn = task.statusId === toStatusId;
  if (sameColumn && target.tasks.findIndex((t) => t.id === taskId) === index) return null;

  return {
    statusId: toStatusId,
    order: orderBetween(others[index - 1]?.order, others[index]?.order),
  };
}
