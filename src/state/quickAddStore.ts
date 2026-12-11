import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface QuickAddState {
  open: boolean;
  /** 開いているプロジェクトのページ（そこで追加したタスクはこのプロジェクトに入る） */
  projectId: string | null;
  /** カレンダーの日付から開いたときの期日 */
  dueDate: string | null;
  setOpen: (open: boolean) => void;
}

/** クイック追加ダイアログの開閉（Q キー・＋ボタンのどちらからでも開けるように共有する） */
export const quickAddStore = createStore<QuickAddState>()((set) => ({
  open: false,
  projectId: null,
  dueDate: null,
  setOpen: (open) => {
    set(open ? { open } : { open, dueDate: null });
  },
}));

export function useQuickAddOpen(): boolean {
  return useStore(quickAddStore, (state) => state.open);
}

export function useQuickAddProjectId(): string | null {
  return useStore(quickAddStore, (state) => state.projectId);
}

/** プロジェクトのページを開いている間だけ設定する（離れたら null に戻す） */
export function setQuickAddProjectId(projectId: string | null): void {
  quickAddStore.setState({ projectId });
}

/** このページを開いている間、追加するタスクをこのプロジェクトに入れる */
export function useQuickAddProject(projectId: string | null): void {
  useEffect(() => {
    setQuickAddProjectId(projectId);
    return () => {
      setQuickAddProjectId(null);
    };
  }, [projectId]);
}

export function useQuickAddDueDate(): string | null {
  return useStore(quickAddStore, (state) => state.dueDate);
}

/** 追加ダイアログを開く。dueDate を渡すと、その日を期日にした状態で開く */
export function openQuickAdd(options: { dueDate?: string } = {}): void {
  quickAddStore.setState({ dueDate: options.dueDate ?? null });
  quickAddStore.getState().setOpen(true);
}

export function setQuickAddOpen(open: boolean): void {
  quickAddStore.getState().setOpen(open);
}
