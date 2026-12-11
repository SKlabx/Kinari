import type { Page } from '@playwright/test';

/** PC の「リスト」（表）。label は表の名前（画面の見出し） */
export function taskTable(page: Page, label = 'すべてのタスク') {
  return page.getByRole('table', { name: label });
}

/** 表の中のタスクのタイトル欄 */
export function titleField(page: Page, title: string) {
  return page.getByRole('textbox', { name: `「${title}」のタイトル`, exact: true });
}

/** 表の行（完了のチェックボックスで数える） */
export function taskRows(page: Page, label = 'すべてのタスク') {
  return taskTable(page, label).getByRole('checkbox');
}

/** 表の行から詳細パネルを開く */
export async function openTaskFromTable(page: Page, title: string) {
  await page.getByRole('button', { name: `「${title}」を開く`, exact: true }).click();
}

/** ステータス・優先度の欄で選ばれている項目（例：selectedOption(page, '「A」のステータス')） */
export function selectedOption(page: Page, label: string) {
  return page.getByRole('combobox', { name: label, exact: true }).locator('option:checked');
}
