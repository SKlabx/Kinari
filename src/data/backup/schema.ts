import { z } from 'zod';
import {
  COLOR_TOKENS,
  FILTER_OPERATORS,
  GROUP_FIELDS,
  PRIORITIES,
  STATUS_CATEGORIES,
  TASK_FIELDS,
  VIEW_TYPES,
} from '../../domain/types';

/**
 * バックアップ JSON の各データの形。domain/types.ts の型と同じ形にする。
 * 知らない項目は読み込み時に捨てる（z.object の既定の動き）。
 */

const id = z.string().min(1);
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeOfDay = z.string().regex(/^\d{2}:\d{2}$/);
const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
  message: '日時の形式が正しくありません',
});
const color = z.enum(COLOR_TOKENS);

export const taskSchema = z.object({
  id,
  title: z.string(),
  statusId: id,
  priority: z.enum(PRIORITIES).nullable(),
  dueDate: dateOnly.nullable(),
  dueTime: timeOfDay.nullable(),
  startDate: dateOnly.nullable(),
  startTime: timeOfDay.nullable(),
  tagIds: z.array(id),
  projectId: id.nullable(),
  parentId: id.nullable(),
  body: z.string(),
  order: z.number(),
  createdAt: timestamp,
  updatedAt: timestamp,
  completedAt: timestamp.nullable(),
  deletedAt: timestamp.nullable(),
});

export const statusSchema = z.object({
  id,
  name: z.string().min(1),
  color,
  category: z.enum(STATUS_CATEGORIES),
  order: z.number(),
});

export const tagSchema = z.object({
  id,
  name: z.string().min(1),
  color,
});

export const projectSchema = z.object({
  id,
  name: z.string().min(1),
  color,
  icon: z.string(),
  archived: z.boolean(),
  order: z.number(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const taskField = z.enum(TASK_FIELDS);

export const viewSchema = z.object({
  id,
  name: z.string().min(1),
  type: z.enum(VIEW_TYPES),
  filters: z.array(
    z.object({
      id,
      field: taskField,
      operator: z.enum(FILTER_OPERATORS),
      value: z.union([z.string(), z.array(z.string()), z.null()]),
    }),
  ),
  sorts: z.array(z.object({ field: taskField, direction: z.enum(['asc', 'desc']) })),
  groupBy: z.enum(GROUP_FIELDS).nullable(),
  visibleColumns: z.array(taskField),
  projectId: id.nullable(),
  order: z.number(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const backupDataSchema = z.object({
  tasks: z.array(taskSchema),
  statuses: z.array(statusSchema),
  tags: z.array(tagSchema),
  projects: z.array(projectSchema),
  views: z.array(viewSchema),
});

/** ファイル全体。schemaVersion は中身を読む前に確かめる */
export const backupEnvelopeSchema = z.object({
  format: z.literal('kinari-backup'),
  schemaVersion: z.number().int().positive(),
  exportedAt: timestamp,
  data: z.unknown(),
});
