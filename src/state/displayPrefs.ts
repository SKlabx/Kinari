import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { normalizeVisibleColumns, type TableColumn } from '../domain/columns';
import type { TaskQuery } from '../domain/query';
import {
  DEFAULT_DISPLAY_PREFS,
  parseDisplayPrefs,
  type DisplayPrefs,
  type TaskLayout,
} from './displayPrefsSchema';

interface DisplayPrefsState extends DisplayPrefs {
  setLayout: (layout: TaskLayout) => void;
  setVisibleColumns: (columns: TableColumn[]) => void;
  setQuery: (query: TaskQuery) => void;
}

/**
 * 表示の好み（データではなく、この端末での見た目の設定）。localStorage に保存する。
 * 保存したビューの列は、ビュー自体（IndexedDB）に保存する。
 */
export const displayPrefsStore = createStore<DisplayPrefsState>()(
  persist(
    (set) => ({
      ...DEFAULT_DISPLAY_PREFS,
      setLayout: (layout) => {
        set({ layout });
      },
      setVisibleColumns: (columns) => {
        set({ visibleColumns: normalizeVisibleColumns(columns) });
      },
      setQuery: (query) => {
        set({ query });
      },
    }),
    {
      name: 'kinari:display',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): DisplayPrefs => ({
        layout: state.layout,
        visibleColumns: state.visibleColumns,
        query: state.query,
      }),
      merge: (persisted, current) => ({ ...current, ...parseDisplayPrefs(persisted) }),
    },
  ),
);

export function useDisplayPrefs(): DisplayPrefsState {
  return useStore(displayPrefsStore);
}
