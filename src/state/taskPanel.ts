import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import type { ID } from '../domain/types';

/** 開いているタスクを URL（?task=ID）に残す。リロードしても同じタスクが開いたままになる */
export const TASK_PARAM = 'task';

/** パネルを開いた要素。閉じたときにフォーカスを戻すために控えておく */
let opener: { taskId: ID; element: HTMLElement | null } | null = null;

/**
 * パネルを開いた要素にフォーカスを戻す。戻せたら true。
 * 一覧が描き直されて元の要素がなくなっていたら、同じタスクの「開く」ボタン（data-task-opener）を探す
 */
export function restorePanelFocus(): boolean {
  const saved = opener;
  opener = null;
  if (!saved) return false;
  const target = saved.element?.isConnected
    ? saved.element
    : document.querySelector<HTMLElement>(`[data-task-opener="${CSS.escape(saved.taskId)}"]`);
  if (!target) return false;
  target.focus();
  return true;
}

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
      const active = document.activeElement;
      opener = { taskId: id, element: active instanceof HTMLElement ? active : null };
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
