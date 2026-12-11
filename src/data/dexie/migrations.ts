import type Dexie from 'dexie';

/**
 * 現在のスキーマのバージョン。
 * データ構造を変えるときは、既存の version() を書き換えずに新しい version() を追加し、
 * 必要なら .upgrade() で既存データを変換する。追加したらテストも書く。
 */
export const SCHEMA_VERSION = 5;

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

  // v3：Inbox（tasks.inbox）を足し、保存したビュー（views）をなくす。既存のタスクは仕分け済みとして扱う。
  // （v3 で足した仕分けの段階 triageStages は、v4 で固定の判定フローに替えたため使わない）
  db.version(3)
    .stores({ views: null, triageStages: 'id' })
    .upgrade((tx) =>
      tx
        .table('tasks')
        .toCollection()
        .modify((task: Record<string, unknown>) => {
          task.inbox ??= false;
        }),
    );

  // v4：仕分けを固定の判定フローにしたので、仕分けの段階（triageStages）をなくす
  db.version(4).stores({ triageStages: null });

  // v5：タスクに帯の色（tasks.color）を足す。既存のタスクは自動（null）
  db.version(5)
    .stores({})
    .upgrade((tx) =>
      tx
        .table('tasks')
        .toCollection()
        .modify((task: Record<string, unknown>) => {
          task.color ??= null;
        }),
    );
}
