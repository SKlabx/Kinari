import { DomainError } from './errors';
import type { ID } from './types';

/** サブタスクの最大の深さ。最上位のタスクを 0 として、20 階層下まで作れる */
export const MAX_SUBTASK_DEPTH = 20;

export interface HierarchyNode {
  id: ID;
  parentId: ID | null;
}

function indexById<T extends HierarchyNode>(nodes: readonly T[]): Map<ID, T> {
  return new Map(nodes.map((node) => [node.id, node]));
}

function indexChildren(nodes: readonly HierarchyNode[]): Map<ID, ID[]> {
  const children = new Map<ID, ID[]>();
  for (const node of nodes) {
    if (node.parentId === null) continue;
    const list = children.get(node.parentId);
    if (list) {
      list.push(node.id);
    } else {
      children.set(node.parentId, [node.id]);
    }
  }
  return children;
}

/** タスクの深さ（最上位 = 0）。親子関係が循環していたらエラーにする */
export function depthOf(id: ID, nodes: readonly HierarchyNode[]): number {
  const byId = indexById(nodes);
  const seen = new Set<ID>([id]);
  let depth = 0;
  let parentId = byId.get(id)?.parentId ?? null;
  while (parentId !== null) {
    if (seen.has(parentId)) {
      throw new DomainError('invalid-parent', '親子関係が循環しています');
    }
    seen.add(parentId);
    depth += 1;
    parentId = byId.get(parentId)?.parentId ?? null;
  }
  return depth;
}

/** 子・孫…すべての子孫の ID（幅優先の順） */
export function descendantIds(id: ID, nodes: readonly HierarchyNode[]): ID[] {
  const children = indexChildren(nodes);
  const seen = new Set<ID>([id]);
  const result: ID[] = [];
  let frontier: ID[] = [id];
  while (frontier.length > 0) {
    const next: ID[] = [];
    for (const current of frontier) {
      for (const child of children.get(current) ?? []) {
        if (seen.has(child)) continue;
        seen.add(child);
        result.push(child);
        next.push(child);
      }
    }
    frontier = next;
  }
  return result;
}

/** そのタスクから一番深い子孫までの段数（子がなければ 0） */
export function subtreeHeight(id: ID, nodes: readonly HierarchyNode[]): number {
  const children = indexChildren(nodes);
  const seen = new Set<ID>([id]);
  let height = -1;
  let frontier: ID[] = [id];
  while (frontier.length > 0) {
    height += 1;
    const next: ID[] = [];
    for (const current of frontier) {
      for (const child of children.get(current) ?? []) {
        if (seen.has(child)) continue;
        seen.add(child);
        next.push(child);
      }
    }
    frontier = next;
  }
  return height;
}

export type ParentCheckFailure = 'self' | 'not-found' | 'cycle' | 'too-deep';

export type ParentCheckResult = { ok: true } | { ok: false; reason: ParentCheckFailure };

/**
 * taskId のタスク（新規作成なら null）を parentId の下に置けるかを調べる。
 * 移動するときは、そのタスクの子孫ごと深さを数える。
 */
export function checkParent(
  nodes: readonly HierarchyNode[],
  taskId: ID | null,
  parentId: ID,
): ParentCheckResult {
  if (taskId === parentId) return { ok: false, reason: 'self' };
  if (!nodes.some((node) => node.id === parentId)) return { ok: false, reason: 'not-found' };
  if (taskId !== null && descendantIds(taskId, nodes).includes(parentId)) {
    return { ok: false, reason: 'cycle' };
  }
  const height = taskId === null ? 0 : subtreeHeight(taskId, nodes);
  if (depthOf(parentId, nodes) + 1 + height > MAX_SUBTASK_DEPTH) {
    return { ok: false, reason: 'too-deep' };
  }
  return { ok: true };
}

export const PARENT_CHECK_MESSAGES: Record<ParentCheckFailure, string> = {
  self: 'タスクを自分自身のサブタスクにはできません',
  'not-found': '親タスクが見つかりません',
  cycle: '自分のサブタスクの下には移動できません',
  'too-deep': `サブタスクは${String(MAX_SUBTASK_DEPTH)}階層までです`,
};
