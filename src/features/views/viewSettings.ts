import type { TableColumn } from '../../domain/columns';
import type { TaskQuery } from '../../domain/query';
import type { TaskLayout } from '../../state/displayPrefsSchema';

/** 画面に表示するための、表示形式・列・絞り込みの設定 */
export interface ViewSettings {
  layout: TaskLayout;
  visibleColumns: TableColumn[];
  query: TaskQuery;
}
