import { expect, test, type Page } from '@playwright/test';
import { openTaskFromTable, selectedOption, titleField } from './taskTable';

test.use({ viewport: { width: 1280, height: 800 } });

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

function panel(page: Page) {
  return page.getByRole('dialog');
}

async function openPanel(page: Page, title: string) {
  await openTaskFromTable(page, title);
  await expect(panel(page).getByRole('textbox', { name: 'タイトル' })).toHaveValue(title);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('タスク名を押すと詳細パネルが開き、URL に残ってリロードしても開いたまま', async ({ page }) => {
  await addTask(page, '企画書を書く');
  await openPanel(page, '企画書を書く');
  await expect(page).toHaveURL(/[?&]task=/);

  await page.reload();
  await expect(panel(page).getByRole('textbox', { name: 'タイトル' })).toHaveValue('企画書を書く');

  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page).not.toHaveURL(/task=/);
});

test('パネルでタイトル・ステータス・優先度・期日を変えると一覧にも反映される', async ({ page }) => {
  await addTask(page, '旅行の準備');
  await openPanel(page, '旅行の準備');
  const p = panel(page);

  await p.getByRole('textbox', { name: 'タイトル' }).fill('旅行の荷造り');
  await p.getByRole('textbox', { name: 'タイトル' }).press('Enter');
  await p.getByLabel('ステータス').selectOption({ label: '進行中' });
  await p.getByLabel('優先度').selectOption({ label: '中' });
  await p.getByLabel('期日', { exact: true }).fill('2030-03-01');
  await p.getByLabel('期日の時刻').fill('09:00');

  await p.getByRole('button', { name: 'パネルを閉じる' }).click();
  await expect(p).toBeHidden();

  await expect(titleField(page, '旅行の荷造り')).toBeVisible();
  await expect(selectedOption(page, '「旅行の荷造り」のステータス')).toHaveText('進行中');
  await expect(selectedOption(page, '「旅行の荷造り」の優先度')).toHaveText('中');
  await expect(page.getByLabel('「旅行の荷造り」の期日', { exact: true })).toHaveValue(
    '2030-03-01',
  );
  await expect(page.getByLabel('「旅行の荷造り」の期日の時刻')).toHaveValue('09:00');
});

test('タグを作って付け外しでき、別のタスクでは候補として選べる', async ({ page }) => {
  await addTask(page, 'タスクA');
  await addTask(page, 'タスクB');

  await openPanel(page, 'タスクA');
  const tagInput = panel(page).getByRole('textbox', { name: 'タグを追加' });
  await tagInput.fill('仕事');
  await tagInput.press('Enter');
  await expect(panel(page).getByRole('button', { name: 'タグ「仕事」を外す' })).toBeVisible();
  await page.keyboard.press('Escape');

  await openPanel(page, 'タスクB');
  await panel(page).getByRole('textbox', { name: 'タグを追加' }).fill('仕');
  await panel(page).getByRole('button', { name: '仕事', exact: true }).click();
  const remove = panel(page).getByRole('button', { name: 'タグ「仕事」を外す' });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(remove).toBeHidden();
});

test('メモを Markdown で書くと自動で保存され、プレビューで表示される', async ({ page }) => {
  await addTask(page, '会議の準備');
  await openPanel(page, '会議の準備');
  const p = panel(page);

  await p
    .getByRole('textbox', { name: 'メモ（Markdown）' })
    .fill('## 議題\n\n- [ ] 予算の確認\n- **日程**を決める\n\n<script>alert(1)</script>');
  await p.getByRole('button', { name: 'プレビュー' }).click();
  await expect(p.getByRole('heading', { name: '議題' })).toBeVisible();
  await expect(p.getByRole('checkbox')).toBeVisible();
  await expect(p.locator('.markdown strong')).toHaveText('日程');
  // 生の HTML は要素として出力しない
  await expect(p.locator('.markdown script')).toHaveCount(0);

  // 閉じて開き直しても残っている（自動保存）
  await page.keyboard.press('Escape');
  await openPanel(page, '会議の準備');
  await expect(panel(page).getByRole('heading', { name: '議題' })).toBeVisible();
});

test('パネルから削除すると閉じて、「元に戻す」で戻せる', async ({ page }) => {
  await addTask(page, '不要なタスク');
  await openPanel(page, '不要なタスク');
  await panel(page).getByRole('button', { name: '削除' }).click();
  await expect(panel(page)).toBeHidden();

  await expect(page.getByText('タスクはまだありません')).toBeVisible();
  await page.getByRole('button', { name: '元に戻す' }).click();
  await expect(titleField(page, '不要なタスク')).toBeVisible();
});

test('存在しないタスクの URL ではその旨を表示する', async ({ page }) => {
  await page.goto('./#/?task=missing');
  await expect(panel(page).getByRole('heading', { name: 'タスクが見つかりません' })).toBeVisible();
});

test('帯の色は最初は自動で、詳細パネルで選び直せる', async ({ page }) => {
  await addTask(page, '色のタスク');
  await openPanel(page, '色のタスク');
  const colors = panel(page).getByRole('radiogroup', { name: '色' });
  await expect(colors.getByRole('radio', { name: '自動' })).toBeChecked();
  // 保存してから選択が変わるので、check() ではなく click() で押して、選ばれるのを待つ
  await colors.getByRole('radio', { name: 'ブルー' }).click();
  await expect(colors.getByRole('radio', { name: 'ブルー' })).toBeChecked();

  await page.reload();
  await expect(
    panel(page).getByRole('radiogroup', { name: '色' }).getByRole('radio', { name: 'ブルー' }),
  ).toBeChecked();
});
