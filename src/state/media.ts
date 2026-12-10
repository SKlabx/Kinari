import { useCallback, useSyncExternalStore } from 'react';

/** メディアクエリに合っているか（画面の幅が変わると更新される） */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => {
        list.removeEventListener('change', onChange);
      };
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

/** Tailwind の md（768px）以上 */
export const DESKTOP_QUERY = '(min-width: 768px)';
