import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

interface CollapsedState {
  ids: string[];
  toggle: (id: string) => void;
}

/** 折りたたんだ親タスク（この端末での見た目の設定なので localStorage に保存する） */
const collapsedStore = createStore<CollapsedState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => {
        set((state) => ({
          ids: state.ids.includes(id) ? state.ids.filter((x) => x !== id) : [...state.ids, id],
        }));
      },
    }),
    {
      name: 'kinari:collapsed',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ ids: state.ids }),
      merge: (persisted, current) => {
        const ids =
          typeof persisted === 'object' && persisted !== null && 'ids' in persisted
            ? persisted.ids
            : [];
        return {
          ...current,
          ids: Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [],
        };
      },
    },
  ),
);

export function useCollapsedIds(): readonly string[] {
  return useStore(collapsedStore, (state) => state.ids);
}

export function toggleCollapsed(id: string): void {
  collapsedStore.getState().toggle(id);
}
