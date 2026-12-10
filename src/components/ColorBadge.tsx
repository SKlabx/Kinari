import type { ColorToken } from '../domain/types';
import { COLOR_STYLES } from '../lib/colors';
import { cx } from '../lib/cx';

interface ColorBadgeProps {
  color: ColorToken;
  children: string;
}

/** ステータスやタグの名前を色つきで表示する */
export function ColorBadge({ color, children }: ColorBadgeProps) {
  const style = COLOR_STYLES[color];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium',
        style.chip,
      )}
    >
      <span aria-hidden="true" className={cx('size-1.5 rounded-full', style.dot)} />
      {children}
    </span>
  );
}
