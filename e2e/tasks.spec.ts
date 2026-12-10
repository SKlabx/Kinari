import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

function taskList(page: Page) {
  return page.getByRole('list', { name: 'すべてのタスク' });
}

async function addTaskWithShortcut(page: Page, title: string) {
  // 見出しをクリックして、入力欄の外にフォーカスがある状態で Q を押す
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await expect(dialog).toBeVisible();
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
  // ここではリスト表示を確かめる（PC の既定はテーブル）
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
});

test('Q キーで追加でき、リロードしても残っている', async ({ page }) => {
  await addTaskWithShortcut(page, '請求書を送る');
  await expect(taskList(page).getByText('請求書を送る')).toBeVisible();
  await expect(page.getByText('「請求書を送る」を追加しました')).toBeVisible();

  await page.reload();
  await expect(taskList(page).getByText('請求書を送る')).toBeVisible();
});

test('ボタンから期日・時刻・優先度つきで追加できる', async ({ page }) => {
  await page.getByRole('main').getByRole('button', { name: '新しいタスク' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await dialog.getByRole('textbox', { name: 'タイトル' }).fill('歯医者');
  await dialog.getByLabel('期日').fill('2030-01-15');
  await dialog.getByLabel('時刻（任意）').fill('10:30');
  await dialog.getByLabel('優先度').selectOption({ label: '高' });
  await dialog.getByRole('button', { name: '追加する' }).click();

  const list = taskList(page);
  await expect(list.getByText('歯医者')).toBeVisible();
  await expect(list.getByText('2030年1月15日(火) 10:30')).toBeVisible();
  await expect(list.getByText('優先度：高')).toBeVisible();
});

test('タイトルが空なら追加しない', async ({ page }) => {
  await page.getByRole('main').getByRole('button', { name: '新しいタスク' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('タイトルを入力してください');
  await expect(dialog).toBeVisible();
});

test('入力欄の中で Q を押してもダイアログは開かない', async ({ page }) => {
  await addTaskWithShortcut(page, 'メモ');
  await page.getByRole('button', { name: '「メモ」の名前を変更' }).click();
  const input = page.getByRole('textbox', { name: 'タスクの名前' });
  await input.press('End');
  await input.press('q');
  await expect(input).toHaveValue('メモq');
  await expect(page.getByRole('dialog', { name: 'タスクを追加' })).toBeHidden();
});

test('チェックボックスで完了・未完了を切り替えられる', async ({ page }) => {
  await addTaskWithShortcut(page, '洗濯');
  await page.getByRole('checkbox', { name: '「洗濯」を完了にする' }).click();
  const undo = page.getByRole('checkbox', { name: '「洗濯」を未完了に戻す' });
  await expect(undo).toBeChecked();
  await expect(taskList(page).getByText('完了', { exact: true })).toBeVisible();

  await undo.click();
  await expect(page.getByRole('checkbox', { name: '「洗濯」を完了にする' })).not.toBeChecked();
  await expect(taskList(page).getByText('未着手', { exact: true })).toBeVisible();
});

test('名前を変更できる（Enter で確定、Esc で取り消し）', async ({ page }) => {
  await addTaskWithShortcut(page, '買い物');

  await page.getByRole('button', { name: '「買い物」の名前を変更' }).click();
  await page.getByRole('textbox', { name: 'タスクの名前' }).fill('夕飯の買い物');
  await page.keyboard.press('Enter');
  await expect(taskList(page).getByText('夕飯の買い物')).toBeVisible();

  await page.getByRole('button', { name: '「夕飯の買い物」の名前を変更' }).click();
  await page.getByRole('textbox', { name: 'タスクの名前' }).fill('取り消す名前');
  await page.keyboard.press('Escape');
  await expect(taskList(page).getByText('夕飯の買い物')).toBeVisible();
  await expect(page.getByText('取り消す名前')).toBeHidden();
});

test('削除すると一覧から消え、「元に戻す」で戻せる', async ({ page }) => {
  await addTaskWithShortcut(page, '残すタスク');
  await addTaskWithShortcut(page, '消すタスク');

  await page.getByRole('button', { name: '「消すタスク」を削除' }).click();
  await expect(taskList(page).getByText('消すタスク')).toBeHidden();
  await expect(page.getByText('「消すタスク」を削除しました')).toBeVisible();

  await page.getByRole('button', { name: '元に戻す' }).click();
  await expect(taskList(page).getByText('消すタスク')).toBeVisible();
  await expect(taskList(page).getByText('残すタスク')).toBeVisible();
});
