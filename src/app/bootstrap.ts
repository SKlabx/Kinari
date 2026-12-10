import { createDexieRepositories, openKinariDB } from '../data/dexie';
import type { Repositories } from '../data/repositories';
import { trashPurgeCutoff } from '../domain/trash';

export interface AppServices {
  repositories: Repositories;
}

async function bootstrap(): Promise<AppServices> {
  const db = openKinariDB();
  await db.open();
  const repositories = createDexieRepositories(db);

  // 30 日を過ぎたゴミ箱のタスクを完全に削除する。失敗してもアプリは使えるので、記録だけ残す
  try {
    await repositories.tasks.purgeDeleted(trashPurgeCutoff(new Date()));
  } catch (error: unknown) {
    console.error('ゴミ箱の整理に失敗しました', error);
  }

  return { repositories };
}

let servicesPromise: Promise<AppServices> | null = null;

/** アプリ全体で 1 度だけ起動処理を行い、その結果を共有する */
export function getAppServices(): Promise<AppServices> {
  servicesPromise ??= bootstrap();
  return servicesPromise;
}
