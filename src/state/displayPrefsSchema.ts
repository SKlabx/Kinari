import {
  DEFAULT_VISIBLE_COLUMNS,
  normalizeVisibleColumns,
  type TableColumn,
} from '../domain/columns';

/** 「すべてのタスク」画面の表示形式 */
export type TaskLayout = 'table' | 'board' | 'list';

export const TASK_LAYOUTS: readonly TaskLayout[] = ['table', 'board', 'list'];

export interface DisplayPrefs {
  /** null は画面の幅に合わせて自動で決める */
  layout: TaskLayout | null;
  visibleColumns: TableColumn[];
}

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  layout: null,
  visibleColumns: DEFAULT_VISIBLE_COLUMNS,
};

/** 保存されていた値を検証する（壊れていたり古い形式なら既定値に戻す） */
export function parseDisplayPrefs(value: unknown): DisplayPrefs {
  if (typeof value !== 'object' || value === null) return DEFAULT_DISPLAY_PREFS;
  const layout = 'layout' in value ? value.layout : null;
  const columns = 'visibleColumns' in value ? value.visibleColumns : null;
  return {
    layout: TASK_LAYOUTS.find((l) => l === layout) ?? null,
    visibleColumns: Array.isArray(columns)
      ? normalizeVisibleColumns(columns)
      : DEFAULT_DISPLAY_PREFS.visibleColumns,
  };
}
