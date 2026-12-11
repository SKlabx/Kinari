import { DomainError } from '../../domain/errors';
import { nextOrder, sortByOrder } from '../../domain/order';
import { MAX_TRIAGE_STAGES, requireQuestion } from '../../domain/triage';
import type { TriageStage } from '../../domain/types';
import type { TriageStageRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, type RepositoryDeps } from './shared';

export function createTriageStageRepository(
  db: KinariDB,
  deps: RepositoryDeps,
): TriageStageRepository {
  async function list(): Promise<TriageStage[]> {
    return sortByOrder(await db.triageStages.toArray());
  }

  return {
    list,

    create(question) {
      return db.transaction('rw', db.triageStages, async () => {
        const stages = await db.triageStages.toArray();
        if (stages.length >= MAX_TRIAGE_STAGES) {
          throw new DomainError(
            'validation',
            `段階は${String(MAX_TRIAGE_STAGES)}つまでです`,
          );
        }
        const stage: TriageStage = {
          id: deps.createId(),
          question: requireQuestion(question),
          order: nextOrder(stages),
        };
        await db.triageStages.add(stage);
        return stage;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.triageStages, async () => {
        const current = await db.triageStages.get(id);
        if (!current) throw new DomainError('not-found', '段階が見つかりません');
        const next: TriageStage = {
          ...current,
          question: patch.question === undefined ? current.question : requireQuestion(patch.question),
          order: patch.order ?? current.order,
        };
        await db.triageStages.put(next);
        return next;
      });
    },

    remove(id) {
      return db.transaction('rw', db.triageStages, async () => {
        if ((await db.triageStages.count()) <= 1) {
          throw new DomainError('validation', '段階は最低 1 つ必要です');
        }
        await db.triageStages.delete(id);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
