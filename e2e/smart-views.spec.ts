import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

/** 今日から days 日後の日付（yyyy-MM-dd、ブラウザと同じ地域の時刻で） */
function dateFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function addTask(page: Page, title: string, due: string | null) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  if (due !== null) {
    await page.getByLabel(`「${title}」の期日`, { exact: true }).fill(due);
  }
}

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'メインメニュー' });
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await addTask(page, '去年の宿題', dateFromToday(-400));
  await addTask(page, '今日の買い物', dateFromToday(0));
  await addTask(page, 'いつかやる', null);
});

test('サイドバーには「期限切れ」だけが件数付きで出て、「今日」「今週」はない', async ({
  page,
}) => {
  await expect(
    nav(page).getByRole('link', { name: /^期限切れ\s*（未完了\s*1\s*件）$/ }),
  ).toBeVisible();
  await expect(nav(page).getByRole('link', { name: /^今日/ })).toHaveCount(0);
  await expect(nav(page).getByRole('link', { name: /^今週/ })).toHaveCount(0);

  // 前のアドレスは「すべてのタスク」へ移る
  await page.goto('./#/today');
  await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
});

test('「期限切れ」で完了にすると一覧と件数から消える', async ({ page }) => {
  await nav(page)
    .getByRole('link', { name: /^期限切れ/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: '期限切れ' })).toBeVisible();
  // 完了にすると一覧から消えるので、check() ではなく click() で押す
  await page.getByRole('checkbox', { name: '「去年の宿題」を完了にする' }).click();
  await expect(page.getByText('期限切れのタスクはありません')).toBeVisible();
  await expect(nav(page).getByRole('link', { name: '期限切れ', exact: true })).toBeVisible();
});
