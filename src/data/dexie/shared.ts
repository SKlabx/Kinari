import { liveQuery } from 'dexie';
import type { Timestamp } from '../../domain/types';
import { createId, type ID } from '../../lib/id';
import type { ErrorListener, Listener, Unsubscribe } from '../repositories';

/** テストで時刻や ID を固定できるように、外から渡せるようにしておく */
export interface RepositoryDeps {
  now: () => Date;
  createId: () => ID;
}

export const defaultRepositoryDeps: RepositoryDeps = {
  now: () => new Date(),
  createId,
};

export function timestamp(deps: RepositoryDeps): Timestamp {
  return deps.now().toISOString();
}

function reportError(error: unknown): void {
  console.error(error);
}

/** Dexie の liveQuery を使い、データが変わるたびに query の結果を listener に渡す */
export function subscribeQuery<T>(
  query: () => Promise<T>,
  listener: Listener<T>,
  onError: ErrorListener = reportError,
): Unsubscribe {
  const subscription = liveQuery(query).subscribe({
    next: listener,
    error: (error: unknown) => {
      onError(error);
    },
  });
  return () => {
    subscription.unsubscribe();
  };
}
