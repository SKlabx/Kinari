import { expect, test, type Page } from '@playwright/test';
import { selectedOption } from './taskTable';

test.use({ viewport: { width: 1280, height: 800 } });

function dateFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function addTask(
  page: Page,
  title: string,
  options: { priority?: string; due?: string } = {},
) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await dialog.getByRole('textbox', { name: 'タイトル' }).fill(title);
  if (options.priority !== undefined) {
    await dialog.getByLabel('優先度').selectOption({ label: options.priority });
  }
  if (options.due !== undefined) await dialog.getByLabel('期日').fill(options.due);
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog).toBeHidden();
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'メインメニュー' });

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

/** いま聞かれている質問に答える（質問文を確かめてから） */
async function reply(page: Page, question: string, yes: boolean) {
  const group = page.getByRole('group', { name: question });
  await expect(group).toBeVisible();
  await group.getByRole('button', { name: yes ? 'はい' : 'いいえ', exact: true }).click();
}

const G1 = 'このタスクは実行する必要がありますか？';
const G2 = '2分以内に完了できますか？';
const U1 = '期限は3日以内、または既に過ぎていますか？';
const U2 = 'このタスクの完了を待っている人、または停止している作業はありますか？';
const I1 = '目標や担当業務、生活上の責任に直接関係しますか？';
const I2 = '1か月間手をつけなかった場合、不利益や損失が生じますか？';
const D1 = '他の人に依頼できますか？';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('優先度を決めずに追加すると Inbox に入り、2 分で終わるものは「今すぐ実行」になる', async ({
  page,
}) => {
  await addTask(page, 'すぐ終わる');
  await addTask(page, '決めてあること', { priority: '中' });
  await expect(
    nav(page).getByRole('link', { name: /^Inbox\s*（未仕分け\s*1\s*件）$/ }),
  ).toBeVisible();

  await openInbox(page);
  await expect(page.getByRole('heading', { level: 2, name: 'すぐ終わる' })).toBeVisible();
  await reply(page, G1, true);
  await reply(page, G2, true);
  await expect(page.getByRole('group', { name: '今すぐ実行' })).toBeVisible();
  await page.getByRole('button', { name: 'この内容で仕分ける' }).click();
  await expect(page.getByText('「すぐ終わる」を「今すぐ実行」に仕分けました')).toBeVisible();
  await expect(page.getByText('Inbox は空です')).toBeVisible();

  await openAllTasks(page);
  await expect(selectedOption(page, '「すぐ終わる」の優先度')).toHaveText('高');
  await expect(selectedOption(page, '「すぐ終わる」のステータス')).toHaveText('進行中');
  await expect(page.getByLabel('「すぐ終わる」の期日', { exact: true })).toHaveValue(
    dateFromToday(0),
  );
});

test('緊急ではなく重要なら「計画」。実施日を入れるまで確定できない', async ({ page }) => {
  await addTask(page, '資格の勉強');
  await openInbox(page);
  await reply(page, G1, true);
  await reply(page, G2, false);
  await reply(page, U1, false);
  await reply(page, U2, false);
  await reply(page, I1, true);

  const confirm = page.getByRole('button', { name: '計画として確定' });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('実施日（開始日）').fill(dateFromToday(10));
  await confirm.click();
  await expect(
    page.getByText('「資格の勉強」を「計画（実施日を設定）」に仕分けました'),
  ).toBeVisible();

  await openAllTasks(page);
  await expect(selectedOption(page, '「資格の勉強」の優先度')).toHaveText('中');
  await page.getByRole('button', { name: '「資格の勉強」を開く' }).click();
  await expect(page.getByRole('dialog').getByLabel('開始日', { exact: true })).toHaveValue(
    dateFromToday(10),
  );
});

test('期日があれば緊急度は自動で判定し、緊急だが重要でないものは依頼かすき間時間に分ける', async ({
  page,
}) => {
  await addTask(page, '書類の回収', { due: dateFromToday(1) });
  await openInbox(page);
  await reply(page, G1, true);
  await reply(page, G2, false);
  // U1 は聞かれず、重要度へ進む
  await expect(page.getByRole('list', { name: 'これまでの回答' })).toContainText(
    '期日から自動で判定',
  );
  await reply(page, I1, false);
  await reply(page, I2, false);
  await reply(page, D1, true);
  await expect(page.getByRole('group', { name: '依頼する' })).toBeVisible();
  await page.getByRole('button', { name: 'この内容で仕分ける' }).click();
  await expect(page.getByText('「書類の回収」を「依頼する」に仕分けました')).toBeVisible();

  await openAllTasks(page);
  await expect(page.getByRole('button', { name: '「書類の回収」のタグを編集' })).toContainText(
    '依頼',
  );
});

test('実行しないものはメモとして残せ、「元に戻す」で Inbox に戻る', async ({ page }) => {
  await addTask(page, '参考のリンク');
  await openInbox(page);
  await reply(page, G1, false);
  await page.getByRole('button', { name: 'メモとして残す' }).click();
  await expect(page.getByText('Inbox は空です')).toBeVisible();

  await page
    .getByRole('listitem')
    .filter({ hasText: '「参考のリンク」を「メモとして残す」に仕分けました' })
    .getByRole('button', { name: '元に戻す' })
    .click();
  await expect(page.getByRole('heading', { level: 2, name: '参考のリンク' })).toBeVisible();

  await reply(page, G1, false);
  await page.getByRole('button', { name: 'メモとして残す' }).click();
  await openAllTasks(page);
  await expect(
    page.getByRole('checkbox', { name: '「参考のリンク」を未完了に戻す' }),
  ).toBeChecked();
  await expect(page.getByRole('button', { name: '「参考のリンク」のタグを編集' })).toContainText(
    'メモ',
  );
});

test('「1 つ戻る」で答えをやり直せ、「後回し」で次へ進める', async ({ page }) => {
  await addTask(page, '迷うタスク');
  await openInbox(page);
  await reply(page, G1, true);
  await expect(page.getByRole('group', { name: G2 })).toBeVisible();
  await page.getByRole('button', { name: '1 つ戻る' }).click();
  await expect(page.getByRole('group', { name: G1 })).toBeVisible();

  await page.getByRole('button', { name: '後回し' }).click();
  await expect(page.getByText('後回しにしたタスクが 1 件あります')).toBeVisible();
  await page.getByRole('button', { name: 'もう一度仕分ける' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '迷うタスク' })).toBeVisible();
});

test('一覧から選んだタスクを先に仕分けられる', async ({ page }) => {
  await addTask(page, '先に追加');
  await addTask(page, 'あとで追加');
  await openInbox(page);
  await expect(page.getByRole('heading', { level: 2, name: '先に追加' })).toBeVisible();

  await page.getByRole('button', { name: '「あとで追加」を仕分ける' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'あとで追加' })).toBeVisible();
  await expect(page.getByRole('button', { name: '「あとで追加」を仕分ける' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await reply(page, G1, true);
  await reply(page, G2, true);
  await page.getByRole('button', { name: 'この内容で仕分ける' }).click();
  await expect(page.getByText('「あとで追加」を「今すぐ実行」に仕分けました')).toBeVisible();

  // 残ったタスクに戻る。一覧から詳細も開ける
  await expect(page.getByRole('heading', { level: 2, name: '先に追加' })).toBeVisible();
  await page
    .getByRole('list', { name: '未仕分けのタスク' })
    .getByRole('button', { name: '「先に追加」の詳細を開く' })
    .click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
    '先に追加',
  );
});

test('仕分け中のタスクや一覧のタスクをダブルクリックすると詳細が開く', async ({ page }) => {
  await addTask(page, 'ダブルクリック');
  await openInbox(page);
  await page.getByRole('heading', { level: 2, name: 'ダブルクリック' }).dblclick();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue('ダブルクリック');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  await page.getByRole('button', { name: '「ダブルクリック」を仕分ける' }).dblclick();
  await expect(panel.getByRole('textbox', { name: 'タイトル' })).toHaveValue('ダブルクリック');
});
