import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDotsIcon as CalendarDays } from '@phosphor-icons/react';
import { ColorBadge } from '../../../components/ColorBadge';
import { isOverdue } from '../../../domain/completion';
import { isTaskDone } from '../../../domain/task';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { formatDue } from '../../../lib/date';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../../tasks/labels';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';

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
function CardBody({ task, statuses, tags, now }: CardContentProps) {
  const done = isTaskDone(task, statuses);
  const overdue = isOverdue(task, statuses, now);
  const assigned = task.tagIds
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <p
        className={cx(
          'text-sm leading-snug break-words',
          done ? 'text-ink-muted line-through' : 'text-ink',
          task.title === '' && 'text-ink-muted italic',
        )}
      >
        {displayTitle(task)}
      </p>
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

const cardClass = 'flex rounded-lg bg-paper-raised p-2.5 shadow-sm ring-1 ring-line/80';

/**
 * ボードのカード。クリック（Enter）で詳細を開き、つかんで動かすと移動する。
 * キーボードでは Space で持ち上げ、矢印キーで動かし、もう一度 Space で置く
 */
export function BoardCard({
  task,
  statuses,
  tags,
  now,
  onOpen,
}: CardContentProps & { onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'card', statusId: task.statusId },
    attributes: { roleDescription: '移動できるカード' },
  });

  return (
    <TaskContextMenu task={task}>
      <li
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        className={cx(isDragging && 'opacity-40')}
        onKeyDown={(event) => {
          // Enter で詳細を開く（Space は持ち上げに使う）。持ち上げている間は開かない
          if (event.key === 'Enter' && !isDragging && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onOpen(task.id);
          }
        }}
      >
        <div
          {...attributes}
          {...listeners}
          data-task-opener={task.id}
          onClick={() => {
            onOpen(task.id);
          }}
          className={cx(
            cardClass,
            'cursor-grab text-left transition-shadow hover:shadow-md hover:ring-line active:cursor-grabbing',
          )}
        >
          <CardBody task={task} statuses={statuses} tags={tags} now={now} />
        </div>
      </li>
    </TaskContextMenu>
  );
}

/** ドラッグ中に指先（マウス）について動くカード */
export function CardOverlay(props: CardContentProps) {
  return (
    <div className={cx(cardClass, 'cursor-grabbing shadow-xl ring-ai/40')}>
      <CardBody {...props} />
    </div>
  );
}
