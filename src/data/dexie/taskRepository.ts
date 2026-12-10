import { DomainError } from '../../domain/errors';
import { PARENT_CHECK_MESSAGES, checkParent, descendantIds } from '../../domain/hierarchy';
import { nextOrder, sortByOrder } from '../../domain/order';
import { applyTaskPatch, buildTask } from '../../domain/task';
import type { ID, Task } from '../../domain/types';
import type { TaskRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

function notFound(): DomainError {
  return new DomainError('not-found', 'タスクが見つかりません');
}

/** parentId の下に taskId（新規なら null）を置けるかを確かめ、だめならエラーにする */
function assertValidParent(tasks: readonly Task[], taskId: ID | null, parentId: ID): void {
  const parent = tasks.find((task) => task.id === parentId);
  if (!parent || parent.deletedAt !== null) {
    throw new DomainError('not-found', PARENT_CHECK_MESSAGES['not-found']);
  }
  const result = checkParent(tasks, taskId, parentId);
  if (!result.ok) {
    throw new DomainError('invalid-parent', PARENT_CHECK_MESSAGES[result.reason]);
  }
}

export function createTaskRepository(db: KinariDB, deps: RepositoryDeps): TaskRepository {
  async function listActive(): Promise<Task[]> {
    const tasks = await db.tasks.toArray();
    return sortByOrder(tasks.filter((task) => task.deletedAt === null));
  }

  return {
    list: listActive,

    async listDeleted() {
      const tasks = await db.tasks.toArray();
      return tasks
        .filter((task) => task.deletedAt !== null)
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''));
    },

    get(id) {
      return db.tasks.get(id);
    },

    create(input) {
      return db.transaction('rw', db.tasks, db.statuses, async () => {
        const [tasks, statuses] = await Promise.all([db.tasks.toArray(), db.statuses.toArray()]);
        if (input.parentId != null) {
          assertValidParent(tasks, null, input.parentId);
        }
        const task = buildTask(input, {
          id: deps.createId(),
          now: timestamp(deps),
          order: nextOrder(tasks),
          statuses,
        });
        await db.tasks.add(task);
        return task;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.tasks, db.statuses, async () => {
        const task = await db.tasks.get(id);
        if (!task || task.deletedAt !== null) throw notFound();
        if (patch.parentId != null && patch.parentId !== task.parentId) {
          assertValidParent(await db.tasks.toArray(), id, patch.parentId);
        }
        const statuses = await db.statuses.toArray();
        const next = applyTaskPatch(task, patch, statuses, timestamp(deps));
        await db.tasks.put(next);
        return next;
      });
    },

    softDelete(id) {
      return db.transaction('rw', db.tasks, async () => {
        const tasks = await db.tasks.toArray();
        const byId = new Map(tasks.map((task) => [task.id, task]));
        const target = byId.get(id);
        if (!target || target.deletedAt !== null) throw notFound();
        const ids = [id, ...descendantIds(id, tasks)].filter(
          (taskId) => byId.get(taskId)?.deletedAt === null,
        );
        await db.tasks
          .where('id')
          .anyOf(ids)
          .modify({ deletedAt: timestamp(deps) });
        return ids;
      });
    },

    restore(ids) {
      return db.transaction('rw', db.tasks, async () => {
        const tasks = await db.tasks.toArray();
        const byId = new Map(tasks.map((task) => [task.id, task]));
        const toRestore = new Set<ID>();
        for (const id of ids) {
          // ゴミ箱にある祖先もたどって戻す（親がゴミ箱のままだとサブタスクが迷子になるため）
          let current = byId.get(id);
          while (
            current !== undefined &&
            current.deletedAt !== null &&
            !toRestore.has(current.id)
          ) {
            toRestore.add(current.id);
            current = current.parentId === null ? undefined : byId.get(current.parentId);
          }
        }
        const restored = [...toRestore];
        await db.tasks.where('id').anyOf(restored).modify({ deletedAt: null });
        return restored;
      });
    },

    purgeDeleted(deletedBefore) {
      // deletedAt が null のタスクは索引に入らないので、ゴミ箱のタスクだけが対象になる
      return db.tasks.where('deletedAt').below(deletedBefore.toISOString()).delete();
    },

    subscribe(listener, onError) {
      return subscribeQuery(listActive, listener, onError);
    },
  };
}
