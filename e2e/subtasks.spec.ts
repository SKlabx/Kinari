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

function list(page: Page) {
  return page.getByRole('list', { name: 'すべてのタスク' });
}

function panel(page: Page) {
  return page.getByRole('dialog');
}

async function addSubtask(page: Page, title: string) {
  const input = panel(page).getByRole('textbox', { name: 'サブタスクを追加' });
  await input.fill(title);
  await input.press('Enter');
  await expect(input).toHaveValue('');
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  await addTask(page, '旅行の準備');
  await list(page).getByRole('button', { name: '旅行の準備', exact: true }).click();
  await addSubtask(page, '宿を取る');
  await addSubtask(page, '切符を買う');
});

test('詳細パネルでサブタスクを追加し、完了にすると進み具合が変わる', async ({ page }) => {
  const section = panel(page).getByRole('list', { name: 'サブタスク' });
  await expect(section.getByRole('button', { name: '宿を取る', exact: true })).toBeVisible();
  await expect(panel(page)).toContainText('0/2');

  // 保存してから表示が変わる（名前も「未完了に戻す」になる）ので、click() で押して結果を見る
  await section.getByRole('checkbox', { name: '「宿を取る」を完了にする' }).click();
  await expect(section.getByRole('checkbox', { name: '「宿を取る」を未完了に戻す' })).toBeChecked();
  await expect(panel(page)).toContainText('1/2');

  // 子を開くと親へのリンクが出る
  await section.getByRole('button', { name: '切符を買う', exact: true }).click();
  await expect(panel(page).getByRole('textbox', { name: 'タイトル' })).toHaveValue('切符を買う');
  await panel(page).getByRole('button', { name: '親タスク：旅行の準備' }).click();
  await expect(panel(page).getByRole('textbox', { name: 'タイトル' })).toHaveValue('旅行の準備');
});

test('一覧では親の下に並び、折りたたみはリロード後も残る', async ({ page }) => {
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();

  const toggle = list(page).getByRole('button', { name: '「旅行の準備」のサブタスク' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(list(page)).toContainText('0/2');

  // 子は親の下に並ぶ
  const titles = await list(page)
    .locator('[data-task-opener]')
    .evaluateAll((elements) => elements.map((element) => element.textContent));
  expect(titles).toEqual(['旅行の準備', '宿を取る', '切符を買う']);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(list(page).getByRole('button', { name: '宿を取る', exact: true })).toHaveCount(0);

  await page.reload();
  await expect(
    list(page).getByRole('button', { name: '「旅行の準備」のサブタスク' }),
  ).toHaveAttribute('aria-expanded', 'false');
  await expect(list(page).getByRole('button', { name: '宿を取る', exact: true })).toHaveCount(0);
});

test('テーブルでも字下げして並び、親を削除するとサブタスクも一緒に消える', async ({ page }) => {
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'テーブル', exact: true }).click();
  const table = page.getByRole('table');
  await expect(table.getByRole('button', { name: '「旅行の準備」のサブタスク' })).toBeVisible();
  await expect(table.getByRole('textbox', { name: '「宿を取る」のタイトル' })).toBeVisible();

  await table.getByRole('button', { name: '「旅行の準備」を削除' }).click();
  await expect(page.getByText('（サブタスク 2 件も含む）', { exact: false })).toBeVisible();
  await expect(table).toHaveCount(0);
});
