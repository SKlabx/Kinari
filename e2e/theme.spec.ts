import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

// axe の点検は重く、CI のマシンが遅いと 30 秒を超えることがあるので、時間に余裕を持たせる
test.describe.configure({ timeout: 90_000 });

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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

const html = (page: Page) => page.locator('html');

test('設定でダークを選ぶと切り替わり、読み込み直しても残る', async ({ page }) => {
  await page.goto('./#/settings');
  await expect(html(page)).not.toHaveClass(/dark/);
  await page.getByRole('radio', { name: 'ダーク' }).check();
  await expect(html(page)).toHaveClass(/dark/);
  await page.reload();
  await expect(html(page)).toHaveClass(/dark/);
  await expect(page.getByRole('radio', { name: 'ダーク' })).toBeChecked();

  await page.getByRole('radio', { name: 'ライト' }).check();
  await expect(html(page)).not.toHaveClass(/dark/);
});

test.describe('OS がダークのとき', () => {
  test.use({ colorScheme: 'dark' });

  test('「システムに合わせる」ならダークになり、色のコントラストも保たれる', async ({ page }) => {
    await page.goto('./');
    await expect(html(page)).toHaveClass(/dark/);

    await page.getByRole('button', { name: 'テーブル', exact: true }).click();
    await page.getByRole('heading', { level: 1 }).click();
    await page.keyboard.press('q');
    await page.keyboard.type('暗い画面のタスク');
    await page.keyboard.press('Enter');
    await page.getByLabel('「暗い画面のタスク」の優先度').selectOption({ label: '高' });
    await page.getByLabel('「暗い画面のタスク」の期日', { exact: true }).fill('2020-01-01');
    await page.getByRole('button', { name: '「暗い画面のタスク」のタグを編集' }).click();
    await page.getByRole('textbox', { name: 'タグを追加' }).fill('仕事');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expectAccessible(page, 'ダークのテーブル');

    await page.getByRole('button', { name: 'ボード', exact: true }).click();
    await expectAccessible(page, 'ダークのボード');

    await page.getByRole('button', { name: 'カレンダー', exact: true }).click();
    await expectAccessible(page, 'ダークのカレンダー');

    await page.getByRole('link', { name: '設定' }).click();
    await expect(page.getByRole('radio', { name: 'システムに合わせる' })).toBeChecked();
    await expectAccessible(page, 'ダークの設定');

    await page.getByRole('radio', { name: 'ライト' }).check();
    await expect(html(page)).not.toHaveClass(/dark/);
  });
});
