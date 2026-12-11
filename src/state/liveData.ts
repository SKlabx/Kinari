import { useCallback, useEffect, useState } from 'react';
import type { ErrorListener, Listener, Unsubscribe } from '../data/repositories';
import type { Project, StatusDef, Tag, Task, TriageStage } from '../domain/types';
import { useRepositories } from './repositoriesContext';

export type LiveState<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: unknown };

type Subscribe<T> = (listener: Listener<T>, onError: ErrorListener) => Unsubscribe;

/**
 * データ層の subscribe を React の状態につなぐ。
 * subscribe は useCallback などで同じ関数を渡し続けること（変わるたびに購読し直す）。
 */
export function useLiveData<T>(subscribe: Subscribe<T>): LiveState<T> {
  const [state, setState] = useState<LiveState<T>>({ status: 'loading' });

  useEffect(
    () =>
      subscribe(
        (data) => {
          setState({ status: 'ready', data });
        },
        (error) => {
          setState({ status: 'error', error });
        },
      ),
    [subscribe],
  );

  return state;
}

/** ゴミ箱に入っていないタスク（並び順） */
export function useTasks(): LiveState<Task[]> {
  const { tasks } = useRepositories();
  return useLiveData(useCallback<Subscribe<Task[]>>((l, e) => tasks.subscribe(l, e), [tasks]));
}

export function useStatuses(): LiveState<StatusDef[]> {
  const { statuses } = useRepositories();
  return useLiveData(
    useCallback<Subscribe<StatusDef[]>>((l, e) => statuses.subscribe(l, e), [statuses]),
  );
}

/** Inbox の仕分けの段階（並び順） */
export function useTriageStages(): LiveState<TriageStage[]> {
  const { triageStages } = useRepositories();
  return useLiveData(
    useCallback<Subscribe<TriageStage[]>>((l, e) => triageStages.subscribe(l, e), [triageStages]),
  );
}

export function useTags(): LiveState<Tag[]> {
  const { tags } = useRepositories();
  return useLiveData(useCallback<Subscribe<Tag[]>>((l, e) => tags.subscribe(l, e), [tags]));
}

export function useProjects(): LiveState<Project[]> {
  const { projects } = useRepositories();
  return useLiveData(
    useCallback<Subscribe<Project[]>>((l, e) => projects.subscribe(l, e), [projects]),
  );
}

/** ゴミ箱のタスク（削除が新しい順） */
export function useDeletedTasks(): LiveState<Task[]> {
  const { tasks } = useRepositories();
  return useLiveData(
    useCallback<Subscribe<Task[]>>((l, e) => tasks.subscribeDeleted(l, e), [tasks]),
  );
}
