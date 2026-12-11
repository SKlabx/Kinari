import type { ID } from '../lib/id';

export type { ID };

/** 日付のみ（'YYYY-MM-DD'） */
export type DateOnly = string;
/** 時刻（'HH:mm'）。その土地の時刻のまま保存し、UTC には変換しない */
export type TimeOfDay = string;
/** 日時（ISO 8601）。作成・更新・完了・削除の記録に使う */
export type Timestamp = string;

export const STATUS_CATEGORIES = ['todo', 'in_progress', 'done', 'on_hold'] as const;
export type StatusCategory = (typeof STATUS_CATEGORIES)[number];

export const PRIORITIES = ['high', 'medium', 'low'] as const;
export type Priority = (typeof PRIORITIES)[number];

/** 色は HEX ではなく名前で保存し、テーマ（ライト／ダーク）ごとに実際の色へ変換する */
export const COLOR_TOKENS = [
  'gray',
  'brown',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'red',
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];

export const RECURRENCE_FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];

/** 曜日（0 = 日曜日 … 6 = 土曜日） */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** 毎月の繰り返しで「第 n ◯曜日」を使うときの n（-1 = 最終） */
export type WeekOfMonth = 1 | 2 | 3 | 4 | -1;

/**
 * 繰り返しのルール。次回の期日は、元の期日を基準に計算する。
 * interval は「n 日ごと」「n 週ごと」の n（1 以上）
 */
export type Recurrence =
  | { frequency: 'daily'; interval: number }
  | { frequency: 'weekly'; interval: number; weekdays: Weekday[] }
  | { frequency: 'monthly'; interval: number; by: 'day'; day: number }
  | {
      frequency: 'monthly';
      interval: number;
      by: 'weekday';
      week: WeekOfMonth;
      weekday: Weekday;
    }
  | { frequency: 'yearly'; interval: number; month: number; day: number };

export interface Task {
  id: ID;
  title: string;
  statusId: ID;
  /** null = 未設定 */
  priority: Priority | null;
  dueDate: DateOnly | null;
  /** dueDate があるときだけ設定できる */
  dueTime: TimeOfDay | null;
  startDate: DateOnly | null;
  /** startDate があるときだけ設定できる */
  startTime: TimeOfDay | null;
  tagIds: ID[];
  projectId: ID | null;
  /** サブタスクの親（最大 20 階層） */
  parentId: ID | null;
  /** Markdown のメモ */
  body: string;
  /** 並び順（小さいほど前） */
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  /** カテゴリが「完了」のステータスになった時刻 */
  completedAt: Timestamp | null;
  /** ゴミ箱に入れた時刻（null = ゴミ箱に入っていない） */
  deletedAt: Timestamp | null;
  /** 繰り返しのルール（期日があるときだけ設定できる）。完了すると次回分へ引き継ぐ */
  recurrence: Recurrence | null;
  /** 繰り返しで作られたときの、元（前回）のタスク */
  recurrenceSourceId: ID | null;
}

export interface StatusDef {
  id: ID;
  name: string;
  color: ColorToken;
  /** 完了・期限切れなどの判定はカテゴリで行う（名前を変えてもロジックが壊れない） */
  category: StatusCategory;
  order: number;
}

export interface Tag {
  id: ID;
  name: string;
  color: ColorToken;
}

export interface Project {
  id: ID;
  name: string;
  color: ColorToken;
  /** 絵文字 1 文字 */
  icon: string;
  archived: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const VIEW_TYPES = ['table', 'board', 'calendar', 'list'] as const;
export type ViewType = (typeof VIEW_TYPES)[number];

/** ビューで表示・絞り込み・並び替えに使えるタスクの項目 */
export const TASK_FIELDS = [
  'title',
  'status',
  'priority',
  'dueDate',
  'startDate',
  'tags',
  'project',
  'createdAt',
  'updatedAt',
  'completedAt',
] as const;
export type TaskField = (typeof TASK_FIELDS)[number];

export const GROUP_FIELDS = ['status', 'priority', 'project', 'tag', 'dueDate'] as const;
export type GroupField = (typeof GROUP_FIELDS)[number];

export type SortDirection = 'asc' | 'desc';

export interface SortRule {
  field: TaskField;
  direction: SortDirection;
}

export const FILTER_OPERATORS = [
  'is',
  'isNot',
  'contains',
  'notContains',
  'isEmpty',
  'isNotEmpty',
  'before',
  'after',
  'onOrBefore',
  'onOrAfter',
] as const;
export type FilterOperator = (typeof FILTER_OPERATORS)[number];

/** 単一値（文字列）・複数値（ID の配列）・値なし（isEmpty など） */
export type FilterValue = string | string[] | null;

export interface FilterCondition {
  id: ID;
  field: TaskField;
  operator: FilterOperator;
  value: FilterValue;
}

export interface View {
  id: ID;
  name: string;
  type: ViewType;
  /** フェーズ1ではすべて AND で結合する */
  filters: FilterCondition[];
  sorts: SortRule[];
  groupBy: GroupField | null;
  /** テーブルビューで表示する列 */
  visibleColumns: TaskField[];
  /** 特定のプロジェクトに絞ったビュー */
  projectId: ID | null;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
