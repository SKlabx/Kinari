/** キー入力を受け取った要素のうち、判定に使う部分 */
export interface KeyTarget {
  tagName: string;
  isContentEditable: boolean;
  type?: string;
}

/** 文字を入力しない種類の input（ここにフォーカスがあってもショートカットは使える） */
const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
]);

/** 文字を入力している最中の要素か（そこでの Q などはショートカットにしない） */
export function isTextEntryTarget(target: KeyTarget | null): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName.toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUT_TYPES.has((target.type ?? 'text').toLowerCase());
  return false;
}

export interface ShortcutKeyEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  /** 日本語入力の変換中 */
  isComposing: boolean;
}

/**
 * 修飾キーなしの 1 文字ショートカット（例：Q）として扱ってよいか。
 * 変換中・入力欄の中・Ctrl / Cmd / Alt 付きは対象外。
 */
export function isPlainShortcut(
  event: ShortcutKeyEvent,
  key: string,
  target: KeyTarget | null,
): boolean {
  if (event.defaultPrevented || event.isComposing) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key.toLowerCase() !== key.toLowerCase()) return false;
  return !isTextEntryTarget(target);
}

/** Ctrl + K（Mac は Cmd + K）。入力欄の中でも使える（変換中は除く） */
export function isPaletteShortcut(event: ShortcutKeyEvent & { shiftKey?: boolean }): boolean {
  if (event.defaultPrevented || event.isComposing) return false;
  if (event.altKey || event.shiftKey === true) return false;
  if (!(event.ctrlKey || event.metaKey)) return false;
  return event.key.toLowerCase() === 'k';
}
