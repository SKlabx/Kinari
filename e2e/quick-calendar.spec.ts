import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1600, height: 900 } });

function quickCalendar(page: Page) {
  return page.getByRole('region', { name: /^\d{4}年\d{1,2}月$/ });
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('広い画面では右にクイックカレンダーが出て、今日の予定を押すと詳細が開く', async ({ page }) => {
  const calendar = quickCalendar(page);
  await expect(calendar.getByRole('heading', { name: '今日の予定' })).toBeVisible();
  await expect(calendar.getByText('予定はありません')).toBeVisible();

  // 期日を今日にしたタスクを足す
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type('朝会');
  const now = new Date();
  const today = `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  await dialog.getByLabel('期日').fill(today);
  await dialog.getByLabel('時刻（任意）').fill('09:30');
  await dialog.getByLabel('優先度').selectOption({ label: '高' });
  await dialog.getByRole('textbox').first().press('Enter');
  await expect(dialog).toBeHidden();

  const item = calendar.getByRole('button', { name: '09:30 朝会' });
  await expect(item).toBeVisible();
  await item.click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
    '朝会',
  );
  await page.keyboard.press('Escape');

  await calendar.getByRole('button', { name: '次の週' }).click();
  await expect(calendar.getByRole('heading', { name: /の予定$/ })).not.toHaveText('今日の予定');
  await calendar.getByRole('button', { name: '今日', exact: true }).click();
  await expect(calendar.getByRole('heading', { name: '今日の予定' })).toBeVisible();
});

test('狭い画面ではクイックカレンダーを出さない', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole('heading', { name: '今日の予定' })).toBeHidden();
});
