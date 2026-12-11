import * as Dialog from '@radix-ui/react-dialog';
import { XIcon as X } from '@phosphor-icons/react';
import { useId, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { isDomainError } from '../../domain/errors';
import { PRIORITIES, type Priority } from '../../domain/types';
import { useRepositories } from '../../state/repositoriesContext';
import {
  setQuickAddOpen,
  useQuickAddDueDate,
  useQuickAddOpen,
  useQuickAddProjectId,
} from '../../state/quickAddStore';
import { ProjectSelect } from '../projects/ProjectSelect';
import { showToast } from '../../state/toastStore';
import { PRIORITY_LABELS } from './labels';

const fieldClass =
  'min-h-9 w-full rounded-md border border-line bg-paper-raised px-2.5 text-sm text-ink disabled:opacity-50';

function QuickAddForm() {
  const { tasks } = useRepositories();
  const titleId = useId();
  const errorId = useId();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(useQuickAddDueDate() ?? '');
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [projectId, setProjectId] = useState(useQuickAddProjectId());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const trimmed = title.trim();
    if (trimmed === '') {
      setError('タイトルを入力してください');
      return;
    }
    setSaving(true);
    try {
      await tasks.create({
        title: trimmed,
        dueDate: dueDate === '' ? null : dueDate,
        dueTime: dueDate === '' || dueTime === '' ? null : dueTime,
        priority: priority === '' ? null : priority,
        projectId,
        // 優先度を決めずに追加したものは、あとで仕分けるために Inbox に入れる
        inbox: priority === '',
      });
      setQuickAddOpen(false);
      showToast({ message: `「${trimmed}」を追加しました` });
    } catch (caught: unknown) {
      setError(
        isDomainError(caught) ? caught.message : '追加できませんでした。もう一度お試しください',
      );
      setSaving(false);
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor={titleId} className="sr-only">
          タイトル
        </label>
        <input
          id={titleId}
          data-autofocus
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setError(null);
          }}
          placeholder="例：請求書を送る"
          autoComplete="off"
          aria-invalid={error !== null}
          aria-describedby={error === null ? undefined : errorId}
          className="w-full rounded-md border border-line bg-paper-raised px-3 py-2.5 text-base text-ink placeholder:text-ink-muted/70"
        />
        {error !== null && (
          <p id={errorId} role="alert" className="mt-1.5 text-sm text-red-800">
            {error}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs text-ink-muted">
          <span>期日</span>
          <input
            type="date"
            value={dueDate}
            onChange={(event) => {
              setDueDate(event.target.value);
            }}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-xs text-ink-muted">
          <span>時刻（任意）</span>
          <input
            type="time"
            value={dueTime}
            disabled={dueDate === ''}
            onChange={(event) => {
              setDueTime(event.target.value);
            }}
            className={fieldClass}
          />
        </label>
        <label className="col-span-2 space-y-1 text-xs text-ink-muted sm:col-span-1">
          <span>優先度</span>
          <select
            value={priority}
            onChange={(event) => {
              const value = event.target.value;
              setPriority(PRIORITIES.find((p) => p === value) ?? '');
            }}
            className={fieldClass}
          >
            <option value="">なし</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 space-y-1 text-xs text-ink-muted sm:col-span-3">
          <span>プロジェクト</span>
          <ProjectSelect value={projectId} onChange={setProjectId} className={fieldClass} />
        </label>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Dialog.Close asChild>
          <Button variant="ghost">キャンセル</Button>
        </Dialog.Close>
        <Button type="submit" variant="primary" disabled={saving}>
          追加する
        </Button>
      </div>
    </form>
  );
}

/** どの画面からでも開けるタスクの追加ダイアログ（Q キー・＋ボタン） */
export function QuickAddDialog() {
  const open = useQuickAddOpen();
  const contentRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={setQuickAddOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          ref={contentRef}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // 開いたらすぐにタイトルを打てるよう、閉じるボタンではなくタイトル欄にフォーカスする
            const titleInput =
              contentRef.current?.querySelector<HTMLInputElement>('input[data-autofocus]');
            if (titleInput) {
              event.preventDefault();
              titleInput.focus();
            }
          }}
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-base font-medium text-ink">タスクを追加</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" aria-label="閉じる" className="px-2">
                <X aria-hidden="true" className="size-4" />
              </Button>
            </Dialog.Close>
          </div>
          <QuickAddForm />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
