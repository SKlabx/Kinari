import type { NavigateFunction } from 'react-router';

/** 設定画面のショートカット一覧へ移る（設定画面がその見出しまでスクロールする） */
export const SHORTCUTS_SECTION = 'shortcuts';

export function openShortcuts(navigate: NavigateFunction): void {
  void navigate('/settings', { state: { section: SHORTCUTS_SECTION } });
}

/** 画面移動の state が、ショートカット一覧へ移る指定か */
export function wantsShortcuts(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'section' in state &&
    state.section === SHORTCUTS_SECTION
  );
}
