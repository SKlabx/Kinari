import { useRef, useState } from 'react';
import { COLOR_TOKENS, type ColorToken } from '../../domain/types';
import { COLOR_STYLES } from '../../lib/colors';
import { cx } from '../../lib/cx';
import { reportActionError } from '../tasks/taskActions';

interface NameFieldProps {
  value: string;
  label: string;
  /** 保存する。失敗したら例外を投げる（元の名前に戻し、トーストで知らせる） */
  onSave: (name: string) => Promise<unknown>;
}

/**
 * その場で名前を書き換える入力欄。Enter かフォーカスが外れたら保存し、Esc で取り消す。
 * 保存後に表示を合わせるため、呼び出し側で key={value} を付けること
 */
export function NameField({ value, label, onSave }: NameFieldProps) {
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);

  async function commit() {
    if (cancelled.current) {
      cancelled.current = false;
      setDraft(value);
      return;
    }
    const trimmed = draft.trim();
    if (trimmed === value) {
      setDraft(value);
      return;
    }
    try {
      await onSave(trimmed);
    } catch (error: unknown) {
      reportActionError(error, '名前を変更できませんでした。もう一度お試しください');
      setDraft(value);
    }
  }

  return (
    <input
      aria-label={label}
      value={draft}
      autoComplete="off"
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={() => {
        void commit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          cancelled.current = true;
          event.currentTarget.blur();
        }
      }}
      className="min-h-9 w-full min-w-0 rounded border border-transparent bg-transparent px-2 text-sm text-ink hover:border-line focus:border-line focus:bg-paper-raised"
    />
  );
}

interface ColorSelectProps {
  value: ColorToken;
  label: string;
  onChange: (color: ColorToken) => void;
}

function isColorToken(value: string): value is ColorToken {
  return (COLOR_TOKENS as readonly string[]).includes(value);
}

/** 色を選ぶ。選んだ色を丸で見せる */
export function ColorSelect({ value, label, onChange }: ColorSelectProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={cx('size-3 shrink-0 rounded-full', COLOR_STYLES[value].dot)}
      />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          if (isColorToken(event.target.value)) onChange(event.target.value);
        }}
        className="min-h-9 rounded border border-line bg-paper-raised px-1.5 text-sm text-ink"
      >
        {COLOR_TOKENS.map((color) => (
          <option key={color} value={color}>
            {COLOR_STYLES[color].label}
          </option>
        ))}
      </select>
    </span>
  );
}
