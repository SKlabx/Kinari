import { expect, test } from '@playwright/test';

test.describe('パソコンの画面幅', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('サイドバーから設定へ移動でき、既定のステータスが表示される', async ({ page }) => {
    await page.goto('./');
    const nav = page.getByRole('navigation', { name: 'メインメニュー' });
    await expect(nav.getByRole('link', { name: 'すべてのタスク' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await page.getByRole('link', { name: '設定' }).click();
    await expect(page).toHaveURL(/#\/settings$/);
    await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
    for (const name of ['未着手', '進行中', '完了', '保留']) {
      await expect(page.getByRole('main').getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('リロードしても同じ画面が表示される', async ({ page }) => {
    await page.goto('./#/settings');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
  });

  test('存在しない URL では「ページが見つかりません」と表示される', async ({ page }) => {
    await page.goto('./#/no-such-page');
    await expect(page.getByText('ページが見つかりません')).toBeVisible();
    await page.getByRole('link', { name: 'すべてのタスクへ戻る' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
  });

  test('存在しないビューでは「ビューが見つかりません」と表示される', async ({ page }) => {
    await page.goto('./#/views/missing');
    await expect(page.getByText('ビューが見つかりません')).toBeVisible();
  });

  test('キーボードの最初の Tab で「メインコンテンツへ移動」が使える', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'メインコンテンツへ移動' });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test.describe('スマホの画面幅', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('メニューボタンでドロワーが開き、リンクを選ぶと閉じる', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('navigation', { name: 'メインメニュー' })).toBeHidden();

    await page.getByRole('button', { name: 'メニューを開く' }).click();
    const drawer = page.getByRole('dialog', { name: 'メニュー' });
    await expect(drawer).toBeVisible();

    await drawer.getByRole('link', { name: '設定' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
  });

  test('ドロワーは Esc キーで閉じられる', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'メニューを開く' }).click();
    await expect(page.getByRole('dialog', { name: 'メニュー' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'メニュー' })).toBeHidden();
  });

  test('横にはみ出さない', async ({ page }) => {
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
