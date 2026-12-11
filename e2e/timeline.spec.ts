import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

function iso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 今日から右へ動かせる日数（月末をまたぐと表示から外れるので、前へ動かす） */
const forward =
  new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() -
    new Date().getDate() >=
  2;
const delta = forward ? 2 : -2;

const nav = (page: Page) => page.getByRole('navigation', { name: 'メインメニュー' });
const timeline = (page: Page) => page.getByRole('region', { name: 'すべてのタスクのタイムライン' });
const row = (page: Page, name: string) => timeline(page).getByRole('group', { name });

async function addTask(page: Page, title: string, due?: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await dialog.getByRole('textbox', { name: 'タイトル' }).fill(title);
  if (due !== undefined) await dialog.getByLabel('期日').fill(due);
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog).toBeHidden();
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

async function datesOf(page: Page, title: string) {
  await timeline(page)
    .getByRole('button', { name: new RegExp(`^${title}`) })
    .click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue(title);
  const dates = {
    start: await panel.getByLabel('開始日', { exact: true }).inputValue(),
    due: await panel.getByLabel('期日', { exact: true }).inputValue(),
  };
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  return dates;
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await createProject(page, '引っ越し', '📦');
  await addTask(page, '見積もり', iso(0));
  await nav(page).getByRole('link', { name: 'すべてのタスク' }).click();
  await addTask(page, '日付なしの用事');
  await page.getByRole('button', { name: 'タイムライン', exact: true }).click();
  await expect(timeline(page)).toBeVisible();
});

test('タブはボード・カレンダー・タイムライン・リストの順で、プロジェクトごとの行に帯が出る', async ({
  page,
}) => {
  await expect(page.getByRole('group', { name: '表示形式' }).getByRole('button')).toHaveText([
    'ボード',
    'カレンダー',
    'タイムライン',
    'リスト',
  ]);
  await expect(row(page, '引っ越し').getByRole('button', { name: /^見積もり/ })).toBeVisible();
  await expect(
    row(page, 'プロジェクトなし').getByRole('button', { name: /^見積もり/ }),
  ).toHaveCount(0);

  // 期間の切り替え
  for (const name of ['2週', '3か月', '1か月']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(row(page, '引っ越し').getByRole('button', { name: /^見積もり/ })).toBeVisible();
  }
});

test('日付のないタスクは行に件数が出て、押すと一覧から開ける', async ({ page }) => {
  await row(page, 'プロジェクトなし')
    .getByRole('button', { name: 'プロジェクトなしの日付なしのタスク 1 件' })
    .click();
  await page.getByRole('button', { name: '日付なしの用事' }).click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
    '日付なしの用事',
  );
});

test('キーボードで帯を動かすと、日付とプロジェクトが変わる', async ({ page }) => {
  const bar = row(page, '引っ越し').getByRole('button', { name: /^見積もり/ });
  await bar.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press(forward ? 'ArrowRight' : 'ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');

  await expect(
    row(page, 'プロジェクトなし').getByRole('button', { name: /^見積もり/ }),
  ).toBeVisible();
  const dates = await datesOf(page, '見積もり');
  expect(dates.due).toBe(iso(forward ? 1 : -1));
});

test('端のつまみで期日を動かすと、期間が伸びる', async ({ page }) => {
  const handle = page.getByRole('button', {
    name: forward ? '「見積もり」の期日を変える' : '「見積もり」の開始日を変える',
  });
  await handle.focus();
  await page.keyboard.press('Space');
  for (let i = 0; i < 2; i += 1) await page.keyboard.press(forward ? 'ArrowRight' : 'ArrowLeft');
  await page.keyboard.press('Space');

  const dates = await datesOf(page, '見積もり');
  expect(dates).toEqual(
    forward ? { start: iso(0), due: iso(delta) } : { start: iso(delta), due: iso(0) },
  );
});
