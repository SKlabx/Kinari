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

/** ボードのカード（カード全体がボタン。押すと詳細が開き、つかむと動かせる） */
function card(page: Page, title: string) {
  return page
    .getByRole('region', { name: 'すべてのタスク' })
    .getByRole('button', { name: title, exact: true });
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
  // ドロップ直後は、dnd-kit が次のクリックを 1 回無視し、保存もまだ終わっていない。
  // 人の操作ではありえない速さで次の操作をしないよう、少し待つ
  await page.waitForTimeout(500);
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

  await drag(page, card(page, '動かすカード'), column(page, '進行中'));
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
    card(page, 'カードC'),
    todo.getByRole('listitem').filter({ hasText: 'カードA' }),
    -10,
  );
  await expect(todo.getByRole('listitem')).toContainText(['カードC', 'カードA', 'カードB']);

  // 保存されたデータで確かめる（リストは保存済みの順に表示する）
  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  const titles = () =>
    page
      .getByRole('table', { name: 'すべてのタスク' })
      .getByRole('textbox', { name: /のタイトル$/ })
      .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
  await expect.poll(titles).toEqual(['カードC', 'カードA', 'カードB']);

  await page.reload();
  await expect.poll(titles).toEqual(['カードC', 'カードA', 'カードB']);
});

test('キーボードでも別の列へ動かせる', async ({ page }) => {
  await addTask(page, 'キーで動かす');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();

  await card(page, 'キーで動かす').focus();
  // dnd-kit は持ち上げた直後からキーを受け付けるまでに少し時間がかかる
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);

  await expect(
    column(page, '進行中').getByRole('button', { name: 'キーで動かす', exact: true }),
  ).toBeVisible();
});

test('完了の列へ動かすと完了になる', async ({ page }) => {
  await addTask(page, '終わらせる');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await drag(page, card(page, '終わらせる'), column(page, '完了'));
  await expect(
    column(page, '完了').getByRole('button', { name: '終わらせる', exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'リスト', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: '「終わらせる」を未完了に戻す' })).toBeChecked();
});

test('カードを押すと詳細パネルが開き、閉じるとカードにフォーカスが戻る', async ({ page }) => {
  await addTask(page, '詳しく見る');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await card(page, '詳しく見る').click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue('詳しく見る');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(card(page, '詳しく見る')).toBeFocused();

  // キーボードでは Enter で開く
  await page.keyboard.press('Enter');
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue('詳しく見る');
});

test('つかんで動かしたときは詳細パネルを開かない', async ({ page }) => {
  await addTask(page, '開かずに動かす');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  await drag(page, card(page, '開かずに動かす'), column(page, '保留'));
  await expect(column(page, '保留').getByRole('button', { name: '開かずに動かす' })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('列は横にスクロールしなくても、すべて画面に収まる', async ({ page }) => {
  await addTask(page, '幅の確認');
  await page.getByRole('button', { name: 'ボード', exact: true }).click();
  const board = page.getByRole('region', { name: 'すべてのタスク' });
  const overflow = await board.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const viewport = page.viewportSize();
  for (const name of ['未着手', '進行中', '完了', '保留']) {
    const box = await column(page, name).boundingBox();
    expect(box).not.toBeNull();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
  }
});
