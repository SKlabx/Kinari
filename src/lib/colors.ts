import type { ColorToken } from '../domain/types';

/**
 * 色トークンを実際の見た目（Tailwind の class）に変換する。
 * Tailwind は文字列をそのまま探すので、class 名は省略せずに書く。
 * bar はカレンダー・タイムラインの帯（文字が読める濃さ。ダークモードでも同じ色）。
 * 濃い茶色のようなくすんだ色は使わない（グレーは青みのあるスレート、茶・黄は明るい色に濃い文字）
 */
export const COLOR_STYLES: Record<
  ColorToken,
  { label: string; chip: string; dot: string; bar: string }
> = {
  gray: {
    label: 'グレー',
    chip: 'bg-stone-200/70 text-stone-700',
    dot: 'bg-stone-400',
    bar: 'bg-[#64748b] text-white',
  },
  brown: {
    label: 'ブラウン',
    chip: 'bg-amber-100 text-amber-900',
    dot: 'bg-amber-700',
    bar: 'bg-[#f59e0b] text-[#1f2937]',
  },
  orange: {
    label: 'オレンジ',
    chip: 'bg-orange-100 text-orange-800',
    dot: 'bg-orange-500',
    bar: 'bg-[#c2410c] text-white',
  },
  yellow: {
    label: 'イエロー',
    chip: 'bg-yellow-100 text-yellow-800',
    dot: 'bg-yellow-500',
    bar: 'bg-[#facc15] text-[#1f2937]',
  },
  green: {
    label: 'グリーン',
    chip: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
    bar: 'bg-[#047857] text-white',
  },
  blue: {
    label: 'ブルー',
    chip: 'bg-sky-100 text-sky-800',
    dot: 'bg-sky-500',
    bar: 'bg-[#0369a1] text-white',
  },
  purple: {
    label: 'パープル',
    chip: 'bg-violet-100 text-violet-800',
    dot: 'bg-violet-500',
    bar: 'bg-[#6d28d9] text-white',
  },
  pink: {
    label: 'ピンク',
    chip: 'bg-pink-100 text-pink-800',
    dot: 'bg-pink-500',
    bar: 'bg-[#be185d] text-white',
  },
  red: {
    label: 'レッド',
    chip: 'bg-red-100 text-red-800',
    dot: 'bg-red-500',
    bar: 'bg-[#b91c1c] text-white',
  },
};
