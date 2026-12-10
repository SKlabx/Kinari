import type { ColorToken, Priority } from '../../domain/types';

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const PRIORITY_COLORS: Record<Priority, ColorToken> = {
  high: 'red',
  medium: 'orange',
  low: 'gray',
};
