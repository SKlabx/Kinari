import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { setPaletteOpen } from '../state/paletteStore';
import { Button } from './ui/Button';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

/** 各画面の見出し。右端に検索ボタン（コマンドパレットを開く）を置く。スマホでは上のバーにある */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h1 className="text-xl font-semibold tracking-wide text-ink">{title}</h1>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Button
          variant="ghost"
          aria-label="検索"
          title="検索（Ctrl + K）"
          aria-keyshortcuts="Control+K Meta+K"
          className="hidden px-2 md:inline-flex"
          onClick={() => {
            setPaletteOpen(true);
          }}
        >
          <Search aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </header>
  );
}
