import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useMemo, useState, type CSSProperties } from 'react';
import { ColorBadge } from '../../../components/ColorBadge';
import {
  groupTasksByStatus,
  planCardMove,
  type BoardColumn as Column,
  type CardMoveResult,
} from '../../../domain/board';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { useNow } from '../../../state/clock';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { saveTaskPatch } from '../../tasks/taskActions';
import { BoardCard, CardOverlay } from './BoardCard';

const COLUMN_PREFIX = 'column:';

interface TaskBoardViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  label: string;
  /** ビューで並び替えをしているか（していれば、列の中の順番は変えられない） */
  sorted?: boolean;
}

interface DropTarget {
  statusId: string;
  index: number;
}

/** ドロップ先（カードの上ならその位置、列の空いた所なら列の末尾） */
function locate(columns: readonly Column[], id: UniqueIdentifier): DropTarget | null {
  const key = String(id);
  if (key.startsWith(COLUMN_PREFIX)) {
    const statusId = key.slice(COLUMN_PREFIX.length);
    const column = columns.find((c) => c.status.id === statusId);
    return column ? { statusId, index: column.tasks.length } : null;
  }
  for (const column of columns) {
    const index = column.tasks.findIndex((t) => t.id === key);
    if (index !== -1) return { statusId: column.status.id, index };
  }
  return null;
}

function BoardColumnView({
  column,
  tags,
  statuses,
  now,
  onOpen,
}: {
  column: Column;
  tags: readonly Tag[];
  statuses: readonly StatusDef[];
  now: Date;
  onOpen: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${COLUMN_PREFIX}${column.status.id}`,
    data: { type: 'column' },
  });
  const { status, tasks } = column;

  return (
    <section
      aria-label={`${status.name}（${String(tasks.length)}件）`}
      className="flex min-w-0 flex-col rounded-xl bg-paper-sunken/70 p-2"
    >
      <header className="flex items-center gap-2 px-1.5 pt-1 pb-2.5">
        <ColorBadge color={status.color}>{status.name}</ColorBadge>
        <span className="text-xs text-ink-muted tabular-nums">{tasks.length}</span>
      </header>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          aria-label={status.name}
          className={cx(
            'flex min-h-24 flex-1 flex-col gap-2 rounded-lg p-0.5 transition-colors',
            isOver && 'bg-ai-soft/70',
          )}
        >
          {tasks.map((task) => (
            <BoardCard
              key={task.id}
              task={task}
              statuses={statuses}
              tags={tags}
              now={now}
              onOpen={onOpen}
            />
          ))}
          {tasks.length === 0 && (
            <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-line px-3 py-6 text-xs text-ink-muted">
              ここにカードを移動できます
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

/** ステータスごとの列にカードを並べるボード。ドラッグで別の列や順番へ動かせる */
export function TaskBoardView({
  tasks,
  statuses,
  tags,
  label,
  sorted = false,
}: TaskBoardViewProps) {
  const repositories = useRepositories();
  const now = useNow();
  const { openTask } = useTaskPanel();
  const [activeId, setActiveId] = useState<string | null>(null);
  // 保存が終わるまで、動かした結果を先に画面へ反映する（元の位置に一瞬戻らないように）。
  // 新しいデータが届くと tasks が変わるので、自動的に使われなくなる。
  const [pending, setPending] = useState<{
    base: readonly Task[];
    id: string;
    move: NonNullable<CardMoveResult>;
  } | null>(null);

  const shownTasks = useMemo(
    () =>
      pending?.base === tasks
        ? tasks.map((t) => (t.id === pending.id ? { ...t, ...pending.move } : t))
        : tasks,
    [tasks, pending],
  );
  const columns = useMemo(
    () => groupTasksByStatus(shownTasks, statuses, sorted),
    [shownTasks, statuses, sorted],
  );

  const sensors = useSensors(
    // マウスは少し動かしてからドラッグを始める（クリックと区別するため）
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 指は長押しで持ち上げる（ふつうに触って動かしたときは画面をスクロールできるように）
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    // Enter は詳細を開くのに使うので、持ち上げと置くのは Space だけにする
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  const titleOf = (id: UniqueIdentifier) => {
    const task = tasks.find((t) => t.id === String(id));
    return task === undefined || task.title === '' ? '無題' : task.title;
  };
  const placeOf = (id: UniqueIdentifier) => {
    const target = locate(columns, id);
    const column = columns.find((c) => c.status.id === target?.statusId);
    if (!target || !column) return '';
    return `「${column.status.name}」の ${String(target.index + 1)} 番目`;
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `「${titleOf(active.id)}」を持ち上げました。`,
    onDragOver: ({ active, over }) =>
      over ? `「${titleOf(active.id)}」を${placeOf(over.id)}へ動かしています。` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `「${titleOf(active.id)}」を${placeOf(over.id)}に置きました。`
        : `「${titleOf(active.id)}」を元の場所に戻しました。`,
    onDragCancel: ({ active }) =>
      `移動を取り消し、「${titleOf(active.id)}」を元の場所に戻しました。`,
  };

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;
    const target = locate(columns, over.id);
    if (!target) return;
    const id = String(active.id);
    const move = planCardMove(columns, id, target.statusId, target.index, !sorted);
    if (!move) return;
    setPending({ base: tasks, id, move });
    saveTaskPatch(repositories, id, move, '移動できませんでした。もう一度お試しください');
  }

  const activeTask = activeId === null ? undefined : shownTasks.find((t) => t.id === activeId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveId(null);
      }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Enter キーで詳細を開きます。Space キーでカードを持ち上げ、矢印キーで動かし、もう一度 Space キーで置きます。Esc キーで取り消します。',
        },
      }}
    >
      {/* 横にスクロールしなくても全部の列が見えるよう、画面幅に合わせて並べる。
          スマホは縦に積み、タブレットは 2 列、PC はステータスの数だけ横に並べる */}
      <div
        role="region"
        aria-label={label}
        style={{ '--board-columns': String(columns.length) } as CSSProperties}
        className="grid grid-cols-1 items-stretch gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-[repeat(var(--board-columns),minmax(0,1fr))]"
      >
        {columns.map((column) => (
          <BoardColumnView
            key={column.status.id}
            column={column}
            tags={tags}
            statuses={statuses}
            now={now}
            onOpen={openTask}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? (
          <CardOverlay task={activeTask} statuses={statuses} tags={tags} now={now} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
