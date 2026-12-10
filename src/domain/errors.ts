export type DomainErrorCode =
  | 'validation'
  | 'not-found'
  | 'invalid-parent'
  | 'last-status'
  | 'last-done-status'
  | 'invalid-replacement'
  | 'duplicate-name';

/** 利用者の操作が規則に合わないときのエラー。message はそのまま画面に表示できる日本語にする */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}
