import * as Dialog from '@radix-ui/react-dialog';
import { ListIcon as Menu, PlusIcon as Plus, XIcon as X } from '@phosphor-icons/react';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/ui/States';
import { Toaster } from '../components/ui/Toaster';
import { CommandPalette } from '../features/command-palette/CommandPalette';
import { SearchField } from '../features/command-palette/SearchField';
import { usePaletteShortcut } from '../features/command-palette/usePaletteShortcut';
import { ShortcutsDialog } from '../features/shortcuts/ShortcutsDialog';
import { useShortcutsShortcut } from '../features/shortcuts/useShortcutsShortcut';
import { LogoMark, Sidebar } from '../features/sidebar/Sidebar';
import { QuickCalendar } from '../features/quick-calendar/QuickCalendar';
import { TaskDetailPanel } from '../features/tasks/detail/TaskDetailPanel';
import { QuickAddDialog } from '../features/tasks/QuickAddDialog';
import { LayoutSwitcher } from '../features/views/ViewControls';
import { useQuickAddShortcut } from '../features/tasks/useQuickAddShortcut';
import { useDisplayPrefs } from '../state/displayPrefs';
import { useApplyTheme } from '../state/themeStore';
import { openQuickAdd } from '../state/quickAddStore';
import { AppErrorBoundary } from './AppErrorBoundary';

function MobileHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-paper/95 px-2 py-2 backdrop-blur md:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" aria-label="メニューを開く" className="px-2">
            <Menu aria-hidden="true" className="size-4" />
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim md:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-paper-sunken shadow-xl focus:outline-none md:hidden"
          >
            <Dialog.Title className="sr-only">メニュー</Dialog.Title>
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                aria-label="メニューを閉じる"
                className="absolute top-3 right-3 px-2"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            </Dialog.Close>
            <Sidebar
              onNavigate={() => {
                setOpen(false);
              }}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <span className="flex flex-1 items-center gap-2 font-semibold text-ink">
        <LogoMark />
        TaskFlow
      </span>
      <Button
        variant="ghost"
        aria-label="新しいタスク"
        className="px-2"
        onClick={() => {
          openQuickAdd();
        }}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Button>
    </header>
  );
}

/** タスクの一覧を表示する画面か（すべてのタスク・期限切れ・プロジェクト） */
function showsTaskCollection(pathname: string): boolean {
  return pathname === '/' || pathname === '/overdue' || pathname.startsWith('/projects/');
}

/**
 * 表示形式（ボード・カレンダー・タイムライン・リスト）のタブと、検索窓。画面上部に固定し、どの画面でも使える。
 * 一覧のない画面（Inbox・設定など）で選ぶと、その形式で「すべてのタスク」を開く
 */
function LayoutBar() {
  const prefs = useDisplayPrefs();
  const location = useLocation();
  const navigate = useNavigate();
  const onCollection = showsTaskCollection(location.pathname);
  return (
    <div className="z-20 border-b border-line bg-paper/95 backdrop-blur md:sticky md:top-0">
      {/* タブは中央、検索窓は右端。スマホでは検索窓をタブの上に置く */}
      <div className="mx-auto flex w-full max-w-7xl flex-col-reverse gap-2 px-5 pt-2 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-4">
        <div aria-hidden="true" className="hidden md:block" />
        <div className="min-w-0">
          <LayoutSwitcher
            value={prefs.layout ?? 'table'}
            onChange={(layout) => {
              prefs.setLayout(layout);
              if (!onCollection) void navigate('/');
            }}
          />
        </div>
        <div className="md:flex md:justify-end md:pb-1">
          <SearchField />
        </div>
      </div>
    </div>
  );
}

/** 左サイドバー＋メイン領域。スマホではサイドバーをドロワーにする */
export function AppLayout() {
  const location = useLocation();
  useQuickAddShortcut();
  usePaletteShortcut();
  useShortcutsShortcut();
  useApplyTheme();
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        onClick={(event) => {
          // HashRouter の URL を書き換えずに、メイン領域へフォーカスを移す
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="sr-only z-50 rounded-md bg-ai px-3 py-2 text-sm text-on-ai focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        メインコンテンツへ移動
      </a>

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-paper-sunken md:block">
        <Sidebar />
      </aside>

      <MobileHeader />

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
        <LayoutBar />
        {/* 画面を移動したらエラー表示をリセットする */}
        <AppErrorBoundary
          key={location.pathname}
          fallback={(reset) => (
            <ErrorState
              title="この画面を表示できませんでした"
              description="一時的な問題の可能性があります。もう一度お試しください。"
              action={<Button onClick={reset}>もう一度表示する</Button>}
            />
          )}
        >
          <Outlet />
        </AppErrorBoundary>
      </main>

      {/* 右のクイックカレンダー。一覧の幅を確保するため、横幅 1440px 以上のときだけ出す */}
      <div className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto border-l border-line bg-paper px-5 py-6 min-[1440px]:block">
        <QuickCalendar />
      </div>

      <TaskDetailPanel />
      <QuickAddDialog />
      <CommandPalette />
      <ShortcutsDialog />
      <Toaster />
    </div>
  );
}
