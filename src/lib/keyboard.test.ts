import { describe, expect, it } from 'vitest';
import { isPlainShortcut, isTextEntryTarget, type ShortcutKeyEvent } from './keyboard';

const div = { tagName: 'DIV', isContentEditable: false };

function keyEvent(overrides: Partial<ShortcutKeyEvent> = {}): ShortcutKeyEvent {
  return {
    key: 'q',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    isComposing: false,
    ...overrides,
  };
}

describe('isTextEntryTarget', () => {
  it.each([
    ['テキスト入力', { tagName: 'INPUT', isContentEditable: false, type: 'text' }],
    ['type なしの input', { tagName: 'INPUT', isContentEditable: false }],
    ['日付入力', { tagName: 'INPUT', isContentEditable: false, type: 'date' }],
    ['テキストエリア', { tagName: 'TEXTAREA', isContentEditable: false }],
    ['セレクト', { tagName: 'SELECT', isContentEditable: false }],
    ['編集可能な要素', { tagName: 'DIV', isContentEditable: true }],
  ])('文字を入力する要素：%s', (_label, target) => {
    expect(isTextEntryTarget(target)).toBe(true);
  });

  it.each([
    ['ふつうの要素', div],
    ['チェックボックス', { tagName: 'INPUT', isContentEditable: false, type: 'checkbox' }],
    ['ボタン', { tagName: 'BUTTON', isContentEditable: false }],
    ['なし', null],
  ])('文字を入力しない要素：%s', (_label, target) => {
    expect(isTextEntryTarget(target)).toBe(false);
  });
});

describe('isPlainShortcut', () => {
  it('大文字・小文字どちらでも反応する', () => {
    expect(isPlainShortcut(keyEvent(), 'q', div)).toBe(true);
    expect(isPlainShortcut(keyEvent({ key: 'Q' }), 'q', div)).toBe(true);
  });

  it.each([
    ['別のキー', keyEvent({ key: 'w' })],
    ['Ctrl 付き', keyEvent({ ctrlKey: true })],
    ['Cmd 付き', keyEvent({ metaKey: true })],
    ['Alt 付き', keyEvent({ altKey: true })],
    ['日本語の変換中', keyEvent({ isComposing: true })],
    ['すでに処理済み', keyEvent({ defaultPrevented: true })],
  ])('反応しない：%s', (_label, event) => {
    expect(isPlainShortcut(event, 'q', div)).toBe(false);
  });

  it('入力欄の中では反応しない', () => {
    expect(
      isPlainShortcut(keyEvent(), 'q', { tagName: 'INPUT', isContentEditable: false }),
    ).toBe(false);
  });
});
