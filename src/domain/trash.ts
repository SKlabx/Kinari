import { descendantIds } from './hierarchy';
import type { ID, Task, Timestamp } from './types';

/** ゴミ箱に残しておく日数 */
export const TRASH_RETENTION_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** これより前にゴミ箱に入れたタスクは完全に削除してよい、という境目の日時 */
export function trashPurgeCutoff(now: Date): Date {
  return new Date(now.getTime() - TRASH_RETENTION_DAYS * DAY_MS);
}

/** 完全に削除されるまでの残り日数（切り上げ。過ぎていれば 0） */
export function daysUntilPurge(deletedAt: Timestamp, now: Date): number {
  const purgeAt = new Date(deletedAt).getTime() + TRASH_RETENTION_DAYS * DAY_MS;
  // 画面の時計は 1 分ごとにしか進まないので、削除した直後は now が削除時刻より前のことがある
  const days = Math.ceil((purgeAt - now.getTime()) / DAY_MS);
  return Math.min(TRASH_RETENTION_DAYS, Math.max(0, days));
}

export interface TrashEntry {
  task: Task;
  /** 一緒にゴミ箱に入っているサブタスク（孫以下も含む） */
  descendantIds: ID[];
}

/**
 * ゴミ箱の一覧を、親ごとにまとめる。
 * 親もゴミ箱にあるサブタスクは親の項目に含め、単独では出さない。並び順は受け取った順のまま
 */
export function groupTrash(deleted: readonly Task[]): TrashEntry[] {
  const deletedIds = new Set(deleted.map((task) => task.id));
  return deleted
    .filter((task) => task.parentId === null || !deletedIds.has(task.parentId))
    .map((task) => ({ task, descendantIds: descendantIds(task.id, deleted) }));
}
