/** アプリ内で使う ID（UUID v4 形式の文字列） */
export type ID = string;

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** 新しい ID を作る。ブラウザ標準の crypto.randomUUID() を使う */
export function createId(): ID {
  return crypto.randomUUID();
}

/** 文字列がこのアプリの ID として正しい形式かを調べる（インポート時の検証などに使う） */
export function isId(value: unknown): value is ID {
  return typeof value === 'string' && UUID_V4_PATTERN.test(value);
}
