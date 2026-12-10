import { DomainError } from '../../domain/errors';
import type { ID, Tag } from '../../domain/types';
import { nameKey, requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { TagRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, type RepositoryDeps } from './shared';

function assertUniqueName(tags: readonly Tag[], name: string, exceptId?: ID): void {
  const key = nameKey(name);
  if (tags.some((tag) => tag.id !== exceptId && nameKey(tag.name) === key)) {
    throw new DomainError('duplicate-name', `「${name}」というタグはすでにあります`);
  }
}

export function createTagRepository(db: KinariDB, deps: RepositoryDeps): TagRepository {
  async function list(): Promise<Tag[]> {
    const tags = await db.tags.toArray();
    return tags.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  }

  return {
    list,

    create(input) {
      return db.transaction('rw', db.tags, async () => {
        const tags = await db.tags.toArray();
        const name = requireName(input.name);
        assertUniqueName(tags, name);
        const tag: Tag = { id: deps.createId(), name, color: input.color };
        await db.tags.add(tag);
        return tag;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.tags, async () => {
        const tags = await db.tags.toArray();
        const current = tags.find((tag) => tag.id === id);
        if (!current) throw new DomainError('not-found', 'タグが見つかりません');
        const next = mergeDefined<Tag>(current, patch);
        if (patch.name !== undefined) {
          next.name = requireName(patch.name);
          assertUniqueName(tags, next.name, id);
        }
        await db.tags.put(next);
        return next;
      });
    },

    remove(id) {
      return db.transaction('rw', db.tags, db.tasks, async () => {
        await db.tasks
          .where('tagIds')
          .equals(id)
          .modify((task) => {
            task.tagIds = task.tagIds.filter((tagId) => tagId !== id);
          });
        await db.tags.delete(id);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
