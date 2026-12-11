import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * axe-core で WCAG 2.2 AA までの自動で調べられる項目を点検する。
 * 自動点検で見つかるのは一部なので、キーボード操作は keyboard.spec.ts で別に確かめる。
 */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// 色の移り変わりの途中で点検しないよう、動きを止める
test.use({ reducedMotion: 'reduce' });

// axe の点検は重く、CI のマシンが遅いと 30 秒を超えることがあるので、時間に余裕を持たせる
test.describe.configure({ timeout: 90_000 });

async function expectAccessible(page: Page, screen: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const problems = results.violations.map((violation) => {
    const targets = violation.nodes
      .slice(0, 3)
      .map((node) => node.target.join(' '))
      .join(' | ');
    return `${violation.id}（${violation.impact ?? '-'}）${violation.help} → ${targets}`;
  });
  expect(problems, `${screen}でアクセシビリティの問題が見つかりました`).toEqual([]);
}

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

/** 色々な状態のタスクを用意する（期限切れ・タグ付き・完了・ゴミ箱） */
async function seed(page: Page) {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
  await page.getByRole('button', { name: 'テーブル', exact: true }).click();
  await addTask(page, '資料を作る');
  await addTask(page, '請求書を送る');
  await addTask(page, '古いタスク');
  await page.getByLabel('「資料を作る」の優先度').selectOption({ label: '高' });
  await page.getByLabel('「資料を作る」の期日', { exact: true }).fill('2020-01-01');
  await page.getByLabel('「請求書を送る」のステータス').selectOption({ label: '完了' });
  await page.getByRole('button', { name: '「資料を作る」のタグを編集' }).click();
  await page.getByRole('textbox', { name: 'タグを追加' }).fill('仕事');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '「古いタスク」を削除' }).click();
  await expect(page.getByRole('table').getByRole('textbox', { name: /のタイトル$/ })).toHaveCount(
    2,
  );
}

test.describe('PC', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('すべてのタスク（テーブル・ボード・リスト・グループ）', async ({ page }) => {
    await seed(page);
    await expectAccessible(page, 'テーブル');

    await page.getByRole('button', { name: 'ボード', exact: true }).click();
    await expect(page.getByRole('region', { name: 'すべてのタスク' })).toBeVisible();
    await expectAccessible(page, 'ボード');

    await page.getByRole('button', { name: 'リスト', exact: true }).click();
    await page.getByLabel('グループ').selectOption({ label: 'ステータス' });
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    await expectAccessible(page, 'グループ化したリスト');
  });

  test('ダイアログとポップオーバー', async ({ page }) => {
    await seed(page);

    await page.getByRole('button', { name: /^フィルター/ }).click();
    await page.getByRole('button', { name: '条件を追加' }).click();
    await expectAccessible(page, 'フィルター');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /^並び替え/ }).click();
    await page.getByRole('button', { name: '並び替えを追加' }).click();
    await expectAccessible(page, '並び替え');
    await page.keyboard.press('Escape');

    await page.getByRole('heading', { level: 1 }).click();
    await page.keyboard.press('q');
    await expect(page.getByRole('dialog', { name: 'タスクを追加' })).toBeVisible();
    await expectAccessible(page, 'クイック追加');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: '「資料を作る」を開く' }).click();
    await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toBeVisible();
    await expectAccessible(page, 'タスク詳細パネル');
  });

  test('設定とビュー', async ({ page }) => {
    await seed(page);
    await page.getByRole('button', { name: 'ビューとして保存' }).click();
    await expectAccessible(page, 'ビュー名の入力');
    await page.getByRole('textbox', { name: 'ビューの名前', exact: true }).fill('仕事のタスク');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '仕事のタスク' })).toBeVisible();
    await page.getByRole('button', { name: 'リスト', exact: true }).click();
    await expect(page.getByText('未保存の変更があります')).toBeVisible();
    await expectAccessible(page, '保存したビュー');

    await page.getByRole('link', { name: '設定' }).click();
    await expect(page.getByRole('list', { name: 'ゴミ箱' })).toBeVisible();
    await expectAccessible(page, '設定');

    await page.getByRole('button', { name: '「完了」を削除' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expectAccessible(page, 'ステータスの削除確認');
  });
});

test.describe('スマホ', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('リスト・メニュー・詳細パネル', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: '新しいタスク' }).first().click();
    await page.keyboard.type('スマホのタスク');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('list', { name: 'すべてのタスク' })).toBeVisible();
    await expectAccessible(page, 'スマホのリスト');

    await page.getByRole('button', { name: 'メニューを開く' }).click();
    await expect(page.getByRole('dialog', { name: 'メニュー' })).toBeVisible();
    await expectAccessible(page, 'スマホのメニュー');
    await page.keyboard.press('Escape');

    await page
      .getByRole('list', { name: 'すべてのタスク' })
      .getByRole('button', { name: 'スマホのタスク', exact: true })
      .click();
    await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toBeVisible();
    await expectAccessible(page, 'スマホの詳細パネル');
  });
});
