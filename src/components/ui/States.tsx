import {
  WarningCircleIcon as AlertCircle,
  CircleNotchIcon as LoaderCircle,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';

interface LoadingStateProps {
  label?: string;
}

/** 読み込み中の表示。スクリーンリーダーにも読み上げられる */
export function LoadingState({ label = '読み込み中…' }: LoadingStateProps) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-16 text-sm text-ink-muted"
    >
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
      <span>{label}</span>
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** エラーの表示。何が起きたかと、次にできることを伝える */
export function ErrorState({ title, description, action }: ErrorStateProps) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <AlertCircle aria-hidden="true" className="size-8 text-red-700" />
      <p className="mt-4 font-medium text-ink">{title}</p>
      {description && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/** データがまだないときの表示。次に何をすればよいかを示す */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      {icon && (
        <div aria-hidden="true" className="text-ink-muted/70 [&_svg]:size-10">
          {icon}
        </div>
      )}
      <p className="mt-4 font-medium text-ink">{title}</p>
      {description && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
