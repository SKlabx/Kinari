import * as Dialog from '@radix-ui/react-dialog';
import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { isDomainError } from '../../domain/errors';

interface NameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialName: string;
  submitLabel: string;
  /** 保存する。失敗したら例外を投げる（ダイアログにエラーを表示する） */
  onSubmit: (name: string) => Promise<void>;
}

function NameForm({
  initialName,
  submitLabel,
  onSubmit,
}: Pick<NameDialogProps, 'initialName' | 'submitLabel' | 'onSubmit'>) {
  const inputId = useId();
  const errorId = useId();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const trimmed = name.trim();
    if (trimmed === '') {
      setError('名前を入力してください');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } catch (caught: unknown) {
      setError(
        isDomainError(caught) ? caught.message : '保存できませんでした。もう一度お試しください',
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
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="text-sm text-ink-muted">
          ビューの名前
        </label>
        <input
          id={inputId}
          value={name}
          autoFocus
          autoComplete="off"
          aria-invalid={error !== null}
          aria-describedby={error === null ? undefined : errorId}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          placeholder="例：今週やること"
          className="w-full rounded-md border border-line bg-paper-raised px-3 py-2 text-base text-ink"
        />
        {error !== null && (
          <p id={errorId} role="alert" className="text-sm text-red-800">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Dialog.Close asChild>
          <Button variant="ghost">キャンセル</Button>
        </Dialog.Close>
        <Button type="submit" variant="primary" disabled={saving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** ビューの名前を入力するダイアログ（保存・名前の変更） */
export function NameDialog({ open, onOpenChange, title, ...form }: NameDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <Dialog.Title className="mb-4 text-base font-medium text-ink">{title}</Dialog.Title>
          {open && <NameForm {...form} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
