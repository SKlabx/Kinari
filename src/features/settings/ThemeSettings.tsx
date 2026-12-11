import { MonitorIcon as Monitor, MoonIcon as Moon, SunIcon as Sun } from '@phosphor-icons/react';
import { cx } from '../../lib/cx';
import { THEME_LABELS, THEME_PREFERENCES, type ThemePreference } from '../../lib/theme';
import { setThemePreference, useThemePreference } from '../../state/themeStore';

const ICONS: Record<ThemePreference, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

/** 表示テーマ（システムに合わせる／ライト／ダーク）を選ぶ */
export function ThemeSettings() {
  const preference = useThemePreference();
  return (
    <fieldset>
      <legend className="sr-only">表示テーマ</legend>
      <div className="flex flex-wrap gap-2">
        {THEME_PREFERENCES.map((value) => {
          const Icon = ICONS[value];
          const checked = preference === value;
          return (
            <label
              key={value}
              className={cx(
                'relative flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-3 text-sm ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ai',
                checked ? 'bg-ai-soft text-ink ring-ai' : 'text-ink-muted ring-line hover:text-ink',
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={checked}
                onChange={() => {
                  setThemePreference(value);
                }}
                className="absolute inset-0 cursor-pointer appearance-none rounded-md opacity-0"
              />
              <Icon aria-hidden="true" className="size-4" />
              {THEME_LABELS[value]}
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        この端末だけの設定です（バックアップには含まれません）。
      </p>
    </fieldset>
  );
}
