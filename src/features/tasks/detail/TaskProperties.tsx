import { format } from 'date-fns';
import { useId, type ReactNode } from 'react';
import type { TaskPatch } from '../../../domain/task';
import { sortByOrder } from '../../../domain/order';
import { PRIORITIES, type StatusDef, type Tag, type Task } from '../../../domain/types';
import { useRepositories } from '../../../state/repositoriesContext';
import { ProjectSelect } from '../../projects/ProjectSelect';
import { PRIORITY_LABELS } from '../labels';
import { PostponeButton } from '../PostponeButton';
import { saveTaskPatch } from '../taskActions';
import { ColorField } from './ColorField';
import { RecurrenceField } from './RecurrenceField';
import { TagField } from './TagField';

interface TaskPropertiesProps {
  task: Task;
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
}

const controlClass =
  'min-h-8 rounded-md border border-ink/20 bg-paper-raised px-2 text-sm text-ink hover:border-ink/40 focus:border-ai disabled:opacity-40';

function PropertyRow({
  label,
  labelId,
  htmlFor,
  children,
}: {
  label: string;
  labelId?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-start gap-2 py-1">
      <label id={labelId} htmlFor={htmlFor} className="pt-1.5 text-sm text-ink-muted">
        {label}
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function DateTimeInputs({
  label,
  date,
  time,
  onDateChange,
  onTimeChange,
  action,
}: {
  label: string;
  /** 日付の横に置くボタン（期日の「+1」など） */
  action?: ReactNode;
  date: string | null;
  time: string | null;
  onDateChange: (value: string | null) => void;
  onTimeChange: (value: string | null) => void;
}) {
  const dateId = useId();
  return (
    <PropertyRow label={label} htmlFor={dateId}>
      <div className="flex flex-wrap items-center gap-1">
        <input
          id={dateId}
          type="date"
          value={date ?? ''}
          onChange={(event) => {
            onDateChange(event.target.value === '' ? null : event.target.value);
          }}
          className={controlClass}
        />
        <input
          type="time"
          aria-label={`${label}の時刻`}
          value={time ?? ''}
          disabled={date === null}
          onChange={(event) => {
            onTimeChange(event.target.value === '' ? null : event.target.value);
          }}
          className={controlClass}
        />
        {action}
      </div>
    </PropertyRow>
  );
}

function formatTimestamp(value: string): string {
  return format(new Date(value), 'yyyy年M月d日 HH:mm');
}

/** ステータス・優先度・日付・タグなど、タスクの項目の編集欄 */
export function TaskProperties({ task, statuses, tags }: TaskPropertiesProps) {
  const repositories = useRepositories();
  const statusId = useId();
  const priorityId = useId();
  const tagLabelId = useId();
  const projectId = useId();

  function save(patch: TaskPatch) {
    saveTaskPatch(repositories, task.id, patch);
  }

  return (
    <div className="divide-y divide-line/60">
      <div className="pb-2">
        <PropertyRow label="ステータス" htmlFor={statusId}>
          <select
            id={statusId}
            value={task.statusId}
            onChange={(event) => {
              save({ statusId: event.target.value });
            }}
            className={controlClass}
          >
            {sortByOrder(statuses).map((status) => (
              <option key={status.id} value={status.id}>
                {status.name}
              </option>
            ))}
          </select>
        </PropertyRow>

        <PropertyRow label="優先度" htmlFor={priorityId}>
          <select
            id={priorityId}
            value={task.priority ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              save({ priority: PRIORITIES.find((p) => p === value) ?? null });
            }}
            className={controlClass}
          >
            <option value="">なし</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </PropertyRow>

        <DateTimeInputs
          label="開始日"
          date={task.startDate}
          time={task.startTime}
          onDateChange={(startDate) => {
            save(startDate === null ? { startDate, startTime: null } : { startDate });
          }}
          onTimeChange={(startTime) => {
            save({ startTime });
          }}
        />
        <DateTimeInputs
          label="期日"
          date={task.dueDate}
          time={task.dueTime}
          action={<PostponeButton task={task} className="min-h-9 min-w-9" />}
          onDateChange={(dueDate) => {
            save(dueDate === null ? { dueDate, dueTime: null } : { dueDate });
          }}
          onTimeChange={(dueTime) => {
            save({ dueTime });
          }}
        />

        <RecurrenceField task={task} onSave={save} />

        <ColorField task={task} onSave={save} />

        <PropertyRow label="プロジェクト" htmlFor={projectId}>
          <ProjectSelect
            id={projectId}
            value={task.projectId}
            onChange={(next) => {
              save({ projectId: next });
            }}
            className={controlClass}
          />
        </PropertyRow>

        <PropertyRow label="タグ" labelId={tagLabelId}>
          <TagField task={task} tags={tags} labelId={tagLabelId} />
        </PropertyRow>
      </div>

      <dl className="grid grid-cols-[6.5rem_1fr] gap-x-2 gap-y-1 pt-3 text-xs text-ink-muted">
        <dt>作成</dt>
        <dd>{formatTimestamp(task.createdAt)}</dd>
        <dt>更新</dt>
        <dd>{formatTimestamp(task.updatedAt)}</dd>
        {task.completedAt !== null && (
          <>
            <dt>完了</dt>
            <dd>{formatTimestamp(task.completedAt)}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
