import { expect, test } from '@playwright/test';

test('トップページが開き、アプリ名が表示される', async ({ page }) => {
  await page.goto('./');

  await expect(page).toHaveTitle('Kinari');
  await expect(page.getByRole('heading', { level: 1, name: 'Kinari' })).toBeVisible();
  await expect(page.getByText('ただいま準備中です')).toBeVisible();
});
