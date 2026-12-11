import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale/ja';
import {
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
} from '@phosphor-icons/react';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Button } from '../../../components/ui/Button';
import {
  calendarWeeks,
  layoutWeek,
  moveTaskDates,
  shiftAnchor,
  undatedTasks,
  type CalendarMode,
  type WeekSegment,
} from '../../../domain/calendar';
import { isTaskDone } from '../../../domain/task';
import { taskColor } from '../../../domain/taskColor';
import type { DateOnly, StatusDef, Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { parseDateOnly, toDateOnly } from '../../../lib/date';
import { useNow } from '../../../state/clock';
import { openQuickAdd } from '../../../state/quickAddStore';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { saveTaskPatch } from '../../tasks/taskActions';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

interface TaskCalendarViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  label: string;
  /** 切り替えられる範囲。先頭が最初の表示（省略すると月・週・1日） */
  modes?: readonly CalendarMode[];
}

const MODE_LABELS: Record<CalendarMode, string> = { month: '月', week: '週', day: '1日' };
const MODE_UNITS: Record<CalendarMode, string> = { month: '月', week: '週', day: '日' };
const DEFAULT_MODES: readonly CalendarMode[] = ['month', 'week', 'day'];

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

function dayLabel(date: DateOnly): string {
  return format(parseDateOnly(date), 'M月d日(E)', { locale: ja });
}

/** 帯の、読み上げ用の期間 */
function spanLabel(task: Task): string {
  const parts: string[] = [];
  if (task.startDate !== null && task.dueDate !== null && task.startDate < task.dueDate) {
    parts.push(`${dayLabel(task.startDate)}から${dayLabel(task.dueDate)}まで`);
  } else if (task.dueDate !== null) {
    parts.push(`期日 ${dayLabel(task.dueDate)}`);
  } else if (task.startDate !== null) {
    parts.push(`開始日 ${dayLabel(task.startDate)}`);
  }
  if (task.dueTime !== null) parts.push(task.dueTime);
  return parts.join(' ');
}

/** ポインターの下の日を優先し、キーボードで動かしているときは一番近い日にする */
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};

/** 矢印キー 1 回で 1 日（上下は 1 週）動かす */
const coordinateGetter: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const rect = context.over ? context.droppableRects.get(context.over.id) : undefined;
  const dx = rect?.width ?? 48;
  const dy = rect?.height ?? 96;
  switch (event.code) {
    case 'ArrowRight':
      return { ...currentCoordinates, x: currentCoordinates.x + dx };
    case 'ArrowLeft':
      return { ...currentCoordinates, x: currentCoordinates.x - dx };
    case 'ArrowDown':
      return { ...currentCoordinates, y: currentCoordinates.y + dy };
    case 'ArrowUp':
      return { ...currentCoordinates, y: currentCoordinates.y - dy };
    default:
      return undefined;
  }
};

function DayCell({
  date,
  column,
  last,
  outside,
  today,
}: {
  date: DateOnly;
  column: number;
  /** 右端の列（右の線を引かない） */
  last: boolean;
  outside: boolean;
  today: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: date });
  const day = parseDateOnly(date).getDate();
  return (
    <div
      ref={setNodeRef}
      style={{ gridColumn: column + 1, gridRow: '1 / -1' }}
      className={cx(
        'relative border-b border-line/70',
        !last && 'border-r',
        outside && 'bg-paper-sunken/50',
        isOver && 'bg-ai-soft',
      )}
    >
      {/* 日付の場所（予定の帯以外）を押すと、その日が期日のタスクを追加する */}
      <button
        type="button"
        aria-label={`${dayLabel(date)}にタスクを追加`}
        title="クリックしてタスクを追加"
        onClick={() => {
          openQuickAdd({ dueDate: date });
        }}
        className="absolute inset-0 block size-full cursor-pointer transition-colors hover:bg-paper-sunken/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ai"
      />
      <span
        aria-hidden="true"
        className={cx(
          'pointer-events-none relative m-1 inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
          today ? 'bg-ai font-medium text-on-ai' : outside ? 'text-ink-muted' : 'text-ink',
        )}
      >
        {String(day)}
      </span>
    </div>
  );
}

function barClass(task: Task, statuses: readonly StatusDef[]) {
  return cx(
    'flex h-6 min-w-0 items-center truncate rounded px-1.5 text-left text-xs font-medium',
    COLOR_STYLES[taskColor(task)].bar,
    isTaskDone(task, statuses) && 'line-through opacity-60',
  );
}

function TaskBar({
  segment,
  weekIndex,
  statuses,
  showTime,
  onOpen,
}: {
  segment: WeekSegment;
  weekIndex: number;
  statuses: readonly StatusDef[];
  showTime: boolean;
  onOpen: (id: string) => void;
}) {
  const { task } = segment;
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `${task.id}@${String(weekIndex)}`,
    data: { taskId: task.id },
    attributes: { roleDescription: '移動できる予定' },
  });
  return (
    // Enter で詳細を開く処理は外側に置く（dnd-kit の onKeyDown を上書きしないため）。
    // <button> だと Space を離したときにクリックになり持ち上げと重なるので、内側は div にする
    // （role="button" と tabIndex は dnd-kit の attributes が付ける）
    <TaskContextMenu task={task}>
      <div
        style={{
          gridColumn: `${String(segment.startColumn + 1)} / ${String(segment.endColumn + 2)}`,
          gridRow: segment.lane + 2,
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !isDragging && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onOpen(task.id);
          }
        }}
        className={cx(
          'relative z-10 mx-1 mb-0.5 min-w-0',
          segment.continuesBefore && 'ml-0',
          segment.continuesAfter && 'mr-0',
        )}
      >
        <div
          ref={setNodeRef}
          data-task-opener={task.id}
          {...attributes}
          {...listeners}
          onClick={() => {
            onOpen(task.id);
          }}
          className={cx(
            barClass(task, statuses),
            'cursor-grab hover:brightness-95 active:cursor-grabbing',
            segment.continuesBefore && 'rounded-l-none',
            segment.continuesAfter && 'rounded-r-none',
            isDragging && 'opacity-40',
          )}
        >
          {showTime && task.dueTime !== null && (
            <span className="mr-1 shrink-0 tabular-nums">{task.dueTime}</span>
          )}
          <span className="truncate">{displayTitle(task)}</span>
          <span className="sr-only">（{spanLabel(task)}）</span>
        </div>
      </div>
    </TaskContextMenu>
  );
}

/** 月・週のカレンダー。期日の日に置き、開始日があれば帯で表示する。ドラッグで日付を動かせる */
export function TaskCalendarView({
  tasks,
  statuses,
  label,
  modes = DEFAULT_MODES,
}: TaskCalendarViewProps) {
  const repositories = useRepositories();
  const { openTask } = useTaskPanel();
  const now = useNow();
  const today = toDateOnly(now);
  const [mode, setMode] = useState<CalendarMode>(modes[0] ?? 'month');
  const [anchor, setAnchor] = useState<DateOnly>(today);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  // 掴んだときにポインター（キーボードなら帯）の下にあった日
  const fromRef = useRef<DateOnly | null>(null);

  const weeks = useMemo(() => calendarWeeks(anchor, mode), [anchor, mode]);
  const layouts = useMemo(() => weeks.map((week) => layoutWeek(week, tasks)), [weeks, tasks]);
  const undated = undatedTasks(tasks).length;
  const anchorDate = parseDateOnly(anchor);
  const month = anchorDate.getMonth();
  const firstWeek = weeks[0] ?? [];
  const title =
    mode === 'month'
      ? format(anchorDate, 'yyyy年M月', { locale: ja })
      : mode === 'day'
        ? format(anchorDate, 'yyyy年M月d日(E)', { locale: ja })
        : `${format(parseDateOnly(firstWeek[0] ?? anchor), 'yyyy年M月d日', { locale: ja })}〜${format(
            parseDateOnly(firstWeek[6] ?? anchor),
            'M月d日',
            { locale: ja },
          )}`;
  const unit = MODE_UNITS[mode];
  const columns = firstWeek.length;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  const taskOf = (id: UniqueIdentifier) => {
    const taskId = String(id).split('@')[0];
    return tasks.find((t) => t.id === taskId);
  };
  const nameOf = (id: UniqueIdentifier) => {
    const task = taskOf(id);
    return task ? displayTitle(task) : '無題';
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `「${nameOf(active.id)}」を持ち上げました。`,
    onDragOver: ({ active, over }) =>
      over ? `「${nameOf(active.id)}」を${dayLabel(String(over.id))}へ動かしています。` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `「${nameOf(active.id)}」を${dayLabel(String(over.id))}に置きました。`
        : `「${nameOf(active.id)}」を元の日付に戻しました。`,
    onDragCancel: ({ active }) =>
      `移動を取り消し、「${nameOf(active.id)}」を元の日付に戻しました。`,
  };

  function handleDragStart({ active }: DragStartEvent) {
    fromRef.current = null;
    setActiveTaskId(taskOf(active.id)?.id ?? null);
  }

  function handleDragOver({ over }: DragOverEvent) {
    if (fromRef.current === null && over) fromRef.current = String(over.id);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTaskId(null);
    const task = taskOf(active.id);
    const from = fromRef.current;
    fromRef.current = null;
    if (!task || !over || from === null) return;
    const to = String(over.id);
    if (to === from) return;
    saveTaskPatch(
      repositories,
      task.id,
      moveTaskDates(task, from, to),
      '日付を変えられませんでした。もう一度お試しください',
    );
  }

  const activeTask = activeTaskId === null ? undefined : tasks.find((t) => t.id === activeTaskId);

  return (
    <div className="space-y-3">
      <div role="group" aria-label="カレンダーの操作" className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            className="px-2"
            aria-label={`前の${unit}`}
            onClick={() => {
              setAnchor(shiftAnchor(anchor, mode, -1));
            }}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setAnchor(today);
            }}
          >
            今日
          </Button>
          <Button
            variant="ghost"
            className="px-2"
            aria-label={`次の${unit}`}
            onClick={() => {
              setAnchor(shiftAnchor(anchor, mode, 1));
            }}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <h2 aria-live="polite" className="text-base font-medium text-ink">
          {title}
        </h2>
        <div
          role="group"
          aria-label="カレンダーの範囲"
          className="ml-auto flex gap-0.5 rounded-md bg-paper-sunken p-0.5"
        >
          {modes.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
              }}
              className={cx(
                'inline-flex min-h-8 items-center rounded px-3 text-xs transition-colors',
                mode === value
                  ? 'bg-paper-raised text-ink shadow-sm ring-1 ring-line'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              {MODE_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          setActiveTaskId(null);
          fromRef.current = null;
        }}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              'Enter キーで詳細を開きます。Space キーで予定を持ち上げ、矢印キーで日付を動かし、もう一度 Space キーで置きます。Esc キーで取り消します。',
          },
        }}
      >
        <div
          role="region"
          aria-label={`${label}のカレンダー`}
          className="overflow-hidden rounded-lg border border-line bg-paper-raised"
        >
          <div
            aria-hidden="true"
            style={{ gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))` }}
            className="grid border-b border-line text-center text-xs text-ink-muted"
          >
            {firstWeek.map((date) => {
              const weekday = parseDateOnly(date).getDay();
              return (
                <div
                  key={date}
                  className={cx(
                    'py-1.5',
                    weekday === 0 && 'text-red-700',
                    weekday === 6 && 'text-sky-700',
                  )}
                >
                  {WEEKDAYS[weekday]}
                </div>
              );
            })}
          </div>
          {weeks.map((week, weekIndex) => {
            const segments = layouts[weekIndex] ?? [];
            const lanes = segments.reduce((max, s) => Math.max(max, s.lane + 1), 0);
            const style: CSSProperties = {
              gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))`,
              gridTemplateRows: `2rem repeat(${String(lanes)}, auto) minmax(${mode === 'month' ? '1.5rem' : '12rem'}, 1fr)`,
            };
            return (
              <div
                key={week[0]}
                style={style}
                className={cx('grid', mode === 'month' ? 'min-h-24' : 'min-h-72')}
              >
                {week.map((date, column) => (
                  <DayCell
                    key={date}
                    date={date}
                    column={column}
                    last={column === columns - 1}
                    outside={mode === 'month' && parseDateOnly(date).getMonth() !== month}
                    today={date === today}
                  />
                ))}
                {segments.map((segment) => (
                  <TaskBar
                    key={segment.task.id}
                    segment={segment}
                    weekIndex={weekIndex}
                    statuses={statuses}
                    showTime={mode !== 'month'}
                    onOpen={openTask}
                  />
                ))}
              </div>
            );
          })}
        </div>
        <DragOverlay>
          {activeTask && (
            <div className={cx(barClass(activeTask, statuses), 'shadow-lg ring-1 ring-ai/40')}>
              {displayTitle(activeTask)}
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {undated > 0 && (
        <p className="text-xs text-ink-muted">
          期日も開始日もないタスク {String(undated)} 件は、カレンダーには表示されません。
        </p>
      )}
    </div>
  );
}
