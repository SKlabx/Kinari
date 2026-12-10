import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import type { ID } from '../domain/types';

/** 開いているタスクを URL（?task=ID）に残す。リロードしても同じタスクが開いたままになる */
export const TASK_PARAM = 'task';

export interface TaskPanelControls {
  openTaskId: string | null;
  openTask: (id: ID) => void;
  closeTask: () => void;
}

export function useTaskPanel(): TaskPanelControls {
  const [params, setParams] = useSearchParams();
  const openTaskId = params.get(TASK_PARAM);

  // 開くときは履歴に積む（ブラウザの「戻る」で閉じられる）
  const openTask = useCallback(
    (id: ID) => {
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set(TASK_PARAM, id);
        return next;
      });
    },
    [setParams],
  );

  // 閉じるときは履歴を置き換える（「戻る」でまた開いてしまわないように）
  const closeTask = useCallback(() => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete(TASK_PARAM);
        return next;
      },
      { replace: true },
    );
  }, [setParams]);

  return { openTaskId, openTask, closeTask };
}
