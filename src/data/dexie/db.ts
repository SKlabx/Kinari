import Dexie, { type EntityTable } from 'dexie';
import { createDefaultStatuses } from '../../domain/defaults';
import type { Project, StatusDef, Tag, Task, View } from '../../domain/types';
import { createId, type ID } from '../../lib/id';
import { applyMigrations } from './migrations';

export type KinariDB = Dexie & {
  tasks: EntityTable<Task, 'id'>;
  statuses: EntityTable<StatusDef, 'id'>;
  tags: EntityTable<Tag, 'id'>;
  projects: EntityTable<Project, 'id'>;
  views: EntityTable<View, 'id'>;
};

export const DEFAULT_DB_NAME = 'kinari';

export interface OpenDBOptions {
  createId?: () => ID;
}

/** データベースを準備する（実際に開くのは最初にアクセスしたとき） */
export function openKinariDB(name = DEFAULT_DB_NAME, options: OpenDBOptions = {}): KinariDB {
  const db = new Dexie(name) as KinariDB;
  applyMigrations(db);
  // データベースを初めて作ったときだけ実行される（同じトランザクションの中で既定のステータスを入れる）
  db.on('populate', () => {
    void db.statuses.bulkAdd(createDefaultStatuses(options.createId ?? createId));
  });
  return db;
}
