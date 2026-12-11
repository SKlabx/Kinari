import type { ReactNode } from 'react';

/** 画面の余白と最大幅をそろえる（上の余白は控えめにし、横幅は広く使う） */
export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl px-5 py-4 sm:px-8 md:py-6">{children}</div>;
}
