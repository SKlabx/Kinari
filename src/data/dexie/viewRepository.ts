import { DomainError } from '../../domain/errors';
import { nextOrder, sortByOrder } from '../../domain/order';
import type { View } from '../../domain/types';
import { requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { ViewRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

export function createViewRepository(db: KinariDB, deps: RepositoryDeps): ViewRepository {
  async function list(): Promise<View[]> {
    return sortByOrder(await db.views.toArray());
  }

  return {
    list,

    get(id) {
      return db.views.get(id);
    },

    create(input) {
      return db.transaction('rw', db.views, async () => {
        const views = await db.views.toArray();
        const now = timestamp(deps);
        const view: View = {
          ...input,
          id: deps.createId(),
          name: requireName(input.name),
          order: nextOrder(views),
          createdAt: now,
          updatedAt: now,
        };
        await db.views.add(view);
        return view;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.views, async () => {
        const current = await db.views.get(id);
        if (!current) throw new DomainError('not-found', 'ビューが見つかりません');
        const next = mergeDefined<View>(current, patch);
        if (patch.name !== undefined) next.name = requireName(patch.name);
        next.updatedAt = timestamp(deps);
        await db.views.put(next);
        return next;
      });
    },

    remove(id) {
      return db.views.delete(id);
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
