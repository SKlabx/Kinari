import * as ContextMenu from '@radix-ui/react-context-menu';
import { addDays } from 'date-fns';
import {
  CalendarCheckIcon as CalendarCheck,
  ClockIcon as CalendarClock,
  CalendarPlusIcon as CalendarPlus,
  CalendarXIcon as CalendarX,
  CheckCircleIcon as CheckCircle2,
  CircleIcon as Circle,
  SidebarSimpleIcon as PanelRightOpen,
  TrashIcon as Trash2,
} from '@phosphor-icons/react';
import type { ReactElement, ReactNode } from 'react';
import { statusIdForCompletion } from '../../domain/completion';
import { isTaskDone } from '../../domain/task';
import type { Task } from '../../domain/types';
import { cx } from '../../lib/cx';
import { toDateOnly } from '../../lib/date';
import { useNow } from '../../state/clock';
import { useStatuses } from '../../state/liveData';
import { useMediaQuery } from '../../state/media';
import { useRepositories } from '../../state/repositoriesContext';
import { useTaskPanel } from '../../state/taskPanel';
import { deleteTaskWithUndo, postponeTask, reportActionError, saveTaskPatch } from './taskActions';

const itemClass =
  'flex min-h-8 cursor-pointer items-center gap-2 rounded px-2 text-sm text-ink outline-none select-none data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[highlighted]:bg-paper-sunken';

function Item({
  icon,
  children,
  danger = false,
  disabled = false,
  onSelect,
}: {
  icon: ReactNode;
  children: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <ContextMenu.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cx(itemClass, danger && 'text-red-700')}
    >
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center [&>svg]:size-4">
        {icon}
      </span>
      {children}
    </ContextMenu.Item>
  );
}

/** メニューの中身。開いたときだけ作る（行ごとにデータを読み込まないため） */
function MenuItems({ task }: { task: Task }) {
  const repositories = useRepositories();
  const statuses = useStatuses();
  const { openTask } = useTaskPanel();
  const now = useNow();
  const today = toDateOnly(now);
  const tomorrow = toDateOnly(addDays(now, 1));
  const done = statuses.status === 'ready' && isTaskDone(task, statuses.data);

  function toggleDone() {
    if (statuses.status !== 'ready') return;
    try {
      saveTaskPatch(repositories, task.id, {
        statusId: statusIdForCompletion(statuses.data, !done),
      });
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  function setDue(dueDate: string | null) {
    saveTaskPatch(
      repositories,
      task.id,
      dueDate === null ? { dueDate: null, dueTime: null } : { dueDate },
      '期日を変えられませんでした。もう一度お試しください',
    );
  }

  return (
    <>
      <Item
        icon={<PanelRightOpen />}
        onSelect={() => {
          openTask(task.id);
        }}
      >
        詳細を開く
      </Item>
      <Item
        icon={done ? <Circle /> : <CheckCircle2 />}
        disabled={statuses.status !== 'ready'}
        onSelect={toggleDone}
      >
        {done ? '未完了に戻す' : '完了にする'}
      </Item>
      <ContextMenu.Separator className="my-1 h-px bg-line" />
      <ContextMenu.Label className="px-2 py-1 text-xs text-ink-muted">期日</ContextMenu.Label>
      <Item
        icon={<CalendarCheck />}
        disabled={task.dueDate === today}
        onSelect={() => {
          setDue(today);
        }}
      >
        今日にする
      </Item>
      <Item
        icon={<CalendarClock />}
        disabled={task.dueDate === tomorrow}
        onSelect={() => {
          setDue(tomorrow);
        }}
      >
        明日にする
      </Item>
      <Item
        icon={<CalendarPlus />}
        onSelect={() => {
          postponeTask(repositories, task, now);
        }}
      >
        1 日延ばす（+1）
      </Item>
      <Item
        icon={<CalendarX />}
        disabled={task.dueDate === null}
        onSelect={() => {
          setDue(null);
        }}
      >
        期日をなくす
      </Item>
      <ContextMenu.Separator className="my-1 h-px bg-line" />
      <Item
        icon={<Trash2 />}
        danger
        onSelect={() => {
          void deleteTaskWithUndo(repositories, task);
        }}
      >
        削除
      </Item>
    </>
  );
}

/**
 * タスクの右クリックメニュー（詳細・完了・期日・削除）。
 * キーボードでは、タスクを選んで Shift＋F10 かメニューキーで開く。
 * タッチ操作の画面では、長押しがドラッグと重なるので使わない
 */
export function TaskContextMenu({ task, children }: { task: Task; children: ReactElement }) {
  const coarse = useMediaQuery('(pointer: coarse)');
  const title = task.title === '' ? '無題' : task.title;
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild disabled={coarse}>
        {children}
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content
          aria-label={`「${title}」の操作`}
          collisionPadding={8}
          className="z-40 min-w-48 rounded-lg bg-paper-raised p-1 shadow-xl ring-1 ring-line"
        >
          <MenuItems task={task} />
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
