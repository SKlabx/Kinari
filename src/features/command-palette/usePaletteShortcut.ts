import { useEffect } from 'react';
import { isPaletteShortcut } from '../../lib/keyboard';
import { togglePalette } from '../../state/paletteStore';

/** Ctrl + K（Mac は Cmd + K）でコマンドパレットを開く・閉じる。入力欄の中でも使える */
export function usePaletteShortcut(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isPaletteShortcut(event)) return;
      event.preventDefault();
      togglePalette();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
