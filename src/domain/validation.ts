import { DomainError } from './errors';
import type { DateOnly, TimeOfDay } from './types';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const MAX_NAME_LENGTH = 100;
export const MAX_TITLE_LENGTH = 500;

/** 'YYYY-MM-DD' 形式で、実在する日付か（2 月 30 日などは不可） */
export function isDateOnly(value: unknown): value is DateOnly {
  if (typeof value !== 'string') return false;
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** 'HH:mm' 形式（00:00〜23:59）か */
export function isTimeOfDay(value: unknown): value is TimeOfDay {
  return typeof value === 'string' && TIME_OF_DAY_PATTERN.test(value);
}

/** ステータス・タグ・プロジェクト・ビューの名前を検証し、前後の空白を除いて返す */
export function requireName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new DomainError('validation', '名前を入力してください');
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    throw new DomainError(
      'validation',
      `名前は${String(MAX_NAME_LENGTH)}文字以内で入力してください`,
    );
  }
  return trimmed;
}

/** 名前の重複判定用。前後の空白と大文字・小文字の違いを無視する */
export function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase('ja');
}
