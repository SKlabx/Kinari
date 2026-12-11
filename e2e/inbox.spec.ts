import { expect, test, type Page } from '@playwright/test';
import { selectedOption } from './taskTable';

test.use({ viewport: { width: 1280, height: 800 } });

async function addTask(page: Page, title: string, priority?: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await dialog.getByRole('textbox', { name: 'タイトル' }).fill(title);
  if (priority !== undefined) await dialog.getByLabel('優先度').selectOption({ label: priority });
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog).toBeHidden();
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'メインメニュー' });
const question = (page: Page) => page.getByRole('group', { name: /段階 \d／\d/ });

async function openInbox(page: Page) {
  await nav(page)
    .getByRole('link', { name: /^Inbox/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
}

async function openAllTasks(page: Page) {
  await nav(page).getByRole('link', { name: 'すべてのタスク' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('優先度を決めずに追加すると Inbox に入り、すべて「はい」なら優先度「高」になる', async ({
  page,
}) => {
  await addTask(page, '思いついたこと');
  await addTask(page, '決めてあること', '中');
  await expect(
    nav(page).getByRole('link', { name: /^Inbox\s*（未仕分け\s*1\s*件）$/ }),
  ).toBeVisible();

  await openInbox(page);
  await expect(page.getByRole('heading', { level: 2, name: '思いついたこと' })).toBeVisible();
  await expect(page.getByRole('list', { name: '未仕分けのタスク' })).not.toContainText(
    '決めてあること',
  );

  await expect(question(page)).toContainText('実行する必要があるか');
  await page.getByRole('button', { name: 'はい', exact: true }).click();
  await expect(question(page)).toContainText('重要度は高いか');
  await page.getByRole('button', { name: 'はい', exact: true }).click();
  await expect(question(page)).toContainText('期限は近いか');
  await page.getByRole('button', { name: 'はい', exact: true }).click();

  await expect(page.getByText('「思いついたこと」を優先度「高」にしました')).toBeVisible();
  await expect(page.getByText('Inbox は空です')).toBeVisible();

  await openAllTasks(page);
  await expect(selectedOption(page, '「思いついたこと」の優先度')).toHaveText('高');
});

test('最初の段階で「いいえ」なら低、途中の段階で「いいえ」なら中。「元に戻す」で Inbox に戻る', async ({
  page,
}) => {
  await addTask(page, '一つ目');
  await addTask(page, '二つ目');
  await openInbox(page);

  await expect(page.getByRole('heading', { level: 2, name: '一つ目' })).toBeVisible();
  await page.getByRole('button', { name: 'いいえ', exact: true }).click();
  await expect(page.getByText('「一つ目」を優先度「低」にしました')).toBeVisible();

  await expect(page.getByRole('heading', { level: 2, name: '二つ目' })).toBeVisible();
  await page.getByRole('button', { name: 'はい', exact: true }).click();
  await page.getByRole('button', { name: 'いいえ', exact: true }).click();
  await expect(page.getByText('「二つ目」を優先度「中」にしました')).toBeVisible();
  await expect(page.getByText('Inbox は空です')).toBeVisible();

  await page
    .getByRole('listitem')
    .filter({ hasText: '「二つ目」を優先度「中」にしました' })
    .getByRole('button', { name: '元に戻す' })
    .click();
  await expect(page.getByRole('heading', { level: 2, name: '二つ目' })).toBeVisible();

  await openAllTasks(page);
  await expect(selectedOption(page, '「一つ目」の優先度')).toHaveText('低');
  await expect(selectedOption(page, '「二つ目」の優先度')).toHaveText('—');
});

test('後回しにすると次のタスクへ進み、最後に「もう一度仕分ける」で戻れる', async ({ page }) => {
  await addTask(page, 'あとで考える');
  await openInbox(page);
  await page.getByRole('button', { name: '後回し' }).click();
  await expect(page.getByText('後回しにしたタスクが 1 件あります')).toBeVisible();
  await page.getByRole('button', { name: 'もう一度仕分ける' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'あとで考える' })).toBeVisible();
});

test('設定で段階の問いを書き換え・追加でき、Inbox に反映される', async ({ page }) => {
  await page.getByRole('link', { name: '設定' }).click();
  const stages = page.getByRole('list', { name: '仕分けの段階' });
  await expect(stages.getByRole('listitem')).toHaveCount(3);

  const first = page.getByRole('textbox', { name: '段階 1 の問い' });
  await first.fill('本当に必要か');
  await first.press('Enter');
  await page.getByRole('textbox', { name: '新しい段階の問い' }).fill('費用は小さいか');
  await page.getByRole('button', { name: '段階を追加' }).click();
  await expect(stages.getByRole('listitem')).toHaveCount(4);
  await page.getByRole('button', { name: '段階 4 を上へ' }).click();
  await expect(page.getByRole('textbox', { name: '段階 3 の問い' })).toHaveValue('費用は小さいか');

  await page.reload();
  await expect(page.getByRole('textbox', { name: '段階 1 の問い' })).toHaveValue('本当に必要か');

  await openAllTasks(page);
  await addTask(page, '新しい段階で仕分ける');
  await openInbox(page);
  await expect(question(page)).toContainText('段階 1／4');
  await expect(question(page)).toContainText('本当に必要か');
  await expect(page.getByRole('list', { name: '仕分けの段階' })).toContainText('費用は小さいか');
});
