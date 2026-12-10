import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, GripVertical } from 'lucide-react';
import { ColorBadge } from '../../../components/ColorBadge';
import { isOverdue } from '../../../domain/completion';
import { isTaskDone } from '../../../domain/task';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { formatDue } from '../../../lib/date';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../../tasks/labels';

interface CardContentProps {
  task: Task;
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  now: Date;
}

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** カードの中身（ドラッグ中に指先に表示するカードでも使う） */
function CardBody({
  task,
  statuses,
  tags,
  now,
  onOpen,
}: CardContentProps & { onOpen?: (id: string) => void }) {
  const done = isTaskDone(task, statuses);
  const overdue = isOverdue(task, statuses, now);
  const assigned = task.tagIds
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);
  const titleClass = cx(
    'block w-full text-left text-sm leading-snug break-words',
    done ? 'text-ink-muted line-through' : 'text-ink',
    task.title === '' && 'text-ink-muted italic',
  );

  return (
    <div className="min-w-0 flex-1 space-y-2">
      {onOpen ? (
        <button
          type="button"
          data-task-opener={task.id}
          onClick={() => {
            onOpen(task.id);
          }}
          className={cx(
            titleClass,
            'rounded hover:underline hover:decoration-line hover:underline-offset-4',
          )}
        >
          {displayTitle(task)}
        </button>
      ) : (
        <p className={titleClass}>{displayTitle(task)}</p>
      )}
      {(task.dueDate !== null || task.priority !== null || assigned.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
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
          {assigned.map((tag) => (
            <span
              key={tag.id}
              className={cx(
                'rounded px-1.5 py-0.5 text-xs font-medium',
                COLOR_STYLES[tag.color].chip,
              )}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const cardClass =
  'flex items-start gap-1 rounded-lg bg-paper-raised p-2.5 pl-1 shadow-sm ring-1 ring-line/80';

/** ボードのカード。左のつまみでドラッグ（キーボードでは Space で持ち上げ、矢印キーで動かす） */
export function BoardCard({
  task,
  statuses,
  tags,
  now,
  onOpen,
}: CardContentProps & { onOpen: (id: string) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'card', statusId: task.statusId } });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cx(cardClass, isDragging && 'opacity-40')}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`「${displayTitle(task)}」を移動`}
        className="inline-flex h-6 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-ink-muted/60 hover:bg-paper-sunken hover:text-ink active:cursor-grabbing"
      >
        <GripVertical aria-hidden="true" className="size-4" />
      </button>
      <CardBody task={task} statuses={statuses} tags={tags} now={now} onOpen={onOpen} />
    </li>
  );
}

/** ドラッグ中に指先（マウス）について動くカード */
export function CardOverlay(props: CardContentProps) {
  return (
    <div className={cx(cardClass, 'cursor-grabbing shadow-xl ring-ai/40')}>
      <span className="inline-flex h-6 w-5 shrink-0 items-center justify-center text-ink-muted/60">
        <GripVertical aria-hidden="true" className="size-4" />
      </span>
      <CardBody {...props} />
    </div>
  );
}
