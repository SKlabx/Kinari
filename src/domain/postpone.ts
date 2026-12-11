import { addDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import type { DateOnly } from './types';

/**
 * 「+1」ボタンで設定する期日。ふだんは今の期日の翌日にする。
 * 期日がないとき・すでに過ぎているときは、明日にする（延ばしても期限切れのままにならないように）
 */
export function postponedDueDate(dueDate: DateOnly | null, now: Date): DateOnly {
  const today = toDateOnly(now);
  const base = dueDate === null || dueDate < today ? today : dueDate;
  return toDateOnly(addDays(parseDateOnly(base), 1));
}
