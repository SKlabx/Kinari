import { normalizeVisibleColumns, type TableColumn } from '../../domain/columns';
import { isSameQuery, parseTaskQuery, type TaskQuery } from '../../domain/query';
import type { View } from '../../domain/types';
import type { ViewInput } from '../../data/repositories';
import type { TaskLayout } from '../../state/displayPrefsSchema';

/** 画面に表示するための、ビューの設定 */
export interface ViewSettings {
  layout: TaskLayout;
  visibleColumns: TableColumn[];
  query: TaskQuery;
}

/** 保存したビューから表示の設定を作る（カレンダーはフェーズ2までテーブルで表示） */
export function settingsFromView(view: View): ViewSettings {
  return {
    layout: view.type === 'calendar' ? 'table' : view.type,
    visibleColumns: normalizeVisibleColumns(view.visibleColumns),
    query: parseTaskQuery({ filters: view.filters, sorts: view.sorts, groupBy: view.groupBy }),
  };
}

/** 表示の設定から、保存するビューの内容を作る */
export function viewInputFromSettings(
  name: string,
  settings: ViewSettings,
  projectId: string | null = null,
): ViewInput {
  return {
    name,
    type: settings.layout,
    visibleColumns: settings.visibleColumns,
    filters: settings.query.filters,
    sorts: settings.query.sorts,
    groupBy: settings.query.groupBy,
    projectId,
  };
}

export function isSameSettings(a: ViewSettings, b: ViewSettings): boolean {
  return (
    a.layout === b.layout &&
    a.visibleColumns.join() === b.visibleColumns.join() &&
    isSameQuery(a.query, b.query)
  );
}
