import { expect, test, type Page } from '@playwright/test';

/** スマホの画面幅で、主な流れが使えるかを確かめる */

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('＋ボタンで追加し、全画面の詳細パネルで編集できる', async ({ page }) => {
  await page.getByRole('button', { name: '新しいタスク' }).first().click();
  await page.keyboard.type('スマホで追加');
  await page.keyboard.press('Enter');
  const list = page.getByRole('list', { name: 'すべてのタスク' });
  await expect(list).toContainText('スマホで追加');
  await expectNoHorizontalOverflow(page);

  await list.getByRole('button', { name: 'スマホで追加', exact: true }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue('スマホで追加');
  const box = await panel.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(370);

  await panel.getByLabel('ステータス').selectOption({ label: '進行中' });
  await panel.getByRole('button', { name: 'パネルを閉じる' }).click();
  await expect(panel).toBeHidden();
  // スマホの一覧ではステータスを省いているので、もう一度開いて確かめる
  await list.getByRole('button', { name: 'スマホで追加', exact: true }).click();
  await expect(panel.getByLabel('ステータス').locator('option:checked')).toHaveText('進行中');
});

test('ボードは横にスクロールでき、リストは 1 行ずつの形で、ページ全体ははみ出さない', async ({
  page,
}) => {
  await page.getByRole('button', { name: '新しいタスク' }).first().click();
  await page.keyboard.type('横幅の確認');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await expect(page.getByRole('region', { name: 'すべてのタスク' })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  await expect(page.getByRole('list', { name: 'すべてのタスク' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});

test('設定画面ははみ出さず、操作できる', async ({ page }) => {
  await page.getByRole('button', { name: 'メニューを開く' }).click();
  await page.getByRole('dialog', { name: 'メニュー' }).getByRole('link', { name: '設定' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();

  await page.getByLabel('新しいタグの名前').fill('スマホのタグ');
  await page.getByRole('button', { name: 'タグを追加' }).click();
  await expect(page.getByRole('textbox', { name: 'タグ「スマホのタグ」の名前' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
