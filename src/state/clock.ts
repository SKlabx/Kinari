import { useSyncExternalStore } from 'react';

/** 「今日」や期限切れの表示を、時間の経過に合わせて更新する間隔 */
const TICK_MS = 30_000;

let current = new Date();
const listeners = new Set<() => void>();
let timer: number | undefined;

function tick(): void {
  current = new Date();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    tick();
    timer = window.setInterval(tick, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot(): Date {
  return current;
}

/** 現在時刻（30 秒ごとに更新）。描画中に new Date() を呼ばずに済むようにする */
export function useNow(): Date {
  return useSyncExternalStore(subscribe, getSnapshot);
}
