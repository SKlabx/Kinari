import { addDays, format, isSameDay, isSameYear } from 'date-fns';
import { ja } from 'date-fns/locale/ja';
import type { DateOnly, TimeOfDay } from '../domain/types';

/** 週の始まり（0 = 日曜日）。カレンダーや「今週」はこの値を使う */
export const WEEK_STARTS_ON = 0;

/** 'YYYY-MM-DD' を、その土地の 0 時 0 分の Date にする */
export function parseDateOnly(value: DateOnly): Date {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  return new Date(year, month - 1, day);
}

/** 日付と時刻（'HH:mm'、なければ 0 時）を、その土地の時刻の Date にする */
export function combineDateTime(date: DateOnly, time: TimeOfDay | null): Date {
  const result = parseDateOnly(date);
  if (time !== null) {
    result.setHours(Number(time.slice(0, 2)), Number(time.slice(3, 5)));
  }
  return result;
}

/** Date をその土地の日付の 'YYYY-MM-DD' にする */
export function toDateOnly(date: Date): DateOnly {
  return format(date, 'yyyy-MM-dd');
}

/** 「今日」「明日」「昨日」「12月24日(木)」「2027年1月5日(火)」のように表示する */
export function formatDateLabel(value: DateOnly, now: Date): string {
  const date = parseDateOnly(value);
  if (isSameDay(date, now)) return '今日';
  if (isSameDay(date, addDays(now, 1))) return '明日';
  if (isSameDay(date, addDays(now, -1))) return '昨日';
  const pattern = isSameYear(date, now) ? 'M月d日(E)' : 'yyyy年M月d日(E)';
  return format(date, pattern, { locale: ja });
}

/** 期日の表示。時刻があれば後ろに付ける（例：「明日 18:30」） */
export function formatDue(date: DateOnly, time: TimeOfDay | null, now: Date): string {
  const label = formatDateLabel(date, now);
  return time === null ? label : `${label} ${time}`;
}
