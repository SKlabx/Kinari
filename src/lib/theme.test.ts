import { describe, expect, it } from 'vitest';
import { parseThemePreference, resolveTheme } from './theme';

describe('parseThemePreference', () => {
  it('知っている値はそのまま、それ以外は「システムに合わせる」にする', () => {
    expect(parseThemePreference('dark')).toBe('dark');
    expect(parseThemePreference('light')).toBe('light');
    expect(parseThemePreference('blue')).toBe('system');
    expect(parseThemePreference(null)).toBe('system');
  });
});

describe('resolveTheme', () => {
  it('「システムに合わせる」は OS の設定で決まる', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('ライト・ダークを選んだときは OS の設定によらない', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
