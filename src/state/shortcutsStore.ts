import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/** キーボードショートカット一覧の開閉 */
const shortcutsStore = createStore<{ open: boolean }>()(() => ({ open: false }));

export function useShortcutsOpen(): boolean {
  return useStore(shortcutsStore, (state) => state.open);
}

export function setShortcutsOpen(open: boolean): void {
  shortcutsStore.setState({ open });
}
