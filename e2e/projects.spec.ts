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

async function createProject(page: Page, name: string, icon: string) {
  await page.getByRole('button', { name: 'プロジェクトを追加' }).click();
  const dialog = page.getByRole('dialog', { name: 'プロジェクトを追加' });
  await dialog.getByLabel('プロジェクトの名前').fill(name);
  await dialog.getByLabel(/^アイコン/).fill(icon);
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: `${icon} ${name}` })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
});

test('プロジェクトを作り、そのページで追加したタスクはプロジェクトに入る', async ({ page }) => {
  await addTask(page, '関係ないタスク');
  await createProject(page, '引っ越し', '📦');

  await expect(page.getByText('このプロジェクトのタスクはまだありません')).toBeVisible();
  await addTask(page, '段ボールを買う');
  const list = page.getByRole('list', { name: '引っ越し' });
  await expect(list.getByRole('button', { name: '段ボールを買う', exact: true })).toBeVisible();
  await expect(list.getByRole('button', { name: '関係ないタスク', exact: true })).toHaveCount(0);
  await expect(
    nav(page).getByRole('link', { name: /^引っ越し\s*（未完了\s*1\s*件）$/ }),
  ).toBeVisible();

  // 詳細パネルでほかのタスクも割り当てる
  await nav(page).getByRole('link', { name: 'すべてのタスク' }).click();
  await page
    .getByRole('list', { name: 'すべてのタスク' })
    .getByRole('button', { name: '関係ないタスク', exact: true })
    .click();
  await page.getByRole('dialog').getByLabel('プロジェクト').selectOption({ label: '📦 引っ越し' });
  await page.keyboard.press('Escape');
  await expect(nav(page).getByRole('link', { name: /未完了\s*2\s*件/ })).toBeVisible();

  // プロジェクトでグループ化できる
  await page.getByLabel('グループ', { exact: true }).selectOption({ label: 'プロジェクト' });
  await expect(page.getByRole('region', { name: '📦 引っ越し' })).toBeVisible();
});

test('アーカイブするとサイドバーから消え、設定から戻せる。削除してもタスクは残る', async ({
  page,
}) => {
  await createProject(page, '旅行', '🧳');
  await addTask(page, '宿を取る');

  await page.getByRole('button', { name: 'アーカイブ', exact: true }).click();
  await expect(nav(page).getByRole('link', { name: /旅行/ })).toHaveCount(0);
  await expect(page.getByText('アーカイブしたプロジェクトです。', { exact: false })).toBeVisible();

  await page.getByRole('link', { name: '設定' }).click();
  const settings = page.getByRole('list', { name: 'プロジェクト' });
  await expect(settings).toContainText('アーカイブ');
  await settings.getByRole('button', { name: 'プロジェクト「旅行」をアーカイブから戻す' }).click();
  await expect(nav(page).getByRole('link', { name: /旅行/ })).toBeVisible();

  await nav(page).getByRole('link', { name: /旅行/ }).click();
  await page.getByRole('button', { name: '削除', exact: true }).click();
  const confirm = page.getByRole('alertdialog', { name: 'プロジェクト「旅行」を削除' });
  await expect(confirm).toContainText('1 件のタスクは残り');
  await confirm.getByRole('button', { name: '削除する' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
  await expect(
    page
      .getByRole('list', { name: 'すべてのタスク' })
      .getByRole('button', { name: '宿を取る', exact: true }),
  ).toBeVisible();
});

test('テーブルにプロジェクトの列を出し、セルで変えられる', async ({ page }) => {
  await createProject(page, '仕事', '💼');
  await nav(page).getByRole('link', { name: 'すべてのタスク' }).click();
  await page.getByRole('button', { name: 'テーブル', exact: true }).click();
  await addTask(page, '請求書');
  await page.getByRole('button', { name: /^表示する列/ }).click();
  await page.getByRole('checkbox', { name: 'プロジェクト' }).check();
  await page.keyboard.press('Escape');
  await page.getByLabel('「請求書」のプロジェクト').selectOption({ label: '💼 仕事' });
  await expect(nav(page).getByRole('link', { name: /^仕事\s*（未完了\s*1\s*件）$/ })).toBeVisible();
});
