import { describe, expect, it } from 'vitest';
import { MAX_NAME_LENGTH, isDateOnly, isTimeOfDay, nameKey, requireName } from './validation';

describe('isDateOnly', () => {
  it.each(['2026-12-10', '2024-02-29', '1999-01-01'])('正しい日付：%s', (value) => {
    expect(isDateOnly(value)).toBe(true);
  });

  it.each(['2026-02-29', '2026-13-01', '2026-12-32', '2026-1-1', '0999-01-01', '', 20261210])(
    '正しくない日付：%s',
    (value) => {
      expect(isDateOnly(value)).toBe(false);
    },
  );
});

describe('isTimeOfDay', () => {
  it.each(['00:00', '09:05', '23:59'])('正しい時刻：%s', (value) => {
    expect(isTimeOfDay(value)).toBe(true);
  });

  it.each(['24:00', '9:00', '12:60', '12:00:00', ''])('正しくない時刻：%s', (value) => {
    expect(isTimeOfDay(value)).toBe(false);
  });
});

describe('requireName', () => {
  it('前後の空白を除いて返す', () => {
    expect(requireName('  仕事 ')).toBe('仕事');
  });

  it('空や空白だけはエラー', () => {
    expect(() => requireName('   ')).toThrow('名前を入力してください');
  });

  it('長すぎる名前はエラー', () => {
    expect(() => requireName('あ'.repeat(MAX_NAME_LENGTH + 1))).toThrow('文字以内');
    expect(requireName('あ'.repeat(MAX_NAME_LENGTH))).toHaveLength(MAX_NAME_LENGTH);
  });
});

describe('nameKey', () => {
  it('大文字・小文字と前後の空白を無視する', () => {
    expect(nameKey(' Work ')).toBe(nameKey('work'));
  });
});
