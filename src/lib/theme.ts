/** 表示テーマの設定。system は OS の設定（ライト／ダーク）に合わせる */
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = 'light' | 'dark';

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'システムに合わせる',
  light: 'ライト',
  dark: 'ダーク',
};

/** localStorage のキー。index.html の読み込み直後のスクリプトも同じキーを読む */
export const THEME_STORAGE_KEY = 'kinari:theme';

/** ブラウザのタブやアドレスバーの色（index.html の theme-color） */
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#ffffff',
  dark: '#1c1b19',
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** 保存された値を読む（壊れた値は「システムに合わせる」） */
export function parseThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : 'system';
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}
