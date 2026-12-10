import { DomainError } from '../../domain/errors';
import { nextOrder, sortByOrder } from '../../domain/order';
import { normalizeProjectIcon } from '../../domain/projects';
import type { Project } from '../../domain/types';
import { requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { ProjectRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

export function createProjectRepository(db: KinariDB, deps: RepositoryDeps): ProjectRepository {
  async function list(): Promise<Project[]> {
    return sortByOrder(await db.projects.toArray());
  }

  return {
    list,

    create(input) {
      return db.transaction('rw', db.projects, async () => {
        const projects = await db.projects.toArray();
        const now = timestamp(deps);
        const project: Project = {
          id: deps.createId(),
          name: requireName(input.name),
          color: input.color,
          icon: normalizeProjectIcon(input.icon),
          archived: false,
          order: nextOrder(projects),
          createdAt: now,
          updatedAt: now,
        };
        await db.projects.add(project);
        return project;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.projects, async () => {
        const current = await db.projects.get(id);
        if (!current) throw new DomainError('not-found', 'プロジェクトが見つかりません');
        const next = mergeDefined<Project>(current, patch);
        if (patch.name !== undefined) next.name = requireName(patch.name);
        if (patch.icon !== undefined) next.icon = normalizeProjectIcon(patch.icon);
        next.updatedAt = timestamp(deps);
        await db.projects.put(next);
        return next;
      });
    },

    remove(id) {
      return db.transaction('rw', db.projects, db.tasks, db.views, async () => {
        await db.tasks.where('projectId').equals(id).modify({ projectId: null });
        await db.views.filter((view) => view.projectId === id).modify({ projectId: null });
        await db.projects.delete(id);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
