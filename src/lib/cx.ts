/** 条件つきで class 名をつなげる（false / null / undefined / 空文字は無視） */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
