import { AlertCircle, CalendarRange, Layers, ListTodo, Plus, Settings, Sun } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { cx } from '../../lib/cx';
import {
  SMART_VIEW_IDS,
  SMART_VIEW_LABELS,
  countSmartView,
  type SmartViewId,
} from '../../domain/smartViews';
import { useNow } from '../../state/clock';
import { useStatuses, useTasks, useViews } from '../../state/liveData';
import { openQuickAdd } from '../../state/quickAddStore';

interface SidebarProps {
  /** リンクを選んだとき（スマホではドロワーを閉じるのに使う） */
  onNavigate?: () => void;
}

function SidebarLink({
  to,
  icon,
  children,
  onNavigate,
  end,
  count,
  alert = false,
}: {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  onNavigate: (() => void) | undefined;
  end?: boolean;
  /** 右端に出す件数（0 なら出さない） */
  count?: number;
  /** 件数を目立たせる（期限切れなど） */
  alert?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          'flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
          isActive
            ? 'bg-ai-soft font-medium text-ai'
            : 'text-ink-muted hover:bg-paper hover:text-ink',
        )
      }
    >
      <span aria-hidden="true">{icon}</span>
      <span className="flex-1 truncate">{children}</span>
      {count !== undefined && count > 0 && (
        <span
          className={cx(
            'text-xs tabular-nums',
            alert ? 'font-medium text-red-700' : 'text-ink-muted',
          )}
        >
          <span className="sr-only">（未完了 </span>
          {count}
          <span className="sr-only"> 件）</span>
        </span>
      )}
    </NavLink>
  );
}

const SMART_VIEW_ICONS: Record<SmartViewId, ReactNode> = {
  today: <Sun />,
  week: <CalendarRange />,
  overdue: <AlertCircle />,
};

/** 「今日」「今週」「期限切れ」。未完了の件数を添える */
function SmartViewLinks({ onNavigate }: SidebarProps) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const now = useNow();
  const counts = useMemo(() => {
    if (tasks.status !== 'ready' || statuses.status !== 'ready') return null;
    const ctx = { statuses: statuses.data, tags: [], projects: [], now };
    return Object.fromEntries(
      SMART_VIEW_IDS.map((id) => [id, countSmartView(id, tasks.data, ctx)]),
    ) as Record<SmartViewId, number>;
  }, [tasks, statuses, now]);

  return (
    <>
      {SMART_VIEW_IDS.map((id) => (
        <li key={id}>
          <SidebarLink
            to={`/${id}`}
            icon={SMART_VIEW_ICONS[id]}
            onNavigate={onNavigate}
            count={counts?.[id]}
            alert={id === 'overdue'}
          >
            {SMART_VIEW_LABELS[id]}
          </SidebarLink>
        </li>
      ))}
    </>
  );
}

function SavedViews({ onNavigate }: SidebarProps) {
  const views = useViews();
  if (views.status === 'loading') {
    return <p className="px-2.5 py-1.5 text-xs text-ink-muted">読み込み中…</p>;
  }
  if (views.status === 'error') {
    return <p className="px-2.5 py-1.5 text-xs text-red-800">ビューを読み込めませんでした</p>;
  }
  if (views.data.length === 0) {
    return (
      <p className="px-2.5 py-1.5 text-xs leading-relaxed text-ink-muted">
        保存したビューはまだありません
      </p>
    );
  }
  return (
    <ul className="space-y-0.5">
      {views.data.map((view) => (
        <li key={view.id}>
          <SidebarLink to={`/views/${view.id}`} icon={<Layers />} onNavigate={onNavigate}>
            {view.name}
          </SidebarLink>
        </li>
      ))}
    </ul>
  );
}

/** サイドバーの中身（パソコンでは常に表示、スマホではドロワーの中に表示） */
export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <p className="px-2.5 text-lg font-semibold tracking-wide text-ink">Kinari</p>

      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          openQuickAdd();
        }}
        className="flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-muted transition-colors hover:bg-paper hover:text-ink"
      >
        <Plus aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1 text-left">新しいタスク</span>
        <kbd
          aria-hidden="true"
          className="rounded border border-line bg-paper-raised px-1.5 font-sans text-[11px] text-ink-muted"
        >
          Q
        </kbd>
      </button>

      <nav aria-label="メインメニュー" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        <ul className="space-y-0.5">
          <li>
            <SidebarLink to="/" end icon={<ListTodo />} onNavigate={onNavigate}>
              すべてのタスク
            </SidebarLink>
          </li>
          <SmartViewLinks onNavigate={onNavigate} />
        </ul>

        <section aria-labelledby="sidebar-views-heading">
          <h2
            id="sidebar-views-heading"
            className="mb-1.5 px-2.5 text-xs font-medium tracking-wider text-ink-muted"
          >
            ビュー
          </h2>
          <SavedViews onNavigate={onNavigate} />
        </section>
      </nav>

      <ul className="space-y-0.5 border-t border-line pt-4">
        <li>
          <SidebarLink to="/settings" icon={<Settings />} onNavigate={onNavigate}>
            設定
          </SidebarLink>
        </li>
      </ul>
    </div>
  );
}
