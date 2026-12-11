import { useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import {
  THEME_COLORS,
  THEME_STORAGE_KEY,
  parseThemePreference,
  resolveTheme,
  type ThemePreference,
} from '../lib/theme';

function readStored(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

/**
 * 表示テーマ（この端末での見た目の設定）。
 * 読み込み直後のちらつきを防ぐため、index.html のスクリプトでも同じキーを読むので、
 * JSON ではなく文字列のまま保存する
 */
const themeStore = createStore<{ preference: ThemePreference }>()(() => ({
  preference: readStored(),
}));

export function useThemePreference(): ThemePreference {
  return useStore(themeStore, (state) => state.preference);
}

export function setThemePreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // 保存できなくても、この画面の間は切り替える
  }
  themeStore.setState({ preference });
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

function applyTheme(preference: ThemePreference) {
  const theme = resolveTheme(preference, window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[theme]);
}

/** 選んだテーマを画面に反映する。「システムに合わせる」なら OS の切り替えにも追従する */
export function useApplyTheme(): void {
  const preference = useThemePreference();
  useEffect(() => {
    applyTheme(preference);
    if (preference !== 'system') return;
    const media = window.matchMedia(DARK_QUERY);
    const handleChange = () => {
      applyTheme(preference);
    };
    media.addEventListener('change', handleChange);
    return () => {
      media.removeEventListener('change', handleChange);
    };
  }, [preference]);
}
