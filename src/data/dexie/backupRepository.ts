import type { BackupRepository } from '../repositories';
import type { KinariDB } from './db';

export function createBackupRepository(db: KinariDB): BackupRepository {
  const tables = [db.tasks, db.statuses, db.tags, db.projects, db.views];

  return {
    exportAll() {
      return db.transaction('r', tables, async () => ({
        tasks: await db.tasks.toArray(),
        statuses: await db.statuses.toArray(),
        tags: await db.tags.toArray(),
        projects: await db.projects.toArray(),
        views: await db.views.toArray(),
      }));
    },

    replaceAll(data) {
      // 1 つのトランザクションで行うので、途中で失敗したら元のデータのまま残る
      return db.transaction('rw', tables, async () => {
        await Promise.all(tables.map((table) => table.clear()));
        await db.tasks.bulkAdd(data.tasks);
        await db.statuses.bulkAdd(data.statuses);
        await db.tags.bulkAdd(data.tags);
        await db.projects.bulkAdd(data.projects);
        await db.views.bulkAdd(data.views);
      });
    },
  };
}
