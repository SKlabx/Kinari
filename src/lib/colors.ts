import type { ColorToken } from '../domain/types';

/**
 * 色トークンを実際の見た目（Tailwind の class）に変換する。
 * Tailwind は文字列をそのまま探すので、class 名は省略せずに書く。
 * bar はカレンダー・タイムラインの帯。くすんだ少し薄い色に濃い文字（ダークモードでも同じ色）
 */
export const COLOR_STYLES: Record<
  ColorToken,
  { label: string; chip: string; dot: string; bar: string }
> = {
  gray: {
    label: 'グレー',
    chip: 'bg-stone-200/70 text-stone-700',
    dot: 'bg-stone-400',
    bar: 'bg-[#d6d9de] text-[#27272a]',
  },
  brown: {
    label: 'ブラウン',
    chip: 'bg-amber-100 text-amber-900',
    dot: 'bg-amber-700',
    bar: 'bg-[#e2d3c3] text-[#27272a]',
  },
  orange: {
    label: 'オレンジ',
    chip: 'bg-orange-100 text-orange-800',
    dot: 'bg-orange-500',
    bar: 'bg-[#eccfb6] text-[#27272a]',
  },
  yellow: {
    label: 'イエロー',
    chip: 'bg-yellow-100 text-yellow-800',
    dot: 'bg-yellow-500',
    bar: 'bg-[#ebdfaf] text-[#27272a]',
  },
  green: {
    label: 'グリーン',
    chip: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
    bar: 'bg-[#c6dcc9] text-[#27272a]',
  },
  blue: {
    label: 'ブルー',
    chip: 'bg-sky-100 text-sky-800',
    dot: 'bg-sky-500',
    bar: 'bg-[#c3d4e6] text-[#27272a]',
  },
  purple: {
    label: 'パープル',
    chip: 'bg-violet-100 text-violet-800',
    dot: 'bg-violet-500',
    bar: 'bg-[#d5cde6] text-[#27272a]',
  },
  pink: {
    label: 'ピンク',
    chip: 'bg-pink-100 text-pink-800',
    dot: 'bg-pink-500',
    bar: 'bg-[#e9cad8] text-[#27272a]',
  },
  red: {
    label: 'レッド',
    chip: 'bg-red-100 text-red-800',
    dot: 'bg-red-500',
    bar: 'bg-[#e6c4c0] text-[#27272a]',
  },
};
