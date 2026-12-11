import { ArrowElbowLeftUpIcon as CornerLeftUp, PlusIcon as Plus } from '@phosphor-icons/react';
import { useId, useState, type SubmitEvent } from 'react';
import { statusIdForCompletion } from '../../../domain/completion';
import { sortByOrder } from '../../../domain/order';
import { isTaskDone } from '../../../domain/task';
import type { StatusDef, Task } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { ProgressBadge } from '../../views/tree/TreeControls';
import { reportActionError, saveTaskPatch } from '../taskActions';

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** 詳細パネルの「サブタスク」：親へのリンク、子の一覧と進み具合、追加欄 */
export function SubtaskSection({
  task,
  allTasks,
  statuses,
}: {
  task: Task;
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
}) {
  const repositories = useRepositories();
  const { openTask } = useTaskPanel();
  const headingId = useId();
  const [title, setTitle] = useState('');
  const [adding, setAdding] = useState(false);

  const parent = task.parentId === null ? undefined : allTasks.find((t) => t.id === task.parentId);
  const children = sortByOrder(allTasks.filter((t) => t.parentId === task.id));
  const done = children.filter((child) => isTaskDone(child, statuses)).length;

  function toggle(child: Task) {
    try {
      const statusId = statusIdForCompletion(statuses, !isTaskDone(child, statuses));
      saveTaskPatch(repositories, child.id, { statusId });
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed === '' || adding) return;
    setAdding(true);
    repositories.tasks
      .create({ title: trimmed, parentId: task.id, projectId: task.projectId })
      .then(() => {
        setTitle('');
      })
      .catch((error: unknown) => {
        reportActionError(error, 'サブタスクを追加できませんでした。もう一度お試しください');
      })
      .finally(() => {
        setAdding(false);
      });
  }

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      {parent && (
        <button
          type="button"
          onClick={() => {
            openTask(parent.id);
          }}
          className="inline-flex max-w-full items-center gap-1.5 rounded text-sm text-ink-muted hover:text-ink hover:underline hover:underline-offset-4"
        >
          <CornerLeftUp aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{`親タスク：${displayTitle(parent)}`}</span>
        </button>
      )}
      <div className="flex items-center gap-2">
        <h2 id={headingId} className="text-sm font-medium text-ink">
          サブタスク
        </h2>
        <ProgressBadge progress={children.length > 0 ? { done, total: children.length } : null} />
      </div>
      {children.length > 0 && (
        <ul aria-labelledby={headingId} className="divide-y divide-line/60 border-y border-line/60">
          {children.map((child) => {
            const childDone = isTaskDone(child, statuses);
            const name = displayTitle(child);
            return (
              <li key={child.id} className="flex items-center gap-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={childDone}
                  onChange={() => {
                    toggle(child);
                  }}
                  aria-label={childDone ? `「${name}」を未完了に戻す` : `「${name}」を完了にする`}
                  className="size-4 shrink-0 cursor-pointer accent-ai"
                />
                <button
                  type="button"
                  data-task-opener={child.id}
                  onClick={() => {
                    openTask(child.id);
                  }}
                  className={cx(
                    'min-w-0 flex-1 truncate rounded text-left text-sm hover:underline hover:underline-offset-4',
                    childDone ? 'text-ink-muted line-through' : 'text-ink',
                  )}
                >
                  {name}
                </button>
                <ProgressBadge
                  progress={(() => {
                    const grandchildren = allTasks.filter((t) => t.parentId === child.id);
                    if (grandchildren.length === 0) return null;
                    return {
                      done: grandchildren.filter((t) => isTaskDone(t, statuses)).length,
                      total: grandchildren.length,
                    };
                  })()}
                />
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <Plus aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        <input
          value={title}
          aria-label="サブタスクを追加"
          placeholder="サブタスクを追加（Enter）"
          autoComplete="off"
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          className="min-h-8 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm text-ink placeholder:text-ink-muted hover:border-line focus:border-line focus:bg-paper-raised"
        />
      </form>
    </section>
  );
}
