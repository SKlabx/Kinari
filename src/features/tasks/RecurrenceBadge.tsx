import { RepeatIcon as Repeat } from '@phosphor-icons/react';
import { describeRecurrence } from '../../domain/recurrence';
import type { Recurrence } from '../../domain/types';

/** 繰り返しタスクの印（🔁）。読み上げでは「繰り返し：毎週 月」 */
export function RecurrenceBadge({ recurrence }: { recurrence: Recurrence | null }) {
  if (recurrence === null) return null;
  const label = describeRecurrence(recurrence);
  return (
    <span title={`繰り返し：${label}`} className="inline-flex shrink-0 items-center text-ink-muted">
      <Repeat aria-hidden="true" className="size-4.5" />
      <span className="sr-only">繰り返し：{label}</span>
    </span>
  );
}
