import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ viewport: { width: 1400, height: 900 } });

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

function column(page: Page, name: string) {
  return page
    .getByRole('region', { name: 'すべてのタスク' })
    .getByRole('list', { name, exact: true });
}

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('要素の位置を取得できませんでした');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** マウスでドラッグする（少し動かしてから目的地へ。dnd-kit がドラッグとして認識するように） */
async function drag(page: Page, source: Locator, target: Locator, offsetY = 0) {
  const from = await center(source);
  const to = await center(target);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 5 });
  await page.mouse.move(to.x, to.y + offsetY, { steps: 20 });
  await page.mouse.move(to.x, to.y + offsetY + 2, { steps: 2 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('ボードに切り替えると、ステータスごとの列にカードが並ぶ', async ({ page }) => {
  await addTask(page, 'カード1');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  for (const name of ['未着手', '進行中', '完了', '保留']) {
    await expect(column(page, name)).toBeVisible();
  }
  await expect(
    column(page, '未着手').getByRole('button', { name: 'カード1', exact: true }),
  ).toBeVisible();
  await expect(column(page, '進行中').getByText('ここにカードを移動できます')).toBeVisible();

  await page.reload();
  await expect(column(page, '未着手')).toBeVisible();
});

test('マウスで別の列へ動かすとステータスが変わり、リロードしても残る', async ({ page }) => {
  await addTask(page, '動かすカード');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();

  await drag(
    page,
    page.getByRole('button', { name: '「動かすカード」を移動' }),
    column(page, '進行中'),
  );
  await expect(
    column(page, '進行中').getByRole('button', { name: '動かすカード', exact: true }),
  ).toBeVisible();
  await expect(column(page, '未着手').getByText('ここにカードを移動できます')).toBeVisible();

  await page.reload();
  await expect(
    column(page, '進行中').getByRole('button', { name: '動かすカード', exact: true }),
  ).toBeVisible();
});

test('マウスで同じ列の中の順番を入れ替えられる', async ({ page }) => {
  await addTask(page, 'カードA');
  await addTask(page, 'カードB');
  await addTask(page, 'カードC');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  const todo = column(page, '未着手');
  await expect(todo.getByRole('listitem')).toContainText(['カードA', 'カードB', 'カードC']);

  await drag(
    page,
    page.getByRole('button', { name: '「カードC」を移動' }),
    todo.getByRole('listitem').filter({ hasText: 'カードA' }),
    -10,
  );
  await expect(todo.getByRole('listitem')).toContainText(['カードC', 'カードA', 'カードB']);

  // 保存されたデータで確かめる（リスト表示は保存済みの内容を表示する）
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  const list = page.getByRole('list', { name: 'すべてのタスク' }).getByRole('listitem');
  await expect(list).toContainText(['カードC', 'カードA', 'カードB']);

  await page.reload();
  await expect(list).toContainText(['カードC', 'カードA', 'カードB']);
});

test('キーボードでも別の列へ動かせる', async ({ page }) => {
  await addTask(page, 'キーで動かす');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();

  const handle = page.getByRole('button', { name: '「キーで動かす」を移動' });
  await handle.focus();
  // dnd-kit は持ち上げた直後からキーを受け付けるまでに少し時間がかかる
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');

  await expect(
    column(page, '進行中').getByRole('button', { name: 'キーで動かす', exact: true }),
  ).toBeVisible();
});

test('完了の列へ動かすと完了になる', async ({ page }) => {
  // 失敗したときに原因がわかるよう、画面のエラーを集めておく
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });

  await addTask(page, '終わらせる');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await drag(
    page,
    page.getByRole('button', { name: '「終わらせる」を移動' }),
    column(page, '完了'),
  );
  await expect(
    column(page, '完了').getByRole('button', { name: '終わらせる', exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  const row = page.getByRole('list', { name: 'すべてのタスク' }).getByRole('listitem');
  await expect(
    page.getByRole('checkbox', { name: '「終わらせる」を未完了に戻す' }),
    `画面のエラー：${errors.join(' | ') || 'なし'}／行の内容：${(await row.allTextContents()).join(' | ')}`,
  ).toBeChecked();
});

test('カードの名前を押すと詳細パネルが開く', async ({ page }) => {
  await addTask(page, '詳しく見る');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await column(page, '未着手').getByRole('button', { name: '詳しく見る', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
    '詳しく見る',
  );
});
