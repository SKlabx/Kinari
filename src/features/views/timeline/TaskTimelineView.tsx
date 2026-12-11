import {
  DndContext,
  DragOverlay,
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
  type UniqueIdentifier,
} from '@dnd-kit/core';
import * as Popover from '@radix-ui/react-popover';
import { addDays, format } from 'date-fns';
import { ja } from 'date-fns/locale/ja';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Button } from '../../../components/ui/Button';
import { layoutWeek, moveTaskDates, taskSpan, type WeekSegment } from '../../../domain/calendar';
import { activeProjects } from '../../../domain/projects';
import { isTaskDone, type TaskPatch } from '../../../domain/task';
import {
  NO_PROJECT,
  TIMELINE_RANGES,
  resizeTaskDates,
  shiftTimeline,
  timelineDays,
  type TimelineRange,
} from '../../../domain/timeline';
import type { ColorToken, DateOnly, Project, StatusDef, Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { parseDateOnly, toDateOnly } from '../../../lib/date';
import { useNow } from '../../../state/clock';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { saveTaskPatch } from '../../tasks/taskActions';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';

const RANGE_LABELS: Record<TimelineRange, string> = {
  twoWeeks: '2週',
  month: '1か月',
  quarter: '3か月',
};
/**
 * 1 日の列の最小の幅（rem）。PC の幅では横スクロールが出ない細さにする
 * （スクロールする枠の中では、キーボードで動かすと帯ではなく枠がスクロールしてしまうため）
 */
const DAY_MIN_WIDTH: Record<TimelineRange, number> = { twoWeeks: 2, month: 1, quarter: 0.4 };
const LABEL_WIDTH = 10;
/** 帯の幅がこれ（px）より狭いと、タイトルを帯の右に出す */
const NARROW_BAR_WIDTH = 56;

type DragKind = 'move' | 'start' | 'end';

/** Alt＋矢印キーで動かす向き */
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowDown: 1,
};

const HINT =
  'Enter キーで詳細を開きます。Alt キーを押しながら、左右の矢印キーで日付を、上下の矢印キーでプロジェクトを動かします。帯の端のつまみは、左右の矢印キーで開始日・期日を 1 日ずつ動かします。';

interface Row {
  key: string;
  name: string;
  icon: string;
  project: Project | null;
}

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

function dayLabel(date: DateOnly): string {
  return format(parseDateOnly(date), 'M月d日(E)', { locale: ja });
}

function spanLabel(task: Task): string {
  const span = taskSpan(task);
  if (span === null) return '';
  return span.start === span.end
    ? dayLabel(span.start)
    : `${dayLabel(span.start)}から${dayLabel(span.end)}まで`;
}

/** ドロップ先の id：「行のキー|日付」 */
function cellId(rowKey: string, date: DateOnly): string {
  return `${rowKey}|${date}`;
}

function parseCellId(id: UniqueIdentifier): { rowKey: string; date: DateOnly } {
  const [rowKey = NO_PROJECT, date = ''] = String(id).split('|');
  return { rowKey, date };
}

/** ドラッグする要素の id：「種類:タスク id」 */
function parseDragId(id: UniqueIdentifier): { kind: DragKind; taskId: string } {
  const [kind, taskId = ''] = String(id).split(':');
  return { kind: kind === 'start' || kind === 'end' ? kind : 'move', taskId };
}

const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};

/** 帯の見た目。プロジェクトの行ではプロジェクトの色、「プロジェクトなし」ではステータスの色 */
function barClass(task: Task, statuses: readonly StatusDef[], color: ColorToken | null) {
  const status = statuses.find((s) => s.id === task.statusId);
  return cx(
    'flex h-6 min-w-0 items-center truncate rounded px-1.5 text-left text-xs font-medium',
    COLOR_STYLES[color ?? status?.color ?? 'gray'].bar,
    isTaskDone(task, statuses) && 'line-through opacity-60',
  );
}

function DayCell({
  rowKey,
  date,
  column,
  nowRatio,
}: {
  rowKey: string;
  date: DateOnly;
  column: number;
  /** 今日の列なら、1 日のうち今どこにいるか（0〜1）。ほかの日は null */
  nowRatio: number | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: cellId(rowKey, date) });
  const weekday = parseDateOnly(date).getDay();
  return (
    <div
      ref={setNodeRef}
      style={{ gridColumn: column + 2, gridRow: '1 / -1' }}
      className={cx(
        'relative border-r border-line/50',
        (weekday === 0 || weekday === 6) && 'bg-stone-200/60',
        isOver && 'bg-ai-soft',
      )}
    >
      {/* 今日：今の時刻の位置に赤い縦線（Google カレンダーの「現在時刻」の線にならう） */}
      {nowRatio !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${String(nowRatio * 100)}%` }}
          className="pointer-events-none absolute inset-y-0 z-[5] w-0.5 -translate-x-1/2 bg-red-600"
        />
      )}
    </div>
  );
}

/** 帯の端（開始日・期日）を動かすつまみ */
function ResizeHandle({
  task,
  edge,
  onNudge,
}: {
  task: Task;
  edge: 'start' | 'end';
  onNudge: (task: Task, kind: DragKind, days: number) => void;
}) {
  const { setNodeRef, attributes, listeners } = useDraggable({
    id: `${edge}:${task.id}`,
    attributes: { roleDescription: edge === 'start' ? '開始日のつまみ' : '期日のつまみ' },
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`「${displayTitle(task)}」の${edge === 'start' ? '開始日' : '期日'}を変える`}
      aria-describedby={undefined}
      title="ドラッグするか、左右の矢印キーで 1 日ずつ動かします"
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        event.stopPropagation();
        onNudge(task, edge, event.key === 'ArrowRight' ? 1 : -1);
      }}
      className={cx(
        'absolute top-0 z-20 h-6 w-2 cursor-ew-resize rounded-sm hover:bg-ai/40 focus-visible:bg-ai/40',
        edge === 'start' ? 'left-0' : 'right-0',
      )}
    />
  );
}

function TaskBar({
  segment,
  statuses,
  color,
  hintId,
  onOpen,
  onNudge,
  onStepRow,
}: {
  segment: WeekSegment;
  statuses: readonly StatusDef[];
  /** 帯の色（プロジェクトの色。null ならステータスの色） */
  color: ColorToken | null;
  /** 操作の説明の id */
  hintId: string;
  onOpen: (id: string) => void;
  onNudge: (task: Task, kind: DragKind, days: number) => void;
  onStepRow: (task: Task, step: number) => void;
}) {
  const { task } = segment;
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `move:${task.id}`,
    attributes: { roleDescription: '移動できる予定' },
  });
  // 帯の実際の幅を見て、タイトルが入らないほど狭いときだけ帯の右に出す
  const barRef = useRef<HTMLDivElement | null>(null);
  const [labelOutside, setLabelOutside] = useState(false);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const update = () => {
      setLabelOutside(bar.offsetWidth < NARROW_BAR_WIDTH);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <TaskContextMenu task={task}>
      <div
        style={{
          gridColumn: `${String(segment.startColumn + 2)} / ${String(segment.endColumn + 3)}`,
          gridRow: segment.lane + 1,
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || isDragging) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            onOpen(task.id);
            return;
          }
          if (!event.altKey) return;
          const step = KEY_STEPS[event.key];
          if (step === undefined) return;
          event.preventDefault();
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') onNudge(task, 'move', step);
          else onStepRow(task, step);
        }}
        className={cx(
          'relative z-10 mx-0.5 my-0.5 min-w-0',
          segment.continuesBefore && 'ml-0',
          segment.continuesAfter && 'mr-0',
        )}
      >
        <div
          ref={(node) => {
            setNodeRef(node);
            barRef.current = node;
          }}
          data-task-opener={task.id}
          {...attributes}
          {...listeners}
          aria-describedby={hintId}
          onClick={() => {
            onOpen(task.id);
          }}
          className={cx(
            barClass(task, statuses, color),
            'cursor-grab hover:brightness-95 active:cursor-grabbing',
            segment.continuesBefore && 'rounded-l-none',
            segment.continuesAfter && 'rounded-r-none',
            isDragging && 'opacity-40',
          )}
        >
          <span className={labelOutside ? 'sr-only' : 'truncate'}>{displayTitle(task)}</span>
          <span className="sr-only">（{spanLabel(task)}）</span>
        </div>
        {labelOutside && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-full z-10 ml-1 flex h-6 items-center rounded bg-paper-raised/90 px-1 text-xs whitespace-nowrap text-ink"
          >
            {displayTitle(task)}
          </span>
        )}
        {!segment.continuesBefore && <ResizeHandle task={task} edge="start" onNudge={onNudge} />}
        {!segment.continuesAfter && <ResizeHandle task={task} edge="end" onNudge={onNudge} />}
      </div>
    </TaskContextMenu>
  );
}

/** 日付のないタスクの件数。押すと一覧が開く */
function UndatedMenu({
  row,
  tasks,
  onOpen,
}: {
  row: Row;
  tasks: readonly Task[];
  onOpen: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <Popover.Root>
      <Popover.Trigger className="mt-0.5 rounded text-left text-xs text-ink-muted underline-offset-2 hover:text-ink hover:underline">
        <span className="sr-only">{`${row.name}の`}</span>
        {`日付なし ${String(tasks.length)} 件`}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          aria-label={`${row.name}の日付なしのタスク`}
          className="z-30 max-h-72 w-64 overflow-y-auto rounded-lg bg-paper-raised p-1 shadow-xl ring-1 ring-line focus:outline-none"
        >
          <ul>
            {tasks.map((task) => (
              <li key={task.id}>
                <Popover.Close asChild>
                  <button
                    type="button"
                    data-task-opener={task.id}
                    onClick={() => {
                      onOpen(task.id);
                    }}
                    className="block min-h-8 w-full truncate rounded px-2 text-left text-sm text-ink hover:bg-paper-sunken"
                  >
                    {displayTitle(task)}
                  </button>
                </Popover.Close>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface TaskTimelineViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  projects: readonly Project[];
  label: string;
  /** このプロジェクトの行だけを表示する（null ならすべてのプロジェクトと「プロジェクトなし」） */
  projectId: string | null;
}

/** プロジェクトごとに行を分けたタイムライン。帯のドラッグで日付・プロジェクトを、端のつまみで期間を変えられる */
export function TaskTimelineView({
  tasks,
  statuses,
  projects,
  label,
  projectId,
}: TaskTimelineViewProps) {
  const repositories = useRepositories();
  const { openTask } = useTaskPanel();
  const now = useNow();
  const today = toDateOnly(now);
  const nowRatio = (now.getHours() * 60 + now.getMinutes()) / (24 * 60);
  const hintId = useId();
  const [range, setRange] = useState<TimelineRange>('month');
  const [anchor, setAnchor] = useState<DateOnly>(today);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  // 掴んだときにポインター（キーボードなら帯）の下にあった日
  const fromRef = useRef<DateOnly | null>(null);

  const days = useMemo(() => timelineDays(anchor, range), [anchor, range]);
  const first = days[0] ?? anchor;
  const last = days[days.length - 1] ?? anchor;

  const rows = useMemo<Row[]>(() => {
    const toRow = (project: Project): Row => ({
      key: project.id,
      name: project.name,
      icon: project.icon,
      project,
    });
    if (projectId !== null) {
      const project = projects.find((p) => p.id === projectId);
      return project ? [toRow(project)] : [];
    }
    return [
      ...activeProjects(projects).map(toRow),
      { key: NO_PROJECT, name: 'プロジェクトなし', icon: '', project: null },
    ];
  }, [projects, projectId]);

  // 行ごとのタスク（アーカイブ済みや見つからないプロジェクトのタスクは「プロジェクトなし」へ）
  const tasksByRow = useMemo(() => {
    const keys = new Set(rows.map((row) => row.key));
    const map = new Map<string, Task[]>(rows.map((row) => [row.key, []]));
    for (const task of tasks) {
      const own = task.projectId !== null && keys.has(task.projectId) ? task.projectId : NO_PROJECT;
      const key = projectId ?? own;
      map.get(key)?.push(task);
    }
    return map;
  }, [tasks, rows, projectId]);

  const layouts = useMemo(
    () => new Map(rows.map((row) => [row.key, layoutWeek(days, tasksByRow.get(row.key) ?? [])])),
    [rows, days, tasksByRow],
  );

  const title =
    range === 'month'
      ? format(parseDateOnly(first), 'yyyy年M月', { locale: ja })
      : `${format(parseDateOnly(first), 'yyyy年M月d日', { locale: ja })}〜${format(
          parseDateOnly(last),
          first.slice(0, 4) === last.slice(0, 4) ? 'M月d日' : 'yyyy年M月d日',
          { locale: ja },
        )}`;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const taskOf = (id: UniqueIdentifier) => {
    const { taskId } = parseDragId(id);
    return tasks.find((t) => t.id === taskId);
  };
  const nameOf = (id: UniqueIdentifier) => {
    const task = taskOf(id);
    return task ? displayTitle(task) : '無題';
  };
  const rowName = (key: string) => rows.find((row) => row.key === key)?.name ?? '';
  const placeLabel = (id: UniqueIdentifier) => {
    const { rowKey, date } = parseCellId(id);
    return rows.length > 1 ? `${rowName(rowKey)}の${dayLabel(date)}` : dayLabel(date);
  };
  const verb = (id: UniqueIdentifier) => {
    const { kind } = parseDragId(id);
    return kind === 'start' ? 'の開始日' : kind === 'end' ? 'の期日' : '';
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `「${nameOf(active.id)}」${verb(active.id)}を持ち上げました。`,
    onDragOver: ({ active, over }) =>
      over
        ? `「${nameOf(active.id)}」${verb(active.id)}を${placeLabel(over.id)}へ動かしています。`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `「${nameOf(active.id)}」${verb(active.id)}を${placeLabel(over.id)}に置きました。`
        : `「${nameOf(active.id)}」を元に戻しました。`,
    onDragCancel: ({ active }) => `移動を取り消し、「${nameOf(active.id)}」を元に戻しました。`,
  };

  // キーボードで動かしたときの読み上げと、行が変わったあとに戻すフォーカス
  const [message, setMessage] = useState('');
  const focusAfterRef = useRef<string | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = focusAfterRef.current;
    if (id === null) return;
    const bar = regionRef.current?.querySelector<HTMLElement>(`[data-task-opener="${id}"]`);
    if (bar) {
      focusAfterRef.current = null;
      bar.focus();
    }
  }, [tasks]);

  function rowKeyOf(task: Task): string {
    if (projectId !== null) return projectId;
    return task.projectId !== null && rows.some((row) => row.key === task.projectId)
      ? task.projectId
      : NO_PROJECT;
  }

  /** キーボード：帯（move）か端を days 日動かす */
  function nudge(task: Task, kind: DragKind, days: number) {
    const span = taskSpan(task);
    if (span === null) return;
    const shift = (date: DateOnly) => toDateOnly(addDays(parseDateOnly(date), days));
    const patch =
      kind === 'move'
        ? moveTaskDates(task, span.start, shift(span.start))
        : resizeTaskDates(task, kind, shift(kind === 'start' ? span.start : span.end));
    if (patch === null) return;
    saveTaskPatch(
      repositories,
      task.id,
      patch,
      '予定を変えられませんでした。もう一度お試しください',
    );
    setMessage(`「${displayTitle(task)}」を${spanLabel({ ...task, ...patch })}にしました。`);
  }

  /** キーボード：帯を上下の行（プロジェクト）へ動かす */
  function stepRow(task: Task, step: number) {
    if (projectId !== null) return;
    const index = rows.findIndex((row) => row.key === rowKeyOf(task));
    const next = rows[index + step];
    if (index === -1 || next === undefined) return;
    focusAfterRef.current = task.id;
    saveTaskPatch(
      repositories,
      task.id,
      { projectId: next.key === NO_PROJECT ? null : next.key },
      '予定を変えられませんでした。もう一度お試しください',
    );
    setMessage(`「${displayTitle(task)}」を${next.name}へ動かしました。`);
  }

  function handleDragStart({ active }: DragStartEvent) {
    fromRef.current = null;
    const { kind } = parseDragId(active.id);
    setActiveTaskId(kind === 'move' ? (taskOf(active.id)?.id ?? null) : null);
  }

  function handleDragOver({ over }: DragOverEvent) {
    if (fromRef.current === null && over) fromRef.current = parseCellId(over.id).date;
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTaskId(null);
    const task = taskOf(active.id);
    const from = fromRef.current;
    fromRef.current = null;
    if (!task || !over) return;
    const { kind } = parseDragId(active.id);
    const { rowKey, date: to } = parseCellId(over.id);
    let patch: TaskPatch = {};
    if (kind === 'move') {
      if (from !== null && to !== from) patch = moveTaskDates(task, from, to);
      if (projectId === null) {
        const nextProject = rowKey === NO_PROJECT ? null : rowKey;
        const currentKey = rowKeyOf(task);
        const currentRow = currentKey === NO_PROJECT ? null : currentKey;
        if (nextProject !== currentRow) patch = { ...patch, projectId: nextProject };
      }
    } else {
      patch = resizeTaskDates(task, kind, to) ?? {};
    }
    if (Object.keys(patch).length === 0) return;
    saveTaskPatch(
      repositories,
      task.id,
      patch,
      '予定を変えられませんでした。もう一度お試しください',
    );
  }

  const activeTask = activeTaskId === null ? undefined : tasks.find((t) => t.id === activeTaskId);
  const gridColumns = `${String(LABEL_WIDTH)}rem repeat(${String(days.length)}, minmax(0, 1fr))`;
  const minWidth = `${String(LABEL_WIDTH + days.length * DAY_MIN_WIDTH[range])}rem`;
  const unit = range === 'twoWeeks' ? '2週' : range === 'month' ? '月' : '3か月';

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="タイムラインの操作"
        className="flex flex-wrap items-center gap-2"
      >
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            className="px-2"
            aria-label={`前の${unit}`}
            onClick={() => {
              setAnchor(shiftTimeline(anchor, range, -1));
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
              setAnchor(shiftTimeline(anchor, range, 1));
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
          aria-label="タイムラインの期間"
          className="ml-auto flex gap-0.5 rounded-md bg-paper-sunken p-0.5"
        >
          {TIMELINE_RANGES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => {
                setRange(value);
              }}
              className={cx(
                'inline-flex min-h-8 items-center rounded px-3 text-xs transition-colors',
                range === value
                  ? 'bg-paper-raised text-ink shadow-sm ring-1 ring-line'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              {RANGE_LABELS[value]}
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
            draggable: HINT,
          },
        }}
      >
        <p id={hintId} className="sr-only">
          {HINT}
        </p>
        <p role="status" className="sr-only">
          {message}
        </p>
        <div
          ref={regionRef}
          role="region"
          aria-label={`${label}のタイムライン`}
          tabIndex={0}
          className="overflow-x-auto rounded-lg border border-line bg-paper-raised focus-visible:outline-2 focus-visible:outline-ai"
        >
          <div style={{ minWidth }}>
            <div
              aria-hidden="true"
              style={{ gridTemplateColumns: gridColumns }}
              className="grid border-b border-line text-center text-[11px] text-ink-muted"
            >
              <div className="sticky left-0 z-20 border-r border-line bg-paper-raised" />
              {days.map((date) => {
                const day = parseDateOnly(date);
                const showNumber = range !== 'quarter' || day.getDate() === 1 || day.getDay() === 1;
                return (
                  <div
                    key={date}
                    className={cx(
                      'flex items-center justify-center overflow-hidden border-r border-line/50 py-1 whitespace-nowrap tabular-nums',
                      (day.getDay() === 0 || day.getDay() === 6) && 'bg-stone-200/60',
                      day.getDay() === 0 && 'text-red-700',
                      day.getDay() === 6 && 'text-sky-700',
                    )}
                  >
                    {date === today ? (
                      // 今日の日付は、塗りの丸で示す（Google カレンダーにならう）
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-ai font-medium text-on-ai">
                        {String(day.getDate())}
                      </span>
                    ) : (
                      <span className="inline-flex h-6 items-center">
                        {showNumber &&
                          (day.getDate() === 1 && range === 'twoWeeks'
                            ? format(day, 'M/d')
                            : String(day.getDate()))}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            {rows.length === 0 && (
              <p className="p-4 text-sm text-ink-muted">表示するプロジェクトがありません。</p>
            )}
            {rows.map((row) => {
              const segments = layouts.get(row.key) ?? [];
              const lanes = Math.max(
                1,
                segments.reduce((max, s) => Math.max(max, s.lane + 1), 0),
              );
              const undated = (tasksByRow.get(row.key) ?? []).filter(
                (task) => taskSpan(task) === null,
              );
              const style: CSSProperties = {
                gridTemplateColumns: gridColumns,
                gridTemplateRows: `repeat(${String(lanes)}, 1.75rem) minmax(0.5rem, 1fr)`,
              };
              return (
                <div
                  key={row.key}
                  role="group"
                  aria-label={row.name}
                  style={style}
                  className="grid min-h-14 border-b border-line last:border-b-0"
                >
                  <div
                    style={{ gridColumn: 1, gridRow: '1 / -1' }}
                    className="sticky left-0 z-20 flex flex-col justify-center border-r border-line bg-paper-raised px-3 py-1.5"
                  >
                    <span
                      className={cx(
                        'flex min-w-0 items-center gap-1.5 text-sm font-medium',
                        row.project ? 'text-ink' : 'text-ink-muted',
                      )}
                    >
                      {row.project && (
                        <span
                          aria-hidden="true"
                          className={cx(
                            'size-2 shrink-0 rounded-full',
                            COLOR_STYLES[row.project.color].dot,
                          )}
                        />
                      )}
                      {row.icon !== '' && <span aria-hidden="true">{row.icon}</span>}
                      <span className="truncate">{row.name}</span>
                    </span>
                    <UndatedMenu row={row} tasks={undated} onOpen={openTask} />
                  </div>
                  {days.map((date, column) => (
                    <DayCell
                      key={date}
                      rowKey={row.key}
                      date={date}
                      column={column}
                      nowRatio={date === today ? nowRatio : null}
                    />
                  ))}
                  {segments.map((segment) => (
                    <TaskBar
                      key={segment.task.id}
                      segment={segment}
                      statuses={statuses}
                      color={row.project?.color ?? null}
                      hintId={hintId}
                      onOpen={openTask}
                      onNudge={nudge}
                      onStepRow={stepRow}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <DragOverlay>
          {activeTask && (
            <div
              className={cx(
                barClass(
                  activeTask,
                  statuses,
                  projects.find((p) => p.id === activeTask.projectId)?.color ?? null,
                ),
                'shadow-lg ring-1 ring-ai/40',
              )}
            >
              {displayTitle(activeTask)}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
