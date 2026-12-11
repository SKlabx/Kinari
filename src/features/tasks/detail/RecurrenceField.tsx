import { useId, useState } from 'react';
import {
  MAX_RECURRENCE_INTERVAL,
  WEEKDAY_LABELS,
  describeRecurrence,
  nextDueDate,
  presetOf,
  presetRecurrence,
  shortDateLabel,
  type RecurrencePreset,
} from '../../../domain/recurrence';
import type { TaskPatch } from '../../../domain/task';
import type { Recurrence, Task, Weekday } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { toDateOnly } from '../../../lib/date';
import { useNow } from '../../../state/clock';

const controlClass =
  'min-h-8 rounded-md border border-transparent bg-transparent px-2 text-sm text-ink hover:border-line focus:border-line focus:bg-paper-raised disabled:opacity-40';

const PRESETS: RecurrencePreset[] = [
  'daily',
  'weekdays',
  'weekly',
  'monthlyDay',
  'monthlyWeekday',
  'yearly',
];

const UNITS: Record<Recurrence['frequency'], string> = {
  daily: '日',
  weekly: '週',
  monthly: 'か月',
  yearly: '年',
};

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** 選択肢の名前（期日から具体的に：「毎月 第2火曜日」など） */
function presetLabel(preset: RecurrencePreset, dueDate: string): string {
  return describeRecurrence(presetRecurrence(preset, dueDate));
}

function IntervalInput({
  rule,
  onChange,
}: {
  rule: Recurrence;
  onChange: (interval: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(String(rule.interval));
  const commit = () => {
    const value = Number(draft);
    if (Number.isInteger(value) && value >= 1 && value <= MAX_RECURRENCE_INTERVAL) {
      if (value !== rule.interval) onChange(value);
    } else {
      setDraft(String(rule.interval));
    }
  };
  return (
    <div className="flex items-center gap-1 text-sm text-ink-muted">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_RECURRENCE_INTERVAL}
        value={draft}
        aria-label="間隔"
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
        }}
        className={cx(controlClass, 'w-16 border-line')}
      />
      <span>{UNITS[rule.frequency]}ごと</span>
    </div>
  );
}

/** 詳細パネルの「繰り返し」。期日がないときは設定できない */
export function RecurrenceField({
  task,
  onSave,
}: {
  task: Task;
  onSave: (patch: TaskPatch) => void;
}) {
  const selectId = useId();
  const now = useNow();
  const rule = task.recurrence;
  const dueDate = task.dueDate;
  const preset = rule === null ? '' : presetOf(rule);

  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-start gap-2 py-1">
      <label htmlFor={selectId} className="pt-1.5 text-sm text-ink-muted">
        繰り返し
      </label>
      <div className="min-w-0 space-y-1.5">
        <select
          id={selectId}
          value={preset}
          disabled={dueDate === null}
          aria-describedby={dueDate === null ? `${selectId}-hint` : undefined}
          onChange={(event) => {
            const value = PRESETS.find((p) => p === event.target.value);
            if (dueDate === null) return;
            onSave({ recurrence: value ? presetRecurrence(value, dueDate) : null });
          }}
          className={controlClass}
        >
          <option value="">しない</option>
          {dueDate !== null &&
            PRESETS.map((p) => (
              <option key={p} value={p}>
                {presetLabel(p, dueDate)}
              </option>
            ))}
        </select>
        {dueDate === null && (
          <p id={`${selectId}-hint`} className="px-2 text-xs text-ink-muted">
            期日を入れると設定できます
          </p>
        )}

        {rule !== null && dueDate !== null && (
          <div className="space-y-2 rounded-md bg-paper-sunken px-2 py-2">
            {preset !== 'weekdays' && (
              <IntervalInput
                key={`${rule.frequency}-${String(rule.interval)}`}
                rule={rule}
                onChange={(interval) => {
                  onSave({ recurrence: { ...rule, interval } });
                }}
              />
            )}
            {rule.frequency === 'weekly' && preset !== 'weekdays' && (
              <div role="group" aria-label="曜日" className="flex flex-wrap gap-1">
                {WEEKDAYS.map((weekday) => {
                  const pressed = rule.weekdays.includes(weekday);
                  return (
                    <button
                      key={weekday}
                      type="button"
                      aria-pressed={pressed}
                      aria-label={`${WEEKDAY_LABELS[weekday]}曜日`}
                      disabled={pressed && rule.weekdays.length === 1}
                      onClick={() => {
                        const weekdays = pressed
                          ? rule.weekdays.filter((d) => d !== weekday)
                          : [...rule.weekdays, weekday];
                        onSave({ recurrence: { ...rule, weekdays } });
                      }}
                      className={cx(
                        'size-8 rounded-full text-xs ring-1 transition-colors disabled:cursor-not-allowed',
                        pressed
                          ? 'bg-ai text-on-ai ring-ai'
                          : 'text-ink-muted ring-line hover:text-ink',
                      )}
                    >
                      {WEEKDAY_LABELS[weekday]}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-ink-muted">
              {describeRecurrence(rule)}。完了にすると、次回分（
              {shortDateLabel(nextDueDate(rule, dueDate, toDateOnly(now)))}）を作ります
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
