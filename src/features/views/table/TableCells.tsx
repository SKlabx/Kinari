import * as Popover from '@radix-ui/react-popover';
import { format } from 'date-fns';
import { SidebarSimpleIcon as PanelRightOpen, TagIcon as Tags } from '@phosphor-icons/react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { sortByOrder } from '../../../domain/order';
import { PRIORITIES, type StatusDef, type Tag, type Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { useRepositories } from '../../../state/repositoriesContext';
import { PostponeButton } from '../../tasks/PostponeButton';
import { showToast } from '../../../state/toastStore';
import { ProjectSelect } from '../../projects/ProjectSelect';
import { TagField } from '../../tasks/detail/TagField';
import { PRIORITY_LABELS } from '../../tasks/labels';
import { saveTaskPatch } from '../../tasks/taskActions';

/** セル内の入力欄：ふだんは枠なしで、触れたときだけ枠を出す（表として読みやすくするため） */
const cellControlBase =
  'min-h-8 rounded border border-ink/20 bg-paper-raised px-1.5 text-sm text-ink hover:border-ink/40 focus:border-ai disabled:opacity-40';
const cellControlClass = `${cellControlBase} w-full`;

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** タイトル：その場で書き換えられる。右の「開く」ボタンで詳細パネルを開く */
export function TitleCell({
  task,
  done,
  onOpen,
}: {
  task: Task;
  done: boolean;
  onOpen: (id: string) => void;
}) {
  const repositories = useRepositories();
  const [draft, setDraft] = useState<string | null>(null);
  const cancelRef = useRef(false);
  const title = displayTitle(task);

  function commit() {
    const value = draft;
    setDraft(null);
    if (cancelRef.current || value === null) {
      cancelRef.current = false;
      return;
    }
    const next = value.trim();
    if (next === task.title) return;
    if (next === '') {
      showToast({ message: 'タイトルを空にはできません', tone: 'error' });
      return;
    }
    saveTaskPatch(repositories, task.id, { title: next });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelRef.current = true;
      event.currentTarget.blur();
    }
  }

  return (
    <div className="group/title flex items-center gap-1">
      <input
        value={draft ?? task.title}
        placeholder="無題"
        aria-label={`「${title}」のタイトル`}
        onFocus={() => {
          setDraft(task.title);
        }}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className={cx(
          cellControlClass,
          'min-w-0 flex-1 font-medium',
          done && draft === null && 'text-ink-muted line-through',
        )}
      />
      <button
        type="button"
        data-task-opener={task.id}
        aria-label={`「${title}」を開く`}
        onClick={() => {
          onOpen(task.id);
        }}
        className="inline-flex size-7 shrink-0 items-center justify-center rounded text-ink-muted opacity-0 group-hover/title:opacity-100 hover:bg-paper-sunken hover:text-ink focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <PanelRightOpen aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

export function StatusCell({ task, statuses }: { task: Task; statuses: readonly StatusDef[] }) {
  const repositories = useRepositories();
  const status = statuses.find((s) => s.id === task.statusId);
  return (
    <div className="flex items-center gap-1.5 pl-1.5">
      <span
        aria-hidden="true"
        className={cx('size-2 shrink-0 rounded-full', COLOR_STYLES[status?.color ?? 'gray'].dot)}
      />
      <select
        value={task.statusId}
        aria-label={`「${displayTitle(task)}」のステータス`}
        onChange={(event) => {
          saveTaskPatch(repositories, task.id, { statusId: event.target.value });
        }}
        className={cellControlClass}
      >
        {sortByOrder(statuses).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function PriorityCell({ task }: { task: Task }) {
  const repositories = useRepositories();
  return (
    <select
      value={task.priority ?? ''}
      aria-label={`「${displayTitle(task)}」の優先度`}
      onChange={(event) => {
        const value = event.target.value;
        saveTaskPatch(repositories, task.id, {
          priority: PRIORITIES.find((p) => p === value) ?? null,
        });
      }}
      className={cellControlClass}
    >
      <option value="">—</option>
      {PRIORITIES.map((p) => (
        <option key={p} value={p}>
          {PRIORITY_LABELS[p]}
        </option>
      ))}
    </select>
  );
}

export function ProjectCell({ task }: { task: Task }) {
  const repositories = useRepositories();
  return (
    <ProjectSelect
      value={task.projectId}
      label={`「${displayTitle(task)}」のプロジェクト`}
      noneLabel="—"
      onChange={(projectId) => {
        saveTaskPatch(repositories, task.id, { projectId });
      }}
      className={cellControlClass}
    />
  );
}

/** 期日・開始日：日付と、日付があれば時刻 */
export function DateCell({
  task,
  field,
  overdue = false,
}: {
  task: Task;
  field: 'due' | 'start';
  overdue?: boolean;
}) {
  const repositories = useRepositories();
  const date = field === 'due' ? task.dueDate : task.startDate;
  const time = field === 'due' ? task.dueTime : task.startTime;
  const label = `「${displayTitle(task)}」の${field === 'due' ? '期日' : '開始日'}`;

  function saveDate(value: string | null) {
    if (field === 'due') {
      saveTaskPatch(
        repositories,
        task.id,
        value === null ? { dueDate: null, dueTime: null } : { dueDate: value },
      );
    } else {
      saveTaskPatch(
        repositories,
        task.id,
        value === null ? { startDate: null, startTime: null } : { startDate: value },
      );
    }
  }

  function saveTime(value: string | null) {
    saveTaskPatch(
      repositories,
      task.id,
      field === 'due' ? { dueTime: value } : { startTime: value },
    );
  }

  return (
    <div className={cx('flex items-center gap-0.5', overdue && 'text-red-700')}>
      <input
        type="date"
        value={date ?? ''}
        aria-label={label}
        aria-invalid={overdue || undefined}
        onChange={(event) => {
          saveDate(event.target.value === '' ? null : event.target.value);
        }}
        className={cx(
          cellControlBase,
          'w-0 min-w-28 flex-1',
          overdue && 'font-medium text-red-700',
        )}
      />
      {date !== null && (
        <input
          type="time"
          value={time ?? ''}
          aria-label={`${label}の時刻`}
          onChange={(event) => {
            saveTime(event.target.value === '' ? null : event.target.value);
          }}
          // 狭い画面では時刻を隠す（詳細パネルで編集できる）
          className={cx(
            cellControlBase,
            'hidden w-24 shrink-0 @4xl:block',
            overdue && 'text-red-700',
          )}
        />
      )}
      {field === 'due' && <PostponeButton task={task} />}
      {overdue && <span className="sr-only">期限切れ</span>}
    </div>
  );
}

/** タグ：付いているタグを並べ、ボタンから付け外しする */
export function TagsCell({ task, tags }: { task: Task; tags: readonly Tag[] }) {
  const headingId = useId();
  const assigned = task.tagIds
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  return (
    <Popover.Root>
      <Popover.Trigger className="flex min-h-8 w-full flex-wrap items-center gap-1 rounded border border-ink/20 bg-paper-raised px-1.5 py-1 text-left hover:border-ink/40">
        {/* 見えているタグ名も読み上げ名に含める（WCAG 2.5.3） */}
        <span className="sr-only">
          {`「${displayTitle(task)}」のタグを編集${assigned.length > 0 ? '：' : ''}`}
        </span>
        {assigned.length === 0 ? (
          <Tags aria-hidden="true" className="size-4 text-ink-muted/50" />
        ) : (
          assigned.map((tag) => (
            <span
              key={tag.id}
              className={cx(
                'rounded px-1.5 py-0.5 text-xs font-medium',
                COLOR_STYLES[tag.color].chip,
              )}
            >
              {tag.name}
            </span>
          ))
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          aria-labelledby={headingId}
          className="z-30 w-72 rounded-lg bg-paper-raised p-3 shadow-xl ring-1 ring-line focus:outline-none"
        >
          <p id={headingId} className="mb-2 text-xs font-medium text-ink-muted">
            {`「${displayTitle(task)}」のタグ`}
          </p>
          <TagField task={task} tags={tags} labelId={headingId} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function TimestampCell({ value }: { value: string | null }) {
  return (
    <span className="px-1.5 text-xs whitespace-nowrap text-ink-muted tabular-nums">
      {value === null ? '—' : format(new Date(value), 'yyyy/MM/dd HH:mm')}
    </span>
  );
}
