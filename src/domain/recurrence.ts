import { format } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { DomainError } from './errors';
import {
  RECURRENCE_FREQUENCIES,
  type DateOnly,
  type Recurrence,
  type WeekOfMonth,
  type Weekday,
} from './types';

export const MAX_RECURRENCE_INTERVAL = 99;
export const WEEKDAY_LABELS = ['日', '月', '火', '水', '木', '金', '土'] as const;
const WEEK_LABELS: Record<WeekOfMonth, string> = {
  1: '第1',
  2: '第2',
  3: '第3',
  4: '第4',
  [-1]: '最終',
};

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** その月の指定日。ない日（31 日など）は月末に合わせる */
function clampedDate(year: number, monthIndex: number, day: number): Date {
  const first = new Date(year, monthIndex, 1);
  return new Date(
    first.getFullYear(),
    first.getMonth(),
    Math.min(day, daysInMonth(first.getFullYear(), first.getMonth())),
  );
}

/** その月の「第 n ◯曜日」（-1 は最終） */
function nthWeekdayOfMonth(
  year: number,
  monthIndex: number,
  week: WeekOfMonth,
  weekday: Weekday,
): Date {
  const first = new Date(year, monthIndex, 1);
  const y = first.getFullYear();
  const m = first.getMonth();
  if (week === -1) {
    const last = new Date(y, m, daysInMonth(y, m));
    return new Date(y, m, last.getDate() - ((last.getDay() - weekday + 7) % 7));
  }
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(y, m, 1 + offset + (week - 1) * 7);
}

/** 日付がその月の第何◯曜日か（5 回目なら最終とみなす） */
export function weekOfMonthOf(date: DateOnly): WeekOfMonth {
  const n = Math.ceil(parseDateOnly(date).getDate() / 7);
  return n >= 5 ? -1 : (n as WeekOfMonth);
}

/** その日が月の最後の◯曜日か */
export function isLastWeekdayOfMonth(date: DateOnly): boolean {
  const d = parseDateOnly(date);
  return d.getDate() + 7 > daysInMonth(d.getFullYear(), d.getMonth());
}

/** ルールが正しいか。間違っていれば DomainError */
export function validateRecurrence(rule: Recurrence): Recurrence {
  const fail = (message: string): never => {
    throw new DomainError('validation', message);
  };
  if (!RECURRENCE_FREQUENCIES.includes(rule.frequency)) fail('繰り返しの種類が正しくありません');
  if (
    !Number.isInteger(rule.interval) ||
    rule.interval < 1 ||
    rule.interval > MAX_RECURRENCE_INTERVAL
  ) {
    fail(`間隔は 1〜${String(MAX_RECURRENCE_INTERVAL)} で指定してください`);
  }
  const isWeekday = (n: number) => Number.isInteger(n) && n >= 0 && n <= 6;
  const isDay = (n: number) => Number.isInteger(n) && n >= 1 && n <= 31;
  switch (rule.frequency) {
    case 'daily':
      return { frequency: 'daily', interval: rule.interval };
    case 'weekly': {
      const weekdays = [...new Set(rule.weekdays)].sort((a, b) => a - b);
      if (weekdays.length === 0 || !weekdays.every(isWeekday))
        fail('曜日を 1 つ以上選んでください');
      return { frequency: 'weekly', interval: rule.interval, weekdays };
    }
    case 'monthly':
      if (rule.by === 'day') {
        if (!isDay(rule.day)) fail('日付が正しくありません');
        return { frequency: 'monthly', interval: rule.interval, by: 'day', day: rule.day };
      }
      if (![1, 2, 3, 4, -1].includes(rule.week) || !isWeekday(rule.weekday)) {
        fail('「第◯◯曜日」の指定が正しくありません');
      }
      return {
        frequency: 'monthly',
        interval: rule.interval,
        by: 'weekday',
        week: rule.week,
        weekday: rule.weekday,
      };
    case 'yearly':
      if (!Number.isInteger(rule.month) || rule.month < 1 || rule.month > 12 || !isDay(rule.day)) {
        fail('日付が正しくありません');
      }
      return { frequency: 'yearly', interval: rule.interval, month: rule.month, day: rule.day };
  }
}

/** from の次の回（from より後で、ルールに合う最初の日）。間隔は from を基準に数える */
export function nextOccurrence(rule: Recurrence, from: DateOnly): DateOnly {
  const date = parseDateOnly(from);
  const y = date.getFullYear();
  const m = date.getMonth();
  switch (rule.frequency) {
    case 'daily':
      return toDateOnly(new Date(y, m, date.getDate() + rule.interval));
    case 'weekly': {
      // 同じ週（日曜始まり）の残りの曜日 → なければ interval 週後の週の最初の曜日
      const later = rule.weekdays.find((weekday) => weekday > date.getDay());
      if (later !== undefined) {
        return toDateOnly(new Date(y, m, date.getDate() + later - date.getDay()));
      }
      const weekStart = date.getDate() - date.getDay();
      const first = rule.weekdays[0] ?? date.getDay();
      return toDateOnly(new Date(y, m, weekStart + 7 * rule.interval + first));
    }
    case 'monthly':
      return toDateOnly(
        rule.by === 'day'
          ? clampedDate(y, m + rule.interval, rule.day)
          : nthWeekdayOfMonth(y, m + rule.interval, rule.week, rule.weekday),
      );
    case 'yearly':
      return toDateOnly(clampedDate(y + rule.interval, rule.month - 1, rule.day));
  }
}

/**
 * 完了したときの次回の期日。元の期日から数え、今日より前になる回は飛ばす
 * （遅れて完了しても、予定の曜日や日付はずれない）
 */
export function nextDueDate(rule: Recurrence, dueDate: DateOnly, today: DateOnly): DateOnly {
  let next = nextOccurrence(rule, dueDate);
  // 念のため上限を設ける（毎日でも 30 年分）
  for (let i = 0; next < today && i < 11000; i += 1) {
    next = nextOccurrence(rule, next);
  }
  return next;
}

/** 開始日は、期日との間隔を保って動かす */
export function shiftStartDate(
  startDate: DateOnly | null,
  dueDate: DateOnly,
  nextDue: DateOnly,
): DateOnly | null {
  if (startDate === null) return null;
  const diff = Math.round(
    (parseDateOnly(nextDue).getTime() - parseDateOnly(dueDate).getTime()) / 86_400_000,
  );
  const start = parseDateOnly(startDate);
  return toDateOnly(new Date(start.getFullYear(), start.getMonth(), start.getDate() + diff));
}

const WEEKDAYS_ONLY = [1, 2, 3, 4, 5];

/** 「毎週 月・木」「平日」「2 か月ごと 第2火曜日」のような説明 */
export function describeRecurrence(rule: Recurrence): string {
  const every = (unit: string, single: string) =>
    rule.interval === 1 ? single : `${String(rule.interval)} ${unit}ごと`;
  switch (rule.frequency) {
    case 'daily':
      return every('日', '毎日');
    case 'weekly': {
      if (rule.interval === 1 && rule.weekdays.join() === WEEKDAYS_ONLY.join())
        return '平日（月〜金）';
      const days = rule.weekdays.map((d) => WEEKDAY_LABELS[d]).join('・');
      return `${every('週', '毎週')} ${days}`;
    }
    case 'monthly':
      return rule.by === 'day'
        ? `${every('か月', '毎月')} ${String(rule.day)}日${rule.day >= 29 ? '（ない月は月末）' : ''}`
        : `${every('か月', '毎月')} ${WEEK_LABELS[rule.week]}${WEEKDAY_LABELS[rule.weekday]}曜日`;
    case 'yearly':
      return `${every('年', '毎年')} ${String(rule.month)}月${String(rule.day)}日`;
  }
}

/** 期日をもとに、選んだ種類の既定のルールを作る（画面で種類を選んだときに使う） */
export type RecurrencePreset =
  'daily' | 'weekdays' | 'weekly' | 'monthlyDay' | 'monthlyWeekday' | 'yearly';

export function presetRecurrence(preset: RecurrencePreset, dueDate: DateOnly): Recurrence {
  const date = parseDateOnly(dueDate);
  const weekday = date.getDay() as Weekday;
  switch (preset) {
    case 'daily':
      return { frequency: 'daily', interval: 1 };
    case 'weekdays':
      return { frequency: 'weekly', interval: 1, weekdays: [1, 2, 3, 4, 5] };
    case 'weekly':
      return { frequency: 'weekly', interval: 1, weekdays: [weekday] };
    case 'monthlyDay':
      return { frequency: 'monthly', interval: 1, by: 'day', day: date.getDate() };
    case 'monthlyWeekday':
      return {
        frequency: 'monthly',
        interval: 1,
        by: 'weekday',
        week: isLastWeekdayOfMonth(dueDate) ? -1 : weekOfMonthOf(dueDate),
        weekday,
      };
    case 'yearly':
      return { frequency: 'yearly', interval: 1, month: date.getMonth() + 1, day: date.getDate() };
  }
}

/** 今のルールがどのプリセットにあたるか */
export function presetOf(rule: Recurrence): RecurrencePreset {
  switch (rule.frequency) {
    case 'daily':
      return 'daily';
    case 'weekly':
      return rule.interval === 1 && rule.weekdays.join() === WEEKDAYS_ONLY.join()
        ? 'weekdays'
        : 'weekly';
    case 'monthly':
      return rule.by === 'day' ? 'monthlyDay' : 'monthlyWeekday';
    case 'yearly':
      return 'yearly';
  }
}

/** 「12月14日(月)」 */
export function shortDateLabel(date: DateOnly): string {
  const d = parseDateOnly(date);
  return `${format(d, 'M月d日')}(${WEEKDAY_LABELS[d.getDay()] ?? ''})`;
}
