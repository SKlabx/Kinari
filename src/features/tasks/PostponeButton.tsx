import type { Task } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useNow } from '../../state/clock';
import { useRepositories } from '../../state/repositoriesContext';
import { postponeTask } from './taskActions';

/** 「+1」：期日を 1 日延ばす（期日がない・過ぎているときは明日にする） */
export function PostponeButton({ task, className }: { task: Task; className?: string }) {
  const repositories = useRepositories();
  const now = useNow();
  const title = task.title === '' ? '無題' : task.title;
  return (
    <button
      type="button"
      aria-label={`「${title}」の期日を 1 日延ばす`}
      title="期日を 1 日延ばす（期限切れ・期日なしなら明日）"
      onClick={() => {
        postponeTask(repositories, task, now);
      }}
      className={cx(
        'inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded border border-line px-1 text-xs font-medium text-ink-muted tabular-nums hover:bg-paper-sunken hover:text-ink',
        className,
      )}
    >
      +1
    </button>
  );
}
