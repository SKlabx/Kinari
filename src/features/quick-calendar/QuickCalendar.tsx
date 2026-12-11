import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import {
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { calendarWeeks, shiftAnchor } from '../../domain/calendar';
import { dayAgenda, daysWithTasks } from '../../domain/quickCalendar';
import { isTaskDone } from '../../domain/task';
import type { DateOnly } from '../../domain/types';
import { cx } from '../../lib/cx';
import { parseDateOnly, toDateOnly } from '../../lib/date';
import { useNow } from '../../state/clock';
import { useStatuses, useTasks } from '../../state/liveData';
import { useTaskPanel } from '../../state/taskPanel';

/**
 * 右のクイックカレンダー。上に 1 週間の日付（前後の週へ移れる）、下に選んだ日の予定を時刻順に出す。
 * 予定を押すと詳細パネルが開く
 */
export function QuickCalendar() {
  const now = useNow();
  const today = toDateOnly(now);
  const [selected, setSelected] = useState<DateOnly>(today);
  const tasks = useTasks();
  const statuses = useStatuses();
  const { openTask } = useTaskPanel();

  const week = calendarWeeks(selected, 'week')[0] ?? [selected];
  const list = tasks.status === 'ready' ? tasks.data : [];
  const busy = daysWithTasks(list, week);
  const agenda = dayAgenda(list, selected);
  const statusList = statuses.status === 'ready' ? statuses.data : [];
  const selectedDate = parseDateOnly(selected);

  return (
    <section aria-labelledby="quick-calendar-heading" className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 id="quick-calendar-heading" className="text-base font-semibold text-ink">
            {format(selectedDate, 'yyyy年M月', { locale: ja })}
          </h2>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="前の週"
              onClick={() => {
                setSelected(shiftAnchor(selected, 'week', -1));
              }}
              className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelected(today);
              }}
              className="min-h-7 rounded-md px-2 text-xs text-ink-muted hover:bg-paper-sunken hover:text-ink"
            >
              今日
            </button>
            <button
              type="button"
              aria-label="次の週"
              onClick={() => {
                setSelected(shiftAnchor(selected, 'week', 1));
              }}
              className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
        <div role="group" aria-label="日付を選ぶ" className="grid grid-cols-7 gap-0.5 text-center">
          {week.map((day) => {
            const date = parseDateOnly(day);
            const isSelected = day === selected;
            const isToday = day === today;
            return (
              <button
                key={day}
                type="button"
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                aria-label={`${format(date, 'M月d日（E）', { locale: ja })}${busy.has(day) ? '・予定あり' : ''}`}
                onClick={() => {
                  setSelected(day);
                }}
                className={cx(
                  'flex flex-col items-center gap-1 rounded-lg py-1.5 text-ink hover:bg-paper-sunken',
                  isSelected && 'bg-paper-sunken ring-1 ring-line',
                )}
              >
                <span aria-hidden="true" className="text-[11px] text-ink-muted">
                  {format(date, 'E', { locale: ja })}
                </span>
                <span
                  aria-hidden="true"
                  className={cx(
                    'inline-flex size-7 items-center justify-center rounded-full text-sm',
                    isToday ? 'bg-ai font-semibold text-on-ai' : isSelected && 'font-semibold',
                  )}
                >
                  {format(date, 'd')}
                </span>
                <span
                  aria-hidden="true"
                  className={cx(
                    'size-1 rounded-full',
                    busy.has(day) ? 'bg-ink-muted' : 'bg-transparent',
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <h3 className="mb-3 text-base font-semibold text-ink">
          {selected === today
            ? '今日の予定'
            : `${format(selectedDate, 'M月d日（E）', { locale: ja })}の予定`}
        </h3>
        {agenda.length === 0 ? (
          <p className="text-sm text-ink-muted">予定はありません</p>
        ) : (
          <ul className="space-y-1">
            {agenda.map(({ task, time }) => {
              const done = isTaskDone(task, statusList);
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    data-task-opener={task.id}
                    onClick={() => {
                      openTask(task.id);
                    }}
                    className="flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-paper-sunken"
                  >
                    <span className="w-10 shrink-0 text-ink-muted tabular-nums">
                      {time ?? '終日'}
                    </span>
                    <span
                      className={cx(
                        'min-w-0 flex-1 break-words',
                        done ? 'text-ink-muted line-through' : 'text-ink',
                      )}
                    >
                      {task.title}
                      {done && <span className="sr-only">（完了）</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
