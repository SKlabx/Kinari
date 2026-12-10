import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'メインメニュー' });
}

async function openSettings(page: Page) {
  await page.getByRole('link', { name: '設定' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
}

async function openAllTasks(page: Page) {
  await nav(page).getByRole('link', { name: 'すべてのタスク' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
}

function statusNames(page: Page) {
  return page
    .getByRole('list', { name: 'ステータス' })
    .getByRole('textbox')
    .evaluateAll((elements) =>
      elements.map((element) => (element instanceof HTMLInputElement ? element.value : '')),
    );
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('ステータスを追加・名前変更・並べ替えでき、削除するとタスクは移し先に移る', async ({
  page,
}) => {
  await openSettings(page);
  await page.getByLabel('新しいステータスの名前').fill('レビュー待ち');
  await page.getByRole('button', { name: 'ステータスを追加' }).click();
  await expect
    .poll(() => statusNames(page))
    .toEqual(['未着手', '進行中', '完了', '保留', 'レビュー待ち']);

  const name = page.getByRole('textbox', { name: '「レビュー待ち」の名前' });
  await name.fill('確認待ち');
  await name.press('Enter');
  await page.getByRole('button', { name: '「確認待ち」を上へ' }).click();
  await expect
    .poll(() => statusNames(page))
    .toEqual(['未着手', '進行中', '完了', '確認待ち', '保留']);

  await page.reload();
  await expect
    .poll(() => statusNames(page))
    .toEqual(['未着手', '進行中', '完了', '確認待ち', '保留']);

  await openAllTasks(page);
  await addTask(page, 'レビュー依頼');
  await page.getByLabel('「レビュー依頼」のステータス').selectOption({ label: '確認待ち' });

  await openSettings(page);
  await expect(
    page
      .getByRole('listitem')
      .filter({ has: page.getByRole('textbox', { name: '「確認待ち」の名前' }) }),
  ).toContainText('1 件');
  await page.getByRole('button', { name: '「確認待ち」を削除' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'ステータス「確認待ち」を削除' });
  await expect(dialog).toContainText('タスク 1 件');
  await dialog.getByLabel('移し先').selectOption({ label: '進行中' });
  await dialog.getByRole('button', { name: '削除する' }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => statusNames(page)).toEqual(['未着手', '進行中', '完了', '保留']);

  await openAllTasks(page);
  await expect(
    page.getByLabel('「レビュー依頼」のステータス').locator('option:checked'),
  ).toHaveText('進行中');
});

test('種類が「完了」の最後のステータスは、種類を変えられない', async ({ page }) => {
  await openSettings(page);
  const kind = page.getByLabel('「完了」の種類');
  await kind.selectOption({ label: '種類：未着手' });
  await expect(
    page.getByText('種類が「完了」のステータスは最低 1 つ必要です', { exact: true }),
  ).toBeVisible();
  await expect(kind).toHaveValue('done');
});

test('タグを追加・名前と色の変更・削除できる', async ({ page }) => {
  await openSettings(page);
  await expect(page.getByText('タグはまだありません')).toBeVisible();
  await page.getByLabel('新しいタグの名前').fill('仕事');
  await page.getByRole('button', { name: 'タグを追加' }).click();

  const name = page.getByRole('textbox', { name: 'タグ「仕事」の名前' });
  await name.fill('しごと');
  await name.press('Enter');
  const color = page.getByLabel('タグ「しごと」の色');
  await color.selectOption({ label: 'レッド' });
  await page.reload();
  await expect(page.getByLabel('タグ「しごと」の色')).toHaveValue('red');

  await page.getByRole('button', { name: 'タグ「しごと」を削除' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'タグ「しごと」を削除' });
  await dialog.getByRole('button', { name: '削除する' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('タグはまだありません')).toBeVisible();
});

test('ゴミ箱から元に戻せ、完全に削除もできる', async ({ page }) => {
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  await addTask(page, '消すタスク');
  await page.getByRole('button', { name: '「消すタスク」を削除' }).click();
  await expect(page.getByText('タスクはまだありません')).toBeVisible();

  await openSettings(page);
  const trash = page.getByRole('list', { name: 'ゴミ箱' });
  await expect(trash).toContainText('消すタスク');
  await expect(trash).toContainText('あと 30 日で完全に削除');
  await page.getByRole('button', { name: '「消すタスク」を元に戻す' }).click();
  await expect(page.getByText('ゴミ箱は空です')).toBeVisible();

  await openAllTasks(page);
  await page.getByRole('button', { name: '「消すタスク」を削除' }).click();
  await openSettings(page);
  await page.getByRole('button', { name: '「消すタスク」を完全に削除' }).click();
  const dialog = page.getByRole('alertdialog', { name: '完全に削除' });
  await expect(dialog).toContainText('元に戻せません');
  await dialog.getByRole('button', { name: '完全に削除する' }).click();
  await expect(page.getByText('ゴミ箱は空です')).toBeVisible();

  await page.reload();
  await expect(page.getByText('ゴミ箱は空です')).toBeVisible();
});
