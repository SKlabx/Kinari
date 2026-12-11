import {
  AlertCircle,
  CalendarRange,
  Keyboard,
  Layers,
  ListTodo,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { activeProjects, countOpenTasksByProject, nextProjectColor } from '../../domain/projects';
import type { Project } from '../../domain/types';
import { COLOR_STYLES } from '../../lib/colors';
import { cx } from '../../lib/cx';
import {
  SMART_VIEW_IDS,
  SMART_VIEW_LABELS,
  countSmartView,
  type SmartViewId,
} from '../../domain/smartViews';
import { useNow } from '../../state/clock';
import { useProjects, useStatuses, useTasks, useViews } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { ProjectDialog } from '../projects/ProjectDialog';
import { setPaletteOpen } from '../../state/paletteStore';
import { setShortcutsOpen } from '../../state/shortcutsStore';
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

/** サイドバーに出すプロジェクトの印：絵文字があれば絵文字、なければ色の丸 */
function ProjectMark({ project }: { project: Project }) {
  if (project.icon !== '') return <span className="text-sm leading-none">{project.icon}</span>;
  return (
    <span className="flex size-4 items-center justify-center">
      <span className={cx('size-2.5 rounded-full', COLOR_STYLES[project.color].dot)} />
    </span>
  );
}

/** プロジェクトの一覧（アーカイブしたものは設定画面から） */
function ProjectLinks({ onNavigate }: SidebarProps) {
  const projects = useProjects();
  const tasks = useTasks();
  const statuses = useStatuses();
  const repositories = useRepositories();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  const counts = useMemo(
    () =>
      tasks.status === 'ready' && statuses.status === 'ready'
        ? countOpenTasksByProject(tasks.data, statuses.data)
        : new Map<string, number>(),
    [tasks, statuses],
  );
  const all = projects.status === 'ready' ? projects.data : [];
  const list = activeProjects(all);

  return (
    <section aria-labelledby="sidebar-projects-heading">
      <div className="mb-1.5 flex items-center justify-between pr-1 pl-2.5">
        <h2
          id="sidebar-projects-heading"
          className="text-xs font-medium tracking-wider text-ink-muted"
        >
          プロジェクト
        </h2>
        <button
          type="button"
          aria-label="プロジェクトを追加"
          onClick={() => {
            setCreating(true);
          }}
          className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
      {projects.status === 'error' ? (
        <p className="px-2.5 py-1.5 text-xs text-red-800">プロジェクトを読み込めませんでした</p>
      ) : list.length === 0 ? (
        <p className="px-2.5 py-1.5 text-xs leading-relaxed text-ink-muted">
          {projects.status === 'loading' ? '読み込み中…' : 'プロジェクトはまだありません'}
        </p>
      ) : (
        <ul className="space-y-0.5">
          {list.map((project) => (
            <li key={project.id}>
              <SidebarLink
                to={`/projects/${project.id}`}
                icon={<ProjectMark project={project} />}
                onNavigate={onNavigate}
                count={counts.get(project.id) ?? 0}
              >
                {project.name}
              </SidebarLink>
            </li>
          ))}
        </ul>
      )}
      <ProjectDialog
        open={creating}
        onOpenChange={setCreating}
        title="プロジェクトを追加"
        initial={{ name: '', icon: '', color: nextProjectColor(all) }}
        submitLabel="追加する"
        onSubmit={async (input) => {
          const project = await repositories.projects.create(input);
          setCreating(false);
          showToast({ message: `プロジェクト「${project.name}」を追加しました` });
          onNavigate?.();
          void navigate(`/projects/${project.id}`);
        }}
      />
    </section>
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

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openQuickAdd();
          }}
          className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-muted transition-colors hover:bg-paper hover:text-ink"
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
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setPaletteOpen(true);
          }}
          className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-muted transition-colors hover:bg-paper hover:text-ink"
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="flex-1 text-left">検索・移動</span>
          <kbd
            aria-hidden="true"
            className="rounded border border-line bg-paper-raised px-1.5 font-sans text-[11px] text-ink-muted"
          >
            Ctrl K
          </kbd>
        </button>
      </div>

      <nav aria-label="メインメニュー" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        <ul className="space-y-0.5">
          <li>
            <SidebarLink to="/" end icon={<ListTodo />} onNavigate={onNavigate}>
              すべてのタスク
            </SidebarLink>
          </li>
          <SmartViewLinks onNavigate={onNavigate} />
        </ul>

        <ProjectLinks onNavigate={onNavigate} />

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
        <li>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              setShortcutsOpen(true);
            }}
            className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-muted transition-colors hover:bg-paper hover:text-ink"
          >
            <Keyboard aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex-1 text-left">ショートカット一覧</span>
            <kbd
              aria-hidden="true"
              className="rounded border border-line bg-paper-raised px-1.5 font-sans text-[11px] text-ink-muted"
            >
              ?
            </kbd>
          </button>
        </li>
      </ul>
    </div>
  );
}
