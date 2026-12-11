import { expect, test, type Page } from '@playwright/test';

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

function table(page: Page) {
  return page.getByRole('table', { name: 'すべてのタスク' });
}

test.describe('PC', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('タスクはまだありません')).toBeVisible();
  });

  test('PC では最初から「リスト」（表）で表示され、旧テーブル・旧リストのボタンはない', async ({
    page,
  }) => {
    await addTask(page, '表のタスク');
    await expect(page.getByRole('button', { name: 'テーブル', exact: true })).toHaveCount(0);
    await expect(page.getByRole('group', { name: '表示形式' }).getByRole('button')).toHaveText([
      'ボード',
      'カレンダー',
      'タイムライン',
      'リスト',
    ]);
    await expect(page.getByRole('button', { name: 'リスト', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    for (const name of ['タイトル', 'ステータス', '優先度', '期日', 'タグ']) {
      await expect(table(page).getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(
      table(page).getByRole('textbox', { name: '「表のタスク」のタイトル' }),
    ).toBeVisible();
  });

  test('セルでタイトルを直接書き換えられる（Esc で取り消し）', async ({ page }) => {
    await addTask(page, '元の名前');
    const input = table(page).getByRole('textbox', { name: '「元の名前」のタイトル' });
    await input.fill('新しい名前');
    await input.press('Enter');
    await expect(
      table(page).getByRole('textbox', { name: '「新しい名前」のタイトル' }),
    ).toHaveValue('新しい名前');

    const renamed = table(page).getByRole('textbox', { name: '「新しい名前」のタイトル' });
    await renamed.fill('取り消す名前');
    await renamed.press('Escape');
    await expect(renamed).toHaveValue('新しい名前');

    await page.reload();
    await expect(
      table(page).getByRole('textbox', { name: '「新しい名前」のタイトル' }),
    ).toBeVisible();
  });

  test('ステータス・優先度・期日をセルで変えられ、過ぎた期日は期限切れになる', async ({ page }) => {
    await addTask(page, '請求');
    const t = table(page);
    await t.getByLabel('「請求」のステータス').selectOption({ label: '進行中' });
    await t.getByLabel('「請求」の優先度').selectOption({ label: '高' });
    const due = t.getByLabel('「請求」の期日', { exact: true });
    await due.fill('2020-01-01');
    await expect(due).toHaveAttribute('aria-invalid', 'true');
    await t.getByLabel('「請求」の期日の時刻').fill('18:30');

    await page.reload();
    await expect(t.getByLabel('「請求」のステータス')).toHaveValue(/.+/);
    await expect(t.getByLabel('「請求」のステータス').locator('option:checked')).toHaveText(
      '進行中',
    );
    await expect(t.getByLabel('「請求」の優先度').locator('option:checked')).toHaveText('高');
    await expect(t.getByLabel('「請求」の期日の時刻')).toHaveValue('18:30');
  });

  test('完了のチェックで完了にでき、完了日時の列に記録される', async ({ page }) => {
    await addTask(page, '提出');
    await page.getByRole('button', { name: '表示する列' }).click();
    await page.getByRole('checkbox', { name: '完了日時' }).check();
    await page.keyboard.press('Escape');

    await table(page).getByRole('checkbox', { name: '「提出」を完了にする' }).click();
    await expect(
      table(page).getByRole('checkbox', { name: '「提出」を未完了に戻す' }),
    ).toBeChecked();
    await expect(table(page).getByText(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/)).toBeVisible();
  });

  test('表示する列を選べて、リロードしても残る（タイトルは外せない）', async ({ page }) => {
    await addTask(page, '列のテスト');
    await page.getByRole('button', { name: '表示する列' }).click();
    await expect(page.getByRole('checkbox', { name: /タイトル/ })).toBeDisabled();
    await page.getByRole('checkbox', { name: '開始日' }).check();
    await page.getByRole('checkbox', { name: '優先度' }).uncheck();
    await page.keyboard.press('Escape');

    await expect(table(page).getByRole('columnheader', { name: '開始日' })).toBeVisible();
    await expect(table(page).getByRole('columnheader', { name: '優先度' })).toHaveCount(0);

    await page.reload();
    await expect(table(page).getByRole('columnheader', { name: '開始日' })).toBeVisible();
    await expect(table(page).getByRole('columnheader', { name: '優先度' })).toHaveCount(0);
  });

  test('タグのセルからタグを付けられる', async ({ page }) => {
    await addTask(page, 'タグのテスト');
    await table(page).getByRole('button', { name: '「タグのテスト」のタグを編集' }).click();
    const input = page.getByRole('textbox', { name: 'タグを追加' });
    await input.fill('急ぎ');
    await input.press('Enter');
    await expect(page.getByRole('button', { name: 'タグ「急ぎ」を外す' })).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(
      table(page).getByRole('button', { name: '「タグのテスト」のタグを編集' }),
    ).toContainText('急ぎ');
  });

  test('「開く」ボタンで詳細パネルが開く', async ({ page }) => {
    await addTask(page, 'パネルで見る');
    await table(page).getByRole('button', { name: '「パネルで見る」を開く' }).click();
    await expect(page.getByRole('dialog').getByRole('textbox', { name: 'タイトル' })).toHaveValue(
      'パネルで見る',
    );
  });

  test('表示形式を切り替えても、リロードすると選んだ形のまま', async ({ page }) => {
    await addTask(page, '切り替え');
    await page.getByRole('button', { name: 'ボード', exact: true }).click();
    await expect(page.getByRole('button', { name: '表示する列' })).toBeHidden();
    await page.reload();
    await expect(table(page)).toBeHidden();

    await page.getByRole('button', { name: 'リスト', exact: true }).click();
    await expect(table(page)).toBeVisible();
    await page.reload();
    await expect(table(page)).toBeVisible();
  });

  test('表示形式のタブは画面上部にあり、Inbox や設定からでも選べる', async ({ page }) => {
    await addTask(page, 'どこからでも');
    const nav = page.getByRole('navigation', { name: 'メインメニュー' });
    await page.getByRole('link', { name: '設定' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();
    await page.getByRole('button', { name: 'ボード', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'すべてのタスク' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'ボード', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(table(page)).toBeHidden();

    await nav.getByRole('link', { name: /^Inbox/ }).click();
    await page.getByRole('button', { name: 'リスト', exact: true }).click();
    await expect(table(page)).toBeVisible();
  });

  test('以前「リスト」表示を選んでいた人も、表で表示される', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem(
        'kinari:display',
        JSON.stringify({ state: { layout: 'list' }, version: 1 }),
      );
    });
    await page.reload();
    await addTask(page, '前の設定');
    await expect(table(page)).toBeVisible();
  });
});

test.describe('画面の幅に収まる', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('既定の列では、テーブルが横にスクロールしない', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('heading', { level: 1 }).click();
    await page.keyboard.press('q');
    await page.keyboard.type('とても長いタイトルのタスク'.repeat(6));
    await page.keyboard.press('Enter');
    const scroller = table(page).locator('..');
    const overflow = await scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe('スマホ', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('スマホでは表が収まらないので、「リスト」を 1 行ずつの形で表示する', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: '新しいタスク' }).first().click();
    await page.keyboard.type('スマホのタスク');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('list', { name: 'すべてのタスク' })).toBeVisible();
    await expect(table(page)).toBeHidden();
  });
});
