import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertCircle,
  CalendarPlus,
  CalendarRange,
  FileText,
  FolderOpen,
  Keyboard,
  Layers,
  ListTodo,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import { activeProjects } from '../../domain/projects';
import { matchesTerms, searchTasks, searchTerms } from '../../domain/search';
import { isTaskDone } from '../../domain/task';
import type { Task } from '../../domain/types';
import { cx } from '../../lib/cx';
import { toDateOnly } from '../../lib/date';
import { useNow } from '../../state/clock';
import { useProjects, useStatuses, useTasks, useViews } from '../../state/liveData';
import { setPaletteOpen, usePaletteOpen } from '../../state/paletteStore';
import { setShortcutsOpen } from '../../state/shortcutsStore';
import { openQuickAdd } from '../../state/quickAddStore';
import { useTaskPanel } from '../../state/taskPanel';

type Section = '操作' | '移動' | 'タスク' | '最近更新したタスク';

interface PaletteItem {
  id: string;
  section: Section;
  label: string;
  /** 右側に小さく出す補足（メモの抜粋など） */
  detail?: string | null;
  /** 検索に使う別の言い方 */
  keywords?: string;
  icon: ReactNode;
  done?: boolean;
  run: () => void;
}

const SECTION_ORDER: Section[] = ['操作', '移動', 'タスク', '最近更新したタスク'];
const RECENT_COUNT = 5;

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

function PaletteBody({ onRun }: { onRun: (run: () => void) => void }) {
  const navigate = useNavigate();
  const { openTask } = useTaskPanel();
  const tasks = useTasks();
  const statuses = useStatuses();
  const projects = useProjects();
  const views = useViews();
  const now = useNow();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const commands = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => () => {
      void navigate(path);
    };
    const items: PaletteItem[] = [
      {
        id: 'new-task',
        section: '操作',
        label: '新しいタスク',
        keywords: 'add create 追加 ついか',
        icon: <Plus />,
        run: () => {
          openQuickAdd();
        },
      },
      {
        id: 'new-task-today',
        section: '操作',
        label: '今日が期日のタスクを追加',
        keywords: 'add today ついか きょう',
        icon: <CalendarPlus />,
        run: () => {
          openQuickAdd({ dueDate: toDateOnly(now) });
        },
      },
      {
        id: 'shortcuts',
        section: '操作',
        label: 'キーボードショートカットの一覧',
        keywords: 'keyboard shortcuts help きー しょーとかっと ヘルプ',
        icon: <Keyboard />,
        run: () => {
          setShortcutsOpen(true);
        },
      },
      {
        id: 'go-all',
        section: '移動',
        label: 'すべてのタスク',
        keywords: 'all',
        icon: <ListTodo />,
        run: go('/'),
      },
      {
        id: 'go-today',
        section: '移動',
        label: '今日',
        keywords: 'today きょう',
        icon: <Sun />,
        run: go('/today'),
      },
      {
        id: 'go-week',
        section: '移動',
        label: '今週',
        keywords: 'week こんしゅう',
        icon: <CalendarRange />,
        run: go('/week'),
      },
      {
        id: 'go-overdue',
        section: '移動',
        label: '期限切れ',
        keywords: 'overdue きげんぎれ',
        icon: <AlertCircle />,
        run: go('/overdue'),
      },
    ];
    if (projects.status === 'ready') {
      for (const project of activeProjects(projects.data)) {
        items.push({
          id: `project-${project.id}`,
          section: '移動',
          label: project.icon === '' ? project.name : `${project.icon} ${project.name}`,
          detail: 'プロジェクト',
          keywords: 'project ぷろじぇくと',
          icon: <FolderOpen />,
          run: go(`/projects/${project.id}`),
        });
      }
    }
    if (views.status === 'ready') {
      for (const view of views.data) {
        items.push({
          id: `view-${view.id}`,
          section: '移動',
          label: view.name,
          detail: 'ビュー',
          keywords: 'view びゅー',
          icon: <Layers />,
          run: go(`/views/${view.id}`),
        });
      }
    }
    items.push({
      id: 'go-settings',
      section: '移動',
      label: '設定',
      keywords: 'settings せってい ステータス タグ バックアップ ゴミ箱',
      icon: <Settings />,
      run: go('/settings'),
    });
    return items;
  }, [navigate, now, projects, views]);

  const items = useMemo<PaletteItem[]>(() => {
    const terms = searchTerms(query);
    const doneOf = (task: Task) =>
      statuses.status === 'ready' ? isTaskDone(task, statuses.data) : false;
    const taskItem = (section: Section, task: Task, detail: string | null): PaletteItem => ({
      id: `task-${task.id}`,
      section,
      label: displayTitle(task),
      detail,
      icon: <FileText />,
      done: doneOf(task),
      run: () => {
        openTask(task.id);
      },
    });
    const all = tasks.status === 'ready' ? tasks.data : [];

    if (terms.length === 0) {
      const recent = [...all]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, RECENT_COUNT)
        .map((task) => taskItem('最近更新したタスク', task, null));
      return [...commands, ...recent];
    }
    const matched = commands.filter((item) =>
      matchesTerms(`${item.label} ${item.keywords ?? ''}`, terms),
    );
    const found = searchTasks(all, query).map((hit) => taskItem('タスク', hit.task, hit.snippet));
    return [...matched, ...found];
  }, [commands, query, tasks, statuses, openTask]);

  const activeIndex = Math.min(active, Math.max(items.length - 1, 0));
  const activeItem = items[activeIndex];
  const optionId = (index: number) => `${listId}-option-${String(index)}`;

  // 選んでいる項目が見えるようにスクロールする
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, items]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (items.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((activeIndex + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((activeIndex - 1 + items.length) % items.length);
    } else if (event.key === 'Home' && event.ctrlKey) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End' && event.ctrlKey) {
      event.preventDefault();
      setActive(items.length - 1);
    } else if (event.key === 'Enter' && activeItem) {
      event.preventDefault();
      onRun(activeItem.run);
    }
  }

  const sections = SECTION_ORDER.map((section) => ({
    section,
    entries: items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.section === section),
  })).filter(({ entries }) => entries.length > 0);

  return (
    <>
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Search aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        <input
          role="combobox"
          aria-label="タスクを検索、または移動・操作を選ぶ"
          aria-expanded={sections.length > 0}
          aria-controls={sections.length > 0 ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? optionId(activeIndex) : undefined}
          value={query}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          placeholder="タスクを検索、または移動・操作を入力…"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none"
        />
      </div>
      {sections.length === 0 ? (
        <p role="status" className="px-3 py-8 text-center text-sm text-ink-muted">
          見つかりませんでした
        </p>
      ) : (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="候補"
          className="max-h-[min(24rem,60vh)] overflow-y-auto p-2"
        >
          {sections.map(({ section, entries }) => (
            <div key={section} role="group" aria-labelledby={`${listId}-${section}`}>
              <div
                id={`${listId}-${section}`}
                role="presentation"
                className="px-3 pt-2 pb-1 text-xs font-medium tracking-wider text-ink-muted"
              >
                {section}
              </div>
              {entries.map(({ item, index }) => (
                <div
                  key={item.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseMove={() => {
                    if (index !== activeIndex) setActive(index);
                  }}
                  onMouseDown={(event) => {
                    // 入力欄のフォーカスを外さない
                    event.preventDefault();
                  }}
                  onClick={() => {
                    onRun(item.run);
                  }}
                  className={cx(
                    'flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-3 py-1.5 text-sm text-ink',
                    index === activeIndex && 'bg-ai-soft',
                  )}
                >
                  <span aria-hidden="true" className="text-ink-muted [&_svg]:size-4">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cx('block truncate', item.done && 'text-ink-muted line-through')}
                    >
                      {item.label}
                    </span>
                    {item.detail && item.section !== '移動' && (
                      <span className="block truncate text-xs text-ink-muted">{item.detail}</span>
                    )}
                  </span>
                  {item.detail && item.section === '移動' && (
                    <span className="shrink-0 text-xs text-ink-muted">{item.detail}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <p className="border-t border-line px-4 py-2 text-xs text-ink-muted">
        ↑↓ で選ぶ・Enter で決定・Esc で閉じる
      </p>
    </>
  );
}

/** Ctrl / Cmd + K で開く、検索と移動・操作のパレット */
export function CommandPalette() {
  const open = usePaletteOpen();
  // 項目を選んで閉じたときは、元の場所へフォーカスを戻さない（開いた先へ移すため）
  const ranRef = useRef(false);

  function run(action: () => void) {
    ranRef.current = true;
    setPaletteOpen(false);
    // ダイアログが閉じ終わってから実行する（ほかのダイアログやパネルを開く操作があるため）
    window.setTimeout(action, 0);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setPaletteOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (ranRef.current) {
              event.preventDefault();
              ranRef.current = false;
            }
          }}
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl bg-paper shadow-2xl ring-1 ring-line focus:outline-none"
        >
          <Dialog.Title className="sr-only">コマンドパレット</Dialog.Title>
          {open && <PaletteBody onRun={run} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
