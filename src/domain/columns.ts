import { TASK_FIELDS, type TaskField } from './types';

/**
 * テーブルビューで使える列（並びは表示順）。
 * プロジェクトの列は、プロジェクト機能を作るフェーズ2で追加する。
 */
export const TABLE_COLUMNS = [
  'title',
  'status',
  'priority',
  'dueDate',
  'startDate',
  'tags',
  'createdAt',
  'updatedAt',
  'completedAt',
] as const satisfies readonly TaskField[];
export type TableColumn = (typeof TABLE_COLUMNS)[number];

/** 新しいテーブルで最初に表示する列 */
export const DEFAULT_VISIBLE_COLUMNS: TableColumn[] = [
  'title',
  'status',
  'priority',
  'dueDate',
  'tags',
];

export const COLUMN_LABELS: Record<TaskField, string> = {
  title: 'タイトル',
  status: 'ステータス',
  priority: '優先度',
  dueDate: '期日',
  startDate: '開始日',
  tags: 'タグ',
  project: 'プロジェクト',
  createdAt: '作成日時',
  updatedAt: '更新日時',
  completedAt: '完了日時',
};

/** タイトルは常に表示する（行を見分けられなくなるため） */
export const REQUIRED_COLUMN: TableColumn = 'title';

export function isTableColumn(value: unknown): value is TableColumn {
  return TABLE_COLUMNS.some((column) => column === value);
}

export function isTaskField(value: unknown): value is TaskField {
  return TASK_FIELDS.some((field) => field === value);
}

/** 保存された列の指定を整える：知らない列と重複を除き、表示順にそろえ、タイトルを必ず含める */
export function normalizeVisibleColumns(columns: readonly unknown[]): TableColumn[] {
  const chosen = new Set(columns.filter(isTableColumn));
  chosen.add(REQUIRED_COLUMN);
  return TABLE_COLUMNS.filter((column) => chosen.has(column));
}

/** 列の表示・非表示を切り替えた結果（タイトルは非表示にできない） */
export function setColumnVisible(
  columns: readonly TableColumn[],
  column: TableColumn,
  visible: boolean,
): TableColumn[] {
  const next = visible ? [...columns, column] : columns.filter((c) => c !== column);
  return normalizeVisibleColumns(next);
}
