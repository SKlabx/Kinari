import {
  DEFAULT_VISIBLE_COLUMNS,
  normalizeVisibleColumns,
  type TableColumn,
} from '../domain/columns';
import { EMPTY_QUERY, parseTaskQuery, type TaskQuery } from '../domain/query';

/** タスクの表示形式 */
export type TaskLayout = 'table' | 'board' | 'calendar' | 'timeline';

export const TASK_LAYOUTS: readonly TaskLayout[] = ['table', 'board', 'calendar', 'timeline'];

export interface DisplayPrefs {
  /** null は既定（リスト） */
  layout: TaskLayout | null;
  visibleColumns: TableColumn[];
  /** 「すべてのタスク」画面のフィルター・並び替え・グループ */
  query: TaskQuery;
}

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  layout: null,
  visibleColumns: DEFAULT_VISIBLE_COLUMNS,
  query: EMPTY_QUERY,
};

/** 保存されていた値を検証する（壊れていたり古い形式なら既定値に戻す） */
export function parseDisplayPrefs(value: unknown): DisplayPrefs {
  if (typeof value !== 'object' || value === null) return DEFAULT_DISPLAY_PREFS;
  const layout = 'layout' in value ? value.layout : null;
  const columns = 'visibleColumns' in value ? value.visibleColumns : null;
  return {
    // 以前の「リスト」表示は、今の「リスト」（表）にまとめた
    layout: layout === 'list' ? 'table' : (TASK_LAYOUTS.find((l) => l === layout) ?? null),
    visibleColumns: Array.isArray(columns)
      ? normalizeVisibleColumns(columns)
      : DEFAULT_DISPLAY_PREFS.visibleColumns,
    query: 'query' in value ? parseTaskQuery(value.query) : EMPTY_QUERY,
  };
}
