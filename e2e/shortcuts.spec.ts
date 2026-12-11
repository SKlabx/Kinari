import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

const section = (page: Page) => page.getByRole('region', { name: 'キーボードショートカット' });

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('ショートカット一覧は設定画面の中にあり、専用の画面やサイドバーの項目はない', async ({
  page,
}) => {
  await expect(page.getByRole('button', { name: /ショートカット一覧/ })).toHaveCount(0);
  await page.getByRole('link', { name: '設定' }).click();
  await expect(section(page).getByText('コマンドパレットを開く（検索・移動・追加）')).toBeVisible();
  await expect(section(page).getByRole('heading', { name: 'ボード・カレンダー' })).toBeVisible();
});

test('? キーで設定画面のショートカット一覧へ移る', async ({ page }) => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('?');
  await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: 'キーボードショートカット' }),
  ).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('入力欄の中で ? を打っても移らない', async ({ page }) => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  await page.keyboard.type('なぜ?');
  await expect(
    page.getByRole('dialog', { name: 'タスクを追加' }).getByRole('textbox').first(),
  ).toHaveValue('なぜ?');
  await expect(page.getByRole('heading', { level: 1, name: '設定' })).toHaveCount(0);
});

test('コマンドパレットからも開ける', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('しょーとかっと');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { level: 2, name: 'キーボードショートカット' }),
  ).toBeFocused();
});
