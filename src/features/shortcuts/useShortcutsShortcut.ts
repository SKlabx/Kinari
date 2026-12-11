import { useEffect } from 'react';
import { isPlainShortcut } from '../../lib/keyboard';
import { setShortcutsOpen } from '../../state/shortcutsStore';

/** 入力欄の外で ? キーを押すと、ショートカット一覧を開く（ほかのダイアログが開いているときは除く） */
export function useShortcutsShortcut(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const input = target instanceof HTMLInputElement ? target : null;
      const keyTarget = target && {
        tagName: target.tagName,
        isContentEditable: target.isContentEditable,
        type: input?.type,
      };
      if (!isPlainShortcut(event, '?', keyTarget)) return;
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      setShortcutsOpen(true);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
