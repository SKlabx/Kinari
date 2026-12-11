import * as Popover from '@radix-ui/react-popover';
import {
  CalendarDotsIcon as CalendarDays,
  KanbanIcon as Columns3,
  SlidersHorizontalIcon as Columns3Cog,
  ChartBarHorizontalIcon as ChartGantt,
  ListBulletsIcon as List,
} from '@phosphor-icons/react';
import { useId } from 'react';
import { Button } from '../../components/ui/Button';
import {
  COLUMN_LABELS,
  REQUIRED_COLUMN,
  TABLE_COLUMNS,
  setColumnVisible,
  type TableColumn,
} from '../../domain/columns';
import { cx } from '../../lib/cx';
import type { TaskLayout } from '../../state/displayPrefsSchema';

const LAYOUTS: { value: TaskLayout; label: string; icon: typeof List }[] = [
  { value: 'board', label: 'ボード', icon: Columns3 },
  { value: 'calendar', label: 'カレンダー', icon: CalendarDays },
  { value: 'timeline', label: 'タイムライン', icon: ChartGantt },
  { value: 'table', label: 'リスト', icon: List },
];

/** 表示形式（ボード／カレンダー／タイムライン／リスト）の切り替え。画面上部のタブ */
export function LayoutSwitcher({
  value,
  onChange,
}: {
  value: TaskLayout;
  onChange: (layout: TaskLayout) => void;
}) {
  return (
    <div
      role="group"
      aria-label="表示形式"
      className="-mb-px flex w-full justify-[safe_center] gap-1 overflow-x-auto overflow-y-hidden"
    >
      {LAYOUTS.map(({ value: layout, label, icon: Icon }) => (
        <button
          key={layout}
          type="button"
          aria-pressed={value === layout}
          onClick={() => {
            onChange(layout);
          }}
          className={cx(
            '-mb-px inline-flex min-h-9 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm transition-colors',
            value === layout
              ? 'border-ai font-medium text-ink'
              : 'border-transparent text-ink-muted hover:border-line hover:text-ink',
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** リスト（表）に表示する列を選ぶメニュー */
export function ColumnsMenu({
  value,
  onChange,
}: {
  value: readonly TableColumn[];
  onChange: (columns: TableColumn[]) => void;
}) {
  const headingId = useId();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="secondary">
          <Columns3Cog aria-hidden="true" className="size-4" />
          表示する列
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          aria-labelledby={headingId}
          className="z-30 w-56 rounded-lg bg-paper-raised p-2 shadow-xl ring-1 ring-line focus:outline-none"
        >
          <p id={headingId} className="px-2 pt-1 pb-2 text-xs font-medium text-ink-muted">
            表示する列
          </p>
          <ul className="space-y-0.5">
            {TABLE_COLUMNS.map((column) => {
              const required = column === REQUIRED_COLUMN;
              return (
                <li key={column}>
                  <label
                    className={cx(
                      'flex min-h-8 items-center gap-2.5 rounded px-2 text-sm text-ink',
                      required ? 'opacity-60' : 'cursor-pointer hover:bg-paper-sunken',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={value.includes(column)}
                      disabled={required}
                      onChange={(event) => {
                        onChange(setColumnVisible(value, column, event.target.checked));
                      }}
                      className="size-4 accent-ai"
                    />
                    {COLUMN_LABELS[column]}
                    {required && <span className="ml-auto text-xs text-ink-muted">常に表示</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
