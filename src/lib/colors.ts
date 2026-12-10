import type { ColorToken } from '../domain/types';

/**
 * 色トークンを実際の見た目（Tailwind の class）に変換する。
 * Tailwind は文字列をそのまま探すので、class 名は省略せずに書く。
 */
export const COLOR_STYLES: Record<ColorToken, { label: string; chip: string; dot: string }> = {
  gray: { label: 'グレー', chip: 'bg-stone-200/70 text-stone-700', dot: 'bg-stone-400' },
  brown: { label: 'ブラウン', chip: 'bg-amber-100 text-amber-900', dot: 'bg-amber-700' },
  orange: { label: 'オレンジ', chip: 'bg-orange-100 text-orange-800', dot: 'bg-orange-500' },
  yellow: { label: 'イエロー', chip: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-500' },
  green: { label: 'グリーン', chip: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  blue: { label: 'ブルー', chip: 'bg-sky-100 text-sky-800', dot: 'bg-sky-500' },
  purple: { label: 'パープル', chip: 'bg-violet-100 text-violet-800', dot: 'bg-violet-500' },
  pink: { label: 'ピンク', chip: 'bg-pink-100 text-pink-800', dot: 'bg-pink-500' },
  red: { label: 'レッド', chip: 'bg-red-100 text-red-800', dot: 'bg-red-500' },
};
