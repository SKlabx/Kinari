import {
  ArrowDownIcon as ArrowDown,
  ArrowUpIcon as ArrowUp,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '@phosphor-icons/react';
import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import type { StatusPatch } from '../../data/repositories';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { orderForStep } from '../../domain/order';
import { nextTagColor } from '../../domain/tags';
import { defaultStatusId } from '../../domain/task';
import type { StatusCategory, StatusDef, Task } from '../../domain/types';
import { useStatuses, useTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';
import { ColorSelect, NameField } from './SettingsFields';

const CATEGORY_LABELS: Record<StatusCategory, string> = {
  todo: '未着手',
  in_progress: '進行中',
  done: '完了',
  on_hold: '保留',
};
const CATEGORIES = Object.keys(CATEGORY_LABELS) as StatusCategory[];

function isCategory(value: string): value is StatusCategory {
  return Object.hasOwn(CATEGORY_LABELS, value);
}

function countByStatus(tasks: readonly Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) counts.set(task.statusId, (counts.get(task.statusId) ?? 0) + 1);
  return counts;
}

interface DeleteStatusDialogProps {
  target: StatusDef | null;
  statuses: readonly StatusDef[];
  taskCount: number;
  onClose: () => void;
}

/** 削除するステータスのタスクを、どのステータスへ移すかを選んでから削除する */
function DeleteStatusDialog({ target, statuses, taskCount, onClose }: DeleteStatusDialogProps) {
  const repositories = useRepositories();
  const selectId = useId();
  const others = statuses.filter((status) => status.id !== target?.id);
  const [replacementId, setReplacementId] = useState('');
  const chosen =
    others.find((status) => status.id === replacementId)?.id ??
    (others.length > 0 ? defaultStatusId(others) : '');

  return (
    <ConfirmDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          setReplacementId('');
          onClose();
        }
      }}
      title={`ステータス「${target?.name ?? ''}」を削除`}
      description={
        taskCount > 0
          ? `このステータスのタスク ${String(taskCount)} 件を、別のステータスに移してから削除します。`
          : 'このステータスのタスクはありません。'
      }
      confirmLabel="削除する"
      danger
      onConfirm={async () => {
        if (!target) return;
        await repositories.statuses.remove(target.id, chosen);
        showToast({ message: `ステータス「${target.name}」を削除しました` });
      }}
    >
      <div className="flex items-center gap-2 text-sm">
        <label htmlFor={selectId} className="text-ink-muted">
          移し先
        </label>
        <select
          id={selectId}
          value={chosen}
          onChange={(event) => {
            setReplacementId(event.target.value);
          }}
          className="min-h-9 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
        >
          {others.map((status) => (
            <option key={status.id} value={status.id}>
              {status.name}
            </option>
          ))}
        </select>
      </div>
    </ConfirmDialog>
  );
}

function AddStatusForm({ statuses }: { statuses: readonly StatusDef[] }) {
  const repositories = useRepositories();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<StatusCategory>('in_progress');

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === '') return;
    repositories.statuses
      .create({ name, category, color: nextTagColor(statuses) })
      .then(() => {
        setName('');
      })
      .catch((error: unknown) => {
        reportActionError(error, 'ステータスを追加できませんでした。もう一度お試しください');
      });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-center gap-2">
      <input
        aria-label="新しいステータスの名前"
        placeholder="新しいステータス"
        value={name}
        autoComplete="off"
        onChange={(event) => {
          setName(event.target.value);
        }}
        className="min-h-9 w-48 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
      />
      <select
        aria-label="新しいステータスの種類"
        value={category}
        onChange={(event) => {
          if (isCategory(event.target.value)) setCategory(event.target.value);
        }}
        className="min-h-9 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
      >
        {CATEGORIES.map((value) => (
          <option key={value} value={value}>
            種類：{CATEGORY_LABELS[value]}
          </option>
        ))}
      </select>
      <Button type="submit" disabled={name.trim() === ''}>
        <Plus aria-hidden="true" className="size-4" />
        ステータスを追加
      </Button>
    </form>
  );
}

/** ステータスの追加・名前と色と種類の変更・並べ替え・削除 */
export function StatusSettings() {
  const repositories = useRepositories();
  const statuses = useStatuses();
  const tasks = useTasks();
  const [deleting, setDeleting] = useState<StatusDef | null>(null);

  if (statuses.status === 'loading') return <LoadingState />;
  if (statuses.status === 'error') return <ErrorState title="ステータスを読み込めませんでした" />;

  const list = statuses.data;
  const counts = countByStatus(tasks.status === 'ready' ? tasks.data : []);

  function update(status: StatusDef, patch: StatusPatch) {
    return repositories.statuses.update(status.id, patch);
  }

  function save(status: StatusDef, patch: StatusPatch) {
    update(status, patch).catch((error: unknown) => {
      reportActionError(error, 'ステータスを変更できませんでした。もう一度お試しください');
    });
  }

  function move(index: number, step: -1 | 1) {
    const status = list[index];
    const order = orderForStep(list, index, step);
    if (status && order !== null) save(status, { order });
  }

  return (
    <div>
      <p className="mb-3 text-xs text-ink-muted">
        種類はチェックボックスや「期限切れ」の判定に使います。種類が「完了」のステータスは最低 1
        つ必要です。
      </p>
      <ul aria-label="ステータス" className="divide-y divide-line border-y border-line">
        {list.map((status, index) => (
          <li key={status.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
            <span className="flex">
              <Button
                variant="ghost"
                className="px-2"
                aria-label={`「${status.name}」を上へ`}
                disabled={index === 0}
                onClick={() => {
                  move(index, -1);
                }}
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </Button>
              <Button
                variant="ghost"
                className="px-2"
                aria-label={`「${status.name}」を下へ`}
                disabled={index === list.length - 1}
                onClick={() => {
                  move(index, 1);
                }}
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </Button>
            </span>
            <span className="min-w-32 flex-1">
              <NameField
                key={status.name}
                value={status.name}
                label={`「${status.name}」の名前`}
                onSave={(name) => update(status, { name })}
              />
            </span>
            <ColorSelect
              value={status.color}
              label={`「${status.name}」の色`}
              onChange={(color) => {
                save(status, { color });
              }}
            />
            <select
              aria-label={`「${status.name}」の種類`}
              value={status.category}
              onChange={(event) => {
                if (isCategory(event.target.value)) save(status, { category: event.target.value });
              }}
              className="min-h-9 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
            >
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  種類：{CATEGORY_LABELS[value]}
                </option>
              ))}
            </select>
            <span className="w-14 text-right text-xs text-ink-muted">
              {String(counts.get(status.id) ?? 0)} 件
            </span>
            <Button
              variant="ghost"
              className="px-2 hover:text-red-700"
              aria-label={`「${status.name}」を削除`}
              disabled={list.length <= 1}
              onClick={() => {
                setDeleting(status);
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
      <AddStatusForm statuses={list} />
      <DeleteStatusDialog
        target={deleting}
        statuses={list}
        taskCount={deleting ? (counts.get(deleting.id) ?? 0) : 0}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </div>
  );
}
