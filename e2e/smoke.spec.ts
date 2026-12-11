import { expect, test } from '@playwright/test';

test('トップページが開き、すべてのタスクの空の状態が表示される', async ({ page }) => {
  await page.goto('./');

  await expect(page).toHaveTitle('TaskFlow');
  await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});
