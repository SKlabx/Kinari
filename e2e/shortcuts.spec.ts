import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

const dialog = (page: Page) => page.getByRole('dialog', { name: 'キーボードショートカット' });

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('? キーで一覧が開き、Esc で閉じる', async ({ page }) => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('?');
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByText('コマンドパレットを開く（検索・移動・追加）')).toBeVisible();
  await expect(dialog(page).getByRole('heading', { name: 'ボード・カレンダー' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
});

test('入力欄の中で ? を打っても開かない', async ({ page }) => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  await page.keyboard.type('なぜ?');
  await expect(
    page.getByRole('dialog', { name: 'タスクを追加' }).getByRole('textbox').first(),
  ).toHaveValue('なぜ?');
  await expect(dialog(page)).toHaveCount(0);
});

test('サイドバーとコマンドパレットからも開ける', async ({ page }) => {
  await page.getByRole('button', { name: /ショートカット一覧/ }).click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole('button', { name: '閉じる' }).click();
  await expect(dialog(page)).toBeHidden();

  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('しょーとかっと');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
});
