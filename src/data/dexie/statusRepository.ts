import { DomainError } from '../../domain/errors';
import { nextOrder, sortByOrder } from '../../domain/order';
import { resolveCompletedAt } from '../../domain/task';
import type { ID, StatusDef } from '../../domain/types';
import { nameKey, requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { StatusRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

function assertUniqueName(statuses: readonly StatusDef[], name: string, exceptId?: ID): void {
  const key = nameKey(name);
  if (statuses.some((status) => status.id !== exceptId && nameKey(status.name) === key)) {
    throw new DomainError('duplicate-name', `「${name}」というステータスはすでにあります`);
  }
}

/** 「完了」の種類のステータスがなくなると、チェックボックスで完了にできなくなるため残す */
function assertDoneRemains(statuses: readonly StatusDef[], changedId: ID): void {
  if (!statuses.some((status) => status.id !== changedId && status.category === 'done')) {
    throw new DomainError(
      'last-done-status',
      '種類が「完了」のステータスは最低 1 つ必要です',
    );
  }
}

export function createStatusRepository(db: KinariDB, deps: RepositoryDeps): StatusRepository {
  async function list(): Promise<StatusDef[]> {
    return sortByOrder(await db.statuses.toArray());
  }

  return {
    list,

    create(input) {
      return db.transaction('rw', db.statuses, async () => {
        const statuses = await db.statuses.toArray();
        const name = requireName(input.name);
        assertUniqueName(statuses, name);
        const status: StatusDef = {
          id: deps.createId(),
          name,
          color: input.color,
          category: input.category,
          order: nextOrder(statuses),
        };
        await db.statuses.add(status);
        return status;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.statuses, db.tasks, async () => {
        const statuses = await db.statuses.toArray();
        const current = statuses.find((status) => status.id === id);
        if (!current) throw new DomainError('not-found', 'ステータスが見つかりません');
        const next = mergeDefined<StatusDef>(current, patch);
        if (patch.name !== undefined) {
          next.name = requireName(patch.name);
          assertUniqueName(statuses, next.name, id);
        }
        if (current.category === 'done' && next.category !== 'done') {
          assertDoneRemains(statuses, id);
        }
        if (current.category !== next.category) {
          // 完了カテゴリに出入りしたら、このステータスのタスクの完了時刻も合わせる
          const now = timestamp(deps);
          await db.tasks
            .where('statusId')
            .equals(id)
            .modify((task) => {
              task.completedAt = resolveCompletedAt(
                task.completedAt,
                current.category,
                next.category,
                now,
              );
            });
        }
        await db.statuses.put(next);
        return next;
      });
    },

    remove(id, replacementId) {
      return db.transaction('rw', db.statuses, db.tasks, async () => {
        const statuses = await db.statuses.toArray();
        const target = statuses.find((status) => status.id === id);
        if (!target) throw new DomainError('not-found', 'ステータスが見つかりません');
        if (statuses.length <= 1) {
          throw new DomainError('last-status', 'ステータスは最低 1 つ必要です');
        }
        if (target.category === 'done') assertDoneRemains(statuses, id);
        const replacement = statuses.find((status) => status.id === replacementId);
        if (!replacement || replacement.id === id) {
          throw new DomainError('invalid-replacement', '移し先のステータスを選んでください');
        }
        const now = timestamp(deps);
        await db.tasks
          .where('statusId')
          .equals(id)
          .modify((task) => {
            task.statusId = replacement.id;
            task.completedAt = resolveCompletedAt(
              task.completedAt,
              target.category,
              replacement.category,
              now,
            );
            task.updatedAt = now;
          });
        await db.statuses.delete(id);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
