import type { ReactNode } from 'react';

/** 画面の余白と最大幅をそろえる */
export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 md:py-12">{children}</div>;
}
