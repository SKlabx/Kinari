import {
  CalendarDotsIcon as CalendarDays,
  PencilSimpleIcon as Pencil,
  TrashIcon as Trash2,
} from '@phosphor-icons/react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { ColorBadge } from '../../../components/ColorBadge';
import { isOverdue, statusIdForCompletion } from '../../../domain/completion';
import { isTaskDone } from '../../../domain/task';
import type { TaskTreeRow } from '../../../domain/taskTree';
import type { StatusDef } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { formatDue } from '../../../lib/date';
import { useRepositories } from '../../../state/repositoriesContext';
import { showToast } from '../../../state/toastStore';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../../tasks/labels';
import { deleteTaskWithUndo, reportActionError, saveTaskPatch } from '../../tasks/taskActions';
import { PostponeButton } from '../../tasks/PostponeButton';
import { RecurrenceBadge } from '../../tasks/RecurrenceBadge';
import { ProgressBadge, TreeToggle } from '../tree/TreeControls';
import { indentStyle } from '../tree/useTaskTree';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';

interface TaskRowProps {
  row: TaskTreeRow;
  statuses: readonly StatusDef[];
  now: Date;
  onOpen: (id: string) => void;
}

const iconButtonClass =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink [&_svg]:size-4';

export function TaskRow({ row, statuses, now, onOpen }: TaskRowProps) {
  const { task } = row;
  const repositories = useRepositories();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const done = isTaskDone(task, statuses);
  const overdue = isOverdue(task, statuses, now);
  const status = statuses.find((s) => s.id === task.statusId);
  const title = task.title === '' ? '無題' : task.title;

  function toggleDone() {
    try {
      const statusId = statusIdForCompletion(statuses, !done);
      saveTaskPatch(
        repositories,
        task.id,
        { statusId },
        '更新できませんでした。もう一度お試しください',
      );
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  // Enter のあとのフォーカス外れや Esc のあとで、二重に保存しないための印
  const finishedRef = useRef(false);

  function startEditing() {
    finishedRef.current = false;
    setDraft(task.title);
    setEditing(true);
  }

  function finishEditing(save: boolean) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setEditing(false);
    if (!save) return;
    const next = draft.trim();
    if (next === task.title) return;
    if (next === '') {
      showToast({ message: 'タイトルを空にはできません', tone: 'error' });
      return;
    }
    repositories.tasks.update(task.id, { title: next }).catch((error: unknown) => {
      reportActionError(error, '名前を変更できませんでした。もう一度お試しください');
    });
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      finishEditing(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      finishEditing(false);
    }
  }

  return (
    <TaskContextMenu task={task}>
      <li className="group flex items-center gap-2 py-2.5" style={indentStyle(row.depth)}>
        <TreeToggle row={row} title={title} />
        <input
          type="checkbox"
          checked={done}
          onChange={toggleDone}
          aria-label={done ? `「${title}」を未完了に戻す` : `「${title}」を完了にする`}
          className="size-4 shrink-0 cursor-pointer accent-ai"
        />

        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              value={draft}
              autoFocus
              aria-label="タスクの名前"
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              onBlur={() => {
                finishEditing(true);
              }}
              onKeyDown={handleTitleKeyDown}
              className="w-full rounded border border-ai/40 bg-paper-raised px-2 py-1 text-sm text-ink"
            />
          ) : (
            <button
              type="button"
              data-task-opener={task.id}
              onClick={() => {
                onOpen(task.id);
              }}
              className={cx(
                'block max-w-full truncate rounded text-left text-sm hover:underline hover:decoration-line hover:underline-offset-4',
                done ? 'text-ink-muted line-through' : 'text-ink',
                task.title === '' && 'text-ink-muted italic',
              )}
            >
              {title}
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 empty:hidden">
            <ProgressBadge progress={row.progress} />
            <RecurrenceBadge recurrence={task.recurrence} />
            {task.dueDate !== null && (
              <span
                className={cx(
                  'inline-flex items-center gap-1 text-xs',
                  overdue ? 'font-medium text-red-700' : 'text-ink-muted',
                )}
              >
                <CalendarDays aria-hidden="true" className="size-3.5" />
                {formatDue(task.dueDate, task.dueTime, now)}
                {overdue && <span className="sr-only">（期限切れ）</span>}
              </span>
            )}
            {task.priority !== null && (
              <ColorBadge color={PRIORITY_COLORS[task.priority]}>
                {`優先度：${PRIORITY_LABELS[task.priority]}`}
              </ColorBadge>
            )}
          </div>
        </div>

        {status && (
          <span className="hidden shrink-0 sm:inline-flex">
            <ColorBadge color={status.color}>{status.name}</ColorBadge>
          </span>
        )}

        <div className="flex shrink-0 items-center gap-0.5">
          <PostponeButton task={task} className="min-h-8 min-w-8" />
          <button
            type="button"
            onClick={startEditing}
            aria-label={`「${title}」の名前を変更`}
            className={iconButtonClass}
          >
            <Pencil aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              void deleteTaskWithUndo(repositories, task);
            }}
            aria-label={`「${title}」を削除`}
            className={cx(iconButtonClass, 'hover:text-red-700')}
          >
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      </li>
    </TaskContextMenu>
  );
}
