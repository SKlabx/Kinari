/**
 * patch のうち undefined でない項目だけを base に上書きした新しいオブジェクトを返す。
 * null は「値を消す」という意味なので上書きする。
 */
export function mergeDefined<T extends object>(base: T, patch: Partial<T>): T {
  const result = { ...base };
  for (const key of Object.keys(patch) as (keyof T)[]) {
    const value = patch[key];
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}
