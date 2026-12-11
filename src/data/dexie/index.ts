import type { Repositories } from '../repositories';
import { createBackupRepository } from './backupRepository';
import type { KinariDB } from './db';
import { createProjectRepository } from './projectRepository';
import { defaultRepositoryDeps, type RepositoryDeps } from './shared';
import { createStatusRepository } from './statusRepository';
import { createTagRepository } from './tagRepository';
import { createTaskRepository } from './taskRepository';
import { createTriageStageRepository } from './triageStageRepository';

export { DEFAULT_DB_NAME, openKinariDB, type KinariDB } from './db';
export { SCHEMA_VERSION } from './migrations';
export type { RepositoryDeps } from './shared';

/** IndexedDB（Dexie）を保存先とする Repository 一式を作る */
export function createDexieRepositories(
  db: KinariDB,
  deps: RepositoryDeps = defaultRepositoryDeps,
): Repositories {
  return {
    backup: createBackupRepository(db),
    tasks: createTaskRepository(db, deps),
    statuses: createStatusRepository(db, deps),
    tags: createTagRepository(db, deps),
    projects: createProjectRepository(db, deps),
    triageStages: createTriageStageRepository(db, deps),
  };
}
