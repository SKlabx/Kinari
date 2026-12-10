import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface QuickAddState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

/** クイック追加ダイアログの開閉（Q キー・＋ボタンのどちらからでも開けるように共有する） */
export const quickAddStore = createStore<QuickAddState>()((set) => ({
  open: false,
  setOpen: (open) => {
    set({ open });
  },
}));

export function useQuickAddOpen(): boolean {
  return useStore(quickAddStore, (state) => state.open);
}

export function openQuickAdd(): void {
  quickAddStore.getState().setOpen(true);
}

export function setQuickAddOpen(open: boolean): void {
  quickAddStore.getState().setOpen(open);
}
