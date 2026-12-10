import { expect, test, type Page } from '@playwright/test';

/** マウスを使わずに、キーボードだけで主な操作ができるかを確かめる */

test.use({ viewport: { width: 1280, height: 800 } });

function taskList(page: Page) {
  return page.getByRole('list', { name: 'すべてのタスク' });
}

/** Tab を押し続けて、目的の要素にフォーカスが来るまで進める */
async function tabTo(page: Page, name: string, maxTabs = 40) {
  for (let i = 0; i < maxTabs; i += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement)) return '';
      return element.getAttribute('aria-label') ?? element.textContent ?? '';
    });
    if (focused.trim() === name) return;
  }
  throw new Error(`Tab で「${name}」にたどり着けませんでした`);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
});

test('キーボードだけで追加・詳細の編集・完了ができる', async ({ page }) => {
  // 追加：Q で開き、Enter で保存
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  await page.keyboard.type('キーボードのタスク');
  await page.keyboard.press('Enter');
  await expect(taskList(page)).toContainText('キーボードのタスク');

  // 詳細パネル：Tab でタスク名へ進み Enter で開く。Esc で閉じるとフォーカスが元に戻る
  await tabTo(page, 'キーボードのタスク');
  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog');
  const title = panel.getByRole('textbox', { name: 'タイトル' });
  await expect(title).toHaveValue('キーボードのタスク');
  await page.getByRole('dialog').getByLabel('優先度').focus();
  await page.keyboard.press('ArrowDown');
  await expect(panel.getByLabel('優先度').locator('option:checked')).not.toHaveText('—');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(
    taskList(page).getByRole('button', { name: 'キーボードのタスク', exact: true }),
  ).toBeFocused();

  // 完了：Shift+Tab でチェックボックスへ戻り、Space で切り替える
  await page.keyboard.press('Shift+Tab');
  await expect(
    page.getByRole('checkbox', { name: '「キーボードのタスク」を完了にする' }),
  ).toBeFocused();
  await page.keyboard.press('Space');
  await expect(
    page.getByRole('checkbox', { name: '「キーボードのタスク」を未完了に戻す' }),
  ).toBeChecked();
});

test('フィルターのポップオーバーは Esc で閉じ、ボタンにフォーカスが戻る', async ({ page }) => {
  const trigger = page.getByRole('button', { name: /^フィルター/ });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const addCondition = page.getByRole('button', { name: '条件を追加' });
  await expect(addCondition).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(addCondition).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('ダイアログの中ではフォーカスが外に出ない', async ({ page }) => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab');
    const inside = await dialog.evaluate((element) => element.contains(document.activeElement));
    expect(inside).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
