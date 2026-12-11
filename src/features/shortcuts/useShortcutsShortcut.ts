import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { isPlainShortcut } from '../../lib/keyboard';
import { openShortcuts } from './openShortcuts';

/** 入力欄の外で ? キーを押すと、設定画面のショートカット一覧へ移る（ほかのダイアログが開いているときは除く） */
export function useShortcutsShortcut(): void {
  const navigate = useNavigate();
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
      openShortcuts(navigate);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);
}
