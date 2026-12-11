import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

function dateFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

const due = (page: Page, title: string) => page.getByLabel(`「${title}」の期日`, { exact: true });
const plusOne = (page: Page, title: string) =>
  page.getByRole('table').getByRole('button', { name: `「${title}」の期日を 1 日延ばす` });

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('+1 で期日が 1 日延び、期日なし・期限切れなら明日になる', async ({ page }) => {
  await addTask(page, '延ばすタスク');

  // 期日なし → 明日
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page, '延ばすタスク')).toHaveValue(dateFromToday(1));

  // 期日あり → その翌日
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page, '延ばすタスク')).toHaveValue(dateFromToday(2));

  // 期限切れ → 明日
  await due(page, '延ばすタスク').fill(dateFromToday(-5));
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page, '延ばすタスク')).toHaveValue(dateFromToday(1));

  await page.reload();
  await expect(due(page, '延ばすタスク')).toHaveValue(dateFromToday(1));
});

test('「元に戻す」で延ばす前の期日に戻せる', async ({ page }) => {
  await addTask(page, '戻すタスク');
  await due(page, '戻すタスク').fill(dateFromToday(3));
  await plusOne(page, '戻すタスク').click();
  await expect(due(page, '戻すタスク')).toHaveValue(dateFromToday(4));
  await page.getByRole('button', { name: '元に戻す' }).click();
  await expect(due(page, '戻すタスク')).toHaveValue(dateFromToday(3));
});

test('詳細パネルの期日の横にも +1 がある', async ({ page }) => {
  await addTask(page, 'パネルで延ばす');
  await page.getByRole('button', { name: '「パネルで延ばす」を開く' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: '「パネルで延ばす」の期日を 1 日延ばす' }).click();
  await expect(panel.getByLabel('期日', { exact: true })).toHaveValue(dateFromToday(1));
});
