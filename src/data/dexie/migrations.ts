import type Dexie from 'dexie';
import { createDefaultTriageStages } from '../../domain/triage';
import { createId } from '../../lib/id';

/**
 * 現在のスキーマのバージョン。
 * データ構造を変えるときは、既存の version() を書き換えずに新しい version() を追加し、
 * 必要なら .upgrade() で既存データを変換する。追加したらテストも書く。
 */
export const SCHEMA_VERSION = 3;

export function applyMigrations(db: Dexie): void {
  // v1：初期スキーマ
  // 先頭が主キー。それ以外は検索に使う索引（null の値は索引に入らない）。
  // *tagIds は配列の各要素で検索できる索引。
  db.version(1).stores({
    tasks: 'id, statusId, projectId, parentId, dueDate, deletedAt, *tagIds',
    statuses: 'id',
    tags: 'id',
    projects: 'id',
    views: 'id',
  });

  // v2：繰り返しタスク（recurrence・recurrenceSourceId）。索引は変えず、既存のタスクに null を入れる
  db.version(2)
    .stores({})
    .upgrade((tx) =>
      tx
        .table('tasks')
        .toCollection()
        .modify((task: Record<string, unknown>) => {
          task.recurrence ??= null;
          task.recurrenceSourceId ??= null;
        }),
    );

  // v3：Inbox（tasks.inbox）と仕分けの段階（triageStages）を足し、保存したビュー（views）をなくす。
  // 既存のタスクは仕分け済みとして扱う
  db.version(3)
    .stores({ views: null, triageStages: 'id' })
    .upgrade(async (tx) => {
      await tx
        .table('tasks')
        .toCollection()
        .modify((task: Record<string, unknown>) => {
          task.inbox ??= false;
        });
      const stages = tx.table('triageStages');
      if ((await stages.count()) === 0) {
        await stages.bulkAdd(createDefaultTriageStages(createId));
      }
    });
}
