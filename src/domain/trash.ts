/** ゴミ箱に残しておく日数 */
export const TRASH_RETENTION_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** これより前にゴミ箱に入れたタスクは完全に削除してよい、という境目の日時 */
export function trashPurgeCutoff(now: Date): Date {
  return new Date(now.getTime() - TRASH_RETENTION_DAYS * DAY_MS);
}
