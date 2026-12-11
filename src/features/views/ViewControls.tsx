import * as Popover from '@radix-ui/react-popover';
import { CalendarDays, Columns3, Columns3Cog, List, Table2 } from 'lucide-react';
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

const LAYOUTS: { value: TaskLayout; label: string; icon: typeof Table2 }[] = [
  { value: 'table', label: 'テーブル', icon: Table2 },
  { value: 'board', label: 'ボード', icon: Columns3 },
  { value: 'list', label: 'リスト', icon: List },
  { value: 'calendar', label: 'カレンダー', icon: CalendarDays },
];

/** 表示形式（テーブル／ボード／リスト／カレンダー）の切り替え */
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
      className="flex gap-0.5 rounded-md bg-paper-sunken p-0.5"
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
            'inline-flex min-h-8 items-center gap-1.5 rounded px-2.5 text-xs transition-colors',
            value === layout
              ? 'bg-paper-raised text-ink shadow-sm ring-1 ring-line'
              : 'text-ink-muted hover:text-ink',
          )}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** テーブルに表示する列を選ぶメニュー */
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
