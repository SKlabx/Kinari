import { expect, test, type Page } from '@playwright/test';
import { selectedOption } from './taskTable';

test.use({ viewport: { width: 1280, height: 800 } });

function iso(days: number): string {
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

async function openMenu(page: Page, title: string) {
  await page.getByRole('textbox', { name: `「${title}」のタイトル` }).click({ button: 'right' });
  const menu = page.getByRole('menu', { name: `「${title}」の操作` });
  await expect(menu).toBeVisible();
  return menu;
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
  await addTask(page, '右クリックのタスク');
});

test('右クリックで期日を今日・明日にし、完了にできる', async ({ page }) => {
  const due = page.getByLabel('「右クリックのタスク」の期日', { exact: true });

  await (
    await openMenu(page, '右クリックのタスク')
  )
    .getByRole('menuitem', { name: '今日にする' })
    .click();
  await expect(due).toHaveValue(iso(0));

  await (
    await openMenu(page, '右クリックのタスク')
  )
    .getByRole('menuitem', { name: '明日にする' })
    .click();
  await expect(due).toHaveValue(iso(1));

  await (
    await openMenu(page, '右クリックのタスク')
  )
    .getByRole('menuitem', { name: '期日をなくす' })
    .click();
  await expect(due).toHaveValue('');

  await (
    await openMenu(page, '右クリックのタスク')
  )
    .getByRole('menuitem', { name: '完了にする' })
    .click();
  await expect(selectedOption(page, '「右クリックのタスク」のステータス')).toHaveText('完了');
});

test('右クリックで削除でき、「元に戻す」で戻る', async ({ page }) => {
  await (
    await openMenu(page, '右クリックのタスク')
  )
    .getByRole('menuitem', { name: '削除' })
    .click();
  await expect(page.getByRole('textbox', { name: '「右クリックのタスク」のタイトル' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: '元に戻す' }).click();
  await expect(
    page.getByRole('textbox', { name: '「右クリックのタスク」のタイトル' }),
  ).toBeVisible();
});

test('右クリックで詳細を開ける（ボードでも使える）', async ({ page }) => {
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await page.getByText('右クリックのタスク', { exact: true }).click({ button: 'right' });
  await page
    .getByRole('menu', { name: '「右クリックのタスク」の操作' })
    .getByRole('menuitem', { name: '詳細を開く' })
    .click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
    '右クリックのタスク',
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
});
