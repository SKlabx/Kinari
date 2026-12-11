import { z } from 'zod';
import {
  COLOR_TOKENS,
  PRIORITIES,
  STATUS_CATEGORIES,
} from '../../domain/types';

/**
 * バックアップ JSON の各データの形。domain/types.ts の型と同じ形にする。
 * 知らない項目は読み込み時に捨てる（z.object の既定の動き）。
 */

const id = z.string().min(1);
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeOfDay = z.string().regex(/^\d{2}:\d{2}$/);
const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
  error: '日時の形式が正しくありません',
});
const color = z.enum(COLOR_TOKENS);
const interval = z.number().int().min(1).max(99);
const weekday = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
const monthDay = z.number().int().min(1).max(31);

const recurrenceSchema = z.union([
  z.object({ frequency: z.literal('daily'), interval }),
  z.object({ frequency: z.literal('weekly'), interval, weekdays: z.array(weekday).min(1) }),
  z.object({ frequency: z.literal('monthly'), interval, by: z.literal('day'), day: monthDay }),
  z.object({
    frequency: z.literal('monthly'),
    interval,
    by: z.literal('weekday'),
    week: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(-1)]),
    weekday,
  }),
  z.object({
    frequency: z.literal('yearly'),
    interval,
    month: z.number().int().min(1).max(12),
    day: monthDay,
  }),
]);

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
  recurrence: recurrenceSchema.nullable(),
  recurrenceSourceId: id.nullable(),
  inbox: z.boolean(),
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

export const triageStageSchema = z.object({
  id,
  question: z.string().min(1),
  order: z.number(),
});

export const backupDataSchema = z.object({
  tasks: z.array(taskSchema),
  statuses: z.array(statusSchema),
  tags: z.array(tagSchema),
  projects: z.array(projectSchema),
  triageStages: z.array(triageStageSchema),
});

/** ファイル全体。schemaVersion は中身を読む前に確かめる */
export const backupEnvelopeSchema = z.object({
  format: z.literal('kinari-backup'),
  schemaVersion: z.number().int().positive(),
  exportedAt: timestamp,
  data: z.unknown(),
});
