import * as Dialog from '@radix-ui/react-dialog';
import { useState, type ReactNode } from 'react';
import { isDomainError } from '../../domain/errors';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** 元に戻せない操作なら true（ボタンを赤くする） */
  danger?: boolean;
  /** 実行する。失敗したら例外を投げる（ダイアログにエラーを表示する） */
  onConfirm: () => Promise<void>;
  /** 説明の下に置く入力欄など */
  children?: ReactNode;
}

function ConfirmBody({
  description,
  confirmLabel,
  danger = false,
  onConfirm,
  onOpenChange,
  children,
}: Omit<ConfirmDialogProps, 'open' | 'title'>) {
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  async function confirm() {
    setRunning(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (caught: unknown) {
      console.error(caught);
      setError(
        isDomainError(caught) ? caught.message : '実行できませんでした。もう一度お試しください',
      );
      setRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <Dialog.Description asChild>
        <div className="text-sm text-ink-muted">{description}</div>
      </Dialog.Description>
      {children}
      {error !== null && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Dialog.Close asChild>
          <Button variant="ghost">キャンセル</Button>
        </Dialog.Close>
        <Button
          variant="primary"
          className={danger ? 'bg-red-700 hover:bg-red-700/90' : undefined}
          disabled={running}
          onClick={() => {
            void confirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

/** 実行してよいかを確かめるダイアログ。元に戻せない操作の前に出す */
export function ConfirmDialog({ open, title, ...body }: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={body.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <Dialog.Content
          role="alertdialog"
          className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <Dialog.Title className="mb-3 text-base font-medium text-ink">{title}</Dialog.Title>
          {open && <ConfirmBody {...body} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
