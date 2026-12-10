import { useEffect } from 'react';
import { isPlainShortcut } from '../../lib/keyboard';
import { openQuickAdd } from '../../state/quickAddStore';

/** 入力欄の外で Q キーを押すと、クイック追加を開く（ほかのダイアログが開いているときは除く） */
export function useQuickAddShortcut(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const input = target instanceof HTMLInputElement ? target : null;
      const keyTarget = target && {
        tagName: target.tagName,
        isContentEditable: target.isContentEditable,
        type: input?.type,
      };
      if (!isPlainShortcut(event, 'q', keyTarget)) return;
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      openQuickAdd();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
