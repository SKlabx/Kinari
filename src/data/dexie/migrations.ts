import type Dexie from 'dexie';

/**
 * 現在のスキーマのバージョン。
 * データ構造を変えるときは、既存の version() を書き換えずに新しい version() を追加し、
 * 必要なら .upgrade() で既存データを変換する。追加したらテストも書く。
 */
export const SCHEMA_VERSION = 1;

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
}
