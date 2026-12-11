import { Check } from 'lucide-react';
import { useId } from 'react';
import type { TaskPatch } from '../../../domain/task';
import { taskColor } from '../../../domain/taskColor';
import { COLOR_TOKENS, type ColorToken, type Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';

const swatchClass =
  'relative inline-flex size-7 cursor-pointer items-center justify-center rounded-full ring-1 ring-ink/15 has-[:checked]:ring-2 has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ai';

/** カレンダー・タイムラインの帯の色を選ぶ（自動＝タスクごとに決まった色） */
export function ColorField({ task, onSave }: { task: Task; onSave: (patch: TaskPatch) => void }) {
  const labelId = useId();
  const name = useId();
  const auto = taskColor({ id: task.id, color: null });

  function option(value: ColorToken | null, label: string) {
    const checked = task.color === value;
    const color = value ?? auto;
    return (
      <label key={value ?? 'auto'} title={label} className={swatchClass}>
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={() => {
            onSave({ color: value });
          }}
          className="absolute inset-0 z-10 cursor-pointer appearance-none rounded-full"
        />
        <span className="sr-only">{label}</span>
        <span
          aria-hidden="true"
          className={cx('absolute inset-0.5 rounded-full', COLOR_STYLES[color].bar)}
        />
        {value === null && (
          <span aria-hidden="true" className="relative text-[10px] font-medium text-[#27272a]">
            自動
          </span>
        )}
        {checked && value !== null && (
          <Check aria-hidden="true" className="relative size-3.5 text-[#27272a]" />
        )}
      </label>
    );
  }

  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-start gap-2 py-1">
      <span id={labelId} className="pt-1.5 text-sm text-ink-muted">
        色
      </span>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-1.5 py-0.5">
        {option(null, '自動')}
        {COLOR_TOKENS.map((color) => option(color, COLOR_STYLES[color].label))}
      </div>
    </div>
  );
}
