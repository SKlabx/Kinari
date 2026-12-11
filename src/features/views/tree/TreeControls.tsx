import { CaretRightIcon as ChevronRight } from '@phosphor-icons/react';
import type { SubtaskProgress, TaskTreeRow } from '../../../domain/taskTree';
import { cx } from '../../../lib/cx';
import { toggleCollapsed } from '../../../state/collapsedTasks';

/** 子のあるタスクの ▶／▼。子がなければ同じ幅の空白 */
export function TreeToggle({ row, title }: { row: TaskTreeRow; title: string }) {
  if (!row.hasChildren) return <span aria-hidden="true" className="inline-block w-6 shrink-0" />;
  return (
    <button
      type="button"
      aria-expanded={!row.collapsed}
      aria-label={`「${title}」のサブタスク`}
      onClick={() => {
        toggleCollapsed(row.task.id);
      }}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-paper-sunken hover:text-ink"
    >
      <ChevronRight
        aria-hidden="true"
        className={cx('size-4 transition-transform', !row.collapsed && 'rotate-90')}
      />
    </button>
  );
}

/** 「2/5」のようなサブタスクの進み具合 */
export function ProgressBadge({ progress }: { progress: SubtaskProgress | null }) {
  if (progress === null) return null;
  const complete = progress.done === progress.total;
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-xs tabular-nums',
        complete ? 'bg-emerald-100 text-emerald-800' : 'bg-paper-sunken text-ink-muted',
      )}
    >
      <span className="sr-only">サブタスク </span>
      {`${String(progress.done)}/${String(progress.total)}`}
      <span className="sr-only"> 完了</span>
    </span>
  );
}
