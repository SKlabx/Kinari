import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface QuickAddState {
  open: boolean;
  /** 開いているプロジェクトのページ（そこで追加したタスクはこのプロジェクトに入る） */
  projectId: string | null;
  setOpen: (open: boolean) => void;
}

/** クイック追加ダイアログの開閉（Q キー・＋ボタンのどちらからでも開けるように共有する） */
export const quickAddStore = createStore<QuickAddState>()((set) => ({
  open: false,
  projectId: null,
  setOpen: (open) => {
    set({ open });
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

export function openQuickAdd(): void {
  quickAddStore.getState().setOpen(true);
}

export function setQuickAddOpen(open: boolean): void {
  quickAddStore.getState().setOpen(open);
}
