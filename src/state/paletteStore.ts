import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/**
 * コマンドパレットの開閉（ショートカット・検索窓のどちらからでも開けるように共有する）。
 * query は開いたときに最初から入れておく文字（上部の検索窓に打った文字）
 */
const paletteStore = createStore<{ open: boolean; query: string }>()(() => ({
  open: false,
  query: '',
}));

export function usePaletteOpen(): boolean {
  return useStore(paletteStore, (state) => state.open);
}

/** 開いたときに入れておく文字 */
export function initialPaletteQuery(): string {
  return paletteStore.getState().query;
}

export function setPaletteOpen(open: boolean): void {
  paletteStore.setState({ open, query: '' });
}

/** 文字を入れた状態でパレットを開く */
export function openPaletteWith(query: string): void {
  paletteStore.setState({ open: true, query });
}

export function togglePalette(): void {
  paletteStore.setState((state) => ({ open: !state.open, query: '' }));
}
