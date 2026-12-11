import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainError, type DomainErrorCode } from '../../domain/errors';
import { MAX_SUBTASK_DEPTH } from '../../domain/hierarchy';
import type { ID, StatusDef, Task } from '../../domain/types';
import { createId } from '../../lib/id';
import type { Repositories } from '../repositories';
import { SCHEMA_VERSION, createDexieRepositories, openKinariDB, type KinariDB } from './index';

const DAY = 24 * 60 * 60 * 1000;

let db: KinariDB;
let repos: Repositories;
let clock: number;

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 1, 9, 0, 0);
  db = openKinariDB(`kinari-test-${createId()}`);
  await db.open();
  repos = createDexieRepositories(db, { now: () => new Date(clock), createId });
});

afterEach(async () => {
  await db.delete();
});

function advance(ms: number): void {
  clock += ms;
}

async function expectDomainError(promise: Promise<unknown>, code: DomainErrorCode): Promise<void> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(DomainError);
  expect((error as DomainError).code).toBe(code);
}

async function statusByName(name: string): Promise<StatusDef> {
  const status = (await repos.statuses.list()).find((s) => s.name === name);
  if (!status) throw new Error(`ステータス「${name}」がありません`);
  return status;
}

describe('データベース', () => {
  it('スキーマのバージョンが SCHEMA_VERSION と一致する', () => {
    expect(db.verno).toBe(SCHEMA_VERSION);
  });

  it('初回は既定のステータスが 4 つ作られる', async () => {
    const statuses = await repos.statuses.list();
    expect(statuses.map((s) => [s.name, s.category])).toEqual([
      ['未着手', 'todo'],
      ['進行中', 'in_progress'],
      ['完了', 'done'],
      ['保留', 'on_hold'],
    ]);
  });

  it('開き直しても既定のステータスは増えない', async () => {
    const name = db.name;
    db.close();
    db = openKinariDB(name);
    await db.open();
    expect(await db.statuses.count()).toBe(4);
  });

  it('v2 のデータベースを開くと、ビューを消し、タスクは仕分け済みにして段階を用意する', async () => {
    const name = `kinari-v2-${createId()}`;
    const old = new Dexie(name);
    old.version(2).stores({
      tasks: 'id, statusId, projectId, parentId, dueDate, deletedAt, *tagIds',
      statuses: 'id',
      tags: 'id',
      projects: 'id',
      views: 'id',
    });
    await old.open();
    await old.table('tasks').add({ id: 't1', title: '古いタスク', tagIds: [] });
    await old.table('views').add({ id: 'v1', name: '古いビュー' });
    old.close();

    const upgraded = openKinariDB(name);
    await upgraded.open();
    expect(upgraded.tables.map((table) => table.name)).not.toContain('views');
    expect((await upgraded.tasks.get('t1'))?.inbox).toBe(false);
    expect(await upgraded.triageStages.count()).toBe(3);
    await upgraded.delete();
  });
});

describe('タスク', () => {
  it('作成すると既定のステータスで、末尾に追加される', async () => {
    const first = await repos.tasks.create({ title: '1 つ目' });
    const second = await repos.tasks.create({ title: '2 つ目' });
    expect(first.statusId).toBe((await statusByName('未着手')).id);
    expect(second.order).toBeGreaterThan(first.order);
    expect((await repos.tasks.list()).map((t) => t.title)).toEqual(['1 つ目', '2 つ目']);
  });

  it('更新は即時に保存され、完了にすると completedAt が入る', async () => {
    const task = await repos.tasks.create({ title: '請求書を送る' });
    advance(DAY);
    const done = await repos.tasks.update(task.id, { statusId: (await statusByName('完了')).id });
    expect(done.completedAt).toBe(new Date(clock).toISOString());
    expect(await repos.tasks.get(task.id)).toEqual(done);
  });

  it('不正な値では保存しない', async () => {
    const task = await repos.tasks.create({ title: 'テスト' });
    await expectDomainError(repos.tasks.update(task.id, { dueDate: '2026-02-30' }), 'validation');
    expect((await repos.tasks.get(task.id))?.dueDate).toBeNull();
  });

  it('存在しないタスクの更新はエラー', async () => {
    await expectDomainError(repos.tasks.update('missing', { title: 'x' }), 'not-found');
  });
});

describe('繰り返しタスク', () => {
  // 時計は 2026-12-01（火）
  const weekly = { frequency: 'weekly' as const, interval: 1, weekdays: [1 as const] };

  it('期日がないと繰り返しは設定されない', async () => {
    const task = await repos.tasks.create({ title: 'ゴミ出し', recurrence: weekly });
    expect(task.recurrence).toBeNull();
  });

  it('完了にすると、次回分を作ってルールを移す（期日・開始日・メモ・タグを引き継ぐ）', async () => {
    const done = await statusByName('完了');
    const tag = await repos.tags.create({ name: '家', color: 'green' });
    const task = await repos.tasks.create({
      title: '週次の振り返り',
      dueDate: '2026-11-30',
      dueTime: '18:00',
      startDate: '2026-11-28',
      body: 'メモ',
      tagIds: [tag.id],
      recurrence: weekly,
    });
    advance(DAY);
    const completed = await repos.tasks.update(task.id, { statusId: done.id });
    expect(completed.recurrence).toBeNull();
    expect(completed.completedAt).not.toBeNull();

    const following = (await repos.tasks.list()).find((t) => t.recurrenceSourceId === task.id);
    expect(following).toMatchObject({
      title: '週次の振り返り',
      dueDate: '2026-12-07',
      dueTime: '18:00',
      startDate: '2026-12-05',
      body: 'メモ',
      tagIds: [tag.id],
      recurrence: weekly,
      completedAt: null,
    });
    expect(following?.statusId).not.toBe(done.id);
  });

  it('完了を取り消すと、手つかずの次回分は消えてルールが戻る', async () => {
    const done = await statusByName('完了');
    const todo = await statusByName('未着手');
    const task = await repos.tasks.create({
      title: '水やり',
      dueDate: '2026-12-01',
      recurrence: weekly,
    });
    await repos.tasks.update(task.id, { statusId: done.id });
    expect(await repos.tasks.list()).toHaveLength(2);

    advance(1000);
    const undone = await repos.tasks.update(task.id, { statusId: todo.id });
    expect(undone.recurrence).toEqual(weekly);
    expect(await repos.tasks.list()).toHaveLength(1);
  });

  it('次回分を編集したあとなら、完了を取り消しても残す', async () => {
    const done = await statusByName('完了');
    const todo = await statusByName('未着手');
    const task = await repos.tasks.create({
      title: '水やり',
      dueDate: '2026-12-01',
      recurrence: weekly,
    });
    await repos.tasks.update(task.id, { statusId: done.id });
    const following = (await repos.tasks.list()).find((t) => t.recurrenceSourceId === task.id);
    if (!following) throw new Error('次回分がありません');
    advance(1000);
    await repos.tasks.update(following.id, { title: '水やり（多め）' });
    const undone = await repos.tasks.update(task.id, { statusId: todo.id });
    expect(undone.recurrence).toBeNull();
    expect(await repos.tasks.list()).toHaveLength(2);
  });
});

describe('サブタスク', () => {
  it(`${String(MAX_SUBTASK_DEPTH)} 階層までは作れ、それより深くは作れない`, async () => {
    let parentId: ID | null = null;
    for (let depth = 0; depth <= MAX_SUBTASK_DEPTH; depth += 1) {
      const task: Task = await repos.tasks.create({ title: `深さ ${String(depth)}`, parentId });
      parentId = task.id;
    }
    await expectDomainError(repos.tasks.create({ title: '深すぎる', parentId }), 'invalid-parent');
  });

  it('自分の子孫の下には移動できない', async () => {
    const parent = await repos.tasks.create({ title: '親' });
    const child = await repos.tasks.create({ title: '子', parentId: parent.id });
    await expectDomainError(
      repos.tasks.update(parent.id, { parentId: child.id }),
      'invalid-parent',
    );
  });

  it('ゴミ箱にある親の下には作れない', async () => {
    const parent = await repos.tasks.create({ title: '親' });
    await repos.tasks.softDelete(parent.id);
    await expectDomainError(repos.tasks.create({ title: '子', parentId: parent.id }), 'not-found');
  });
});

describe('削除とゴミ箱', () => {
  it('削除するとサブタスクも一緒にゴミ箱に入り、元に戻せる', async () => {
    const parent = await repos.tasks.create({ title: '親' });
    const child = await repos.tasks.create({ title: '子', parentId: parent.id });
    const grandchild = await repos.tasks.create({ title: '孫', parentId: child.id });
    const other = await repos.tasks.create({ title: '別' });

    const deleted = await repos.tasks.softDelete(parent.id);
    expect(deleted.sort()).toEqual([parent.id, child.id, grandchild.id].sort());
    expect((await repos.tasks.list()).map((t) => t.id)).toEqual([other.id]);
    expect(await repos.tasks.listDeleted()).toHaveLength(3);

    await repos.tasks.restore(deleted);
    expect(await repos.tasks.list()).toHaveLength(4);
    expect(await repos.tasks.listDeleted()).toHaveLength(0);
  });

  it('サブタスクだけを戻すと、ゴミ箱にある親もたどって戻す', async () => {
    const parent = await repos.tasks.create({ title: '親' });
    const child = await repos.tasks.create({ title: '子', parentId: parent.id });
    const sibling = await repos.tasks.create({ title: '兄弟', parentId: parent.id });
    await repos.tasks.softDelete(parent.id);

    const restored = await repos.tasks.restore([child.id]);
    expect(restored.sort()).toEqual([parent.id, child.id].sort());
    expect((await repos.tasks.listDeleted()).map((t) => t.id)).toEqual([sibling.id]);
  });

  it('ゴミ箱のタスクは更新できない', async () => {
    const task = await repos.tasks.create({ title: '消す' });
    await repos.tasks.softDelete(task.id);
    await expectDomainError(repos.tasks.update(task.id, { title: 'x' }), 'not-found');
  });

  it('指定日時より前にゴミ箱に入れたものだけを完全に削除する', async () => {
    const old = await repos.tasks.create({ title: '古い' });
    await repos.tasks.softDelete(old.id);
    advance(31 * DAY);
    const recent = await repos.tasks.create({ title: '新しい' });
    await repos.tasks.softDelete(recent.id);
    const active = await repos.tasks.create({ title: '残す' });

    const purged = await repos.tasks.purgeDeleted(new Date(clock - 30 * DAY));
    expect(purged).toBe(1);
    expect(await repos.tasks.get(old.id)).toBeUndefined();
    expect((await repos.tasks.listDeleted()).map((t) => t.id)).toEqual([recent.id]);
    expect((await repos.tasks.list()).map((t) => t.id)).toEqual([active.id]);
  });

  it('purge はゴミ箱のタスクとそのサブタスクだけを完全に削除する', async () => {
    const parent = await repos.tasks.create({ title: '親' });
    const child = await repos.tasks.create({ title: '子', parentId: parent.id });
    const active = await repos.tasks.create({ title: '残す' });
    const other = await repos.tasks.create({ title: '別のゴミ' });
    await repos.tasks.softDelete(parent.id);
    await repos.tasks.softDelete(other.id);

    expect(await repos.tasks.purge([parent.id, active.id])).toBe(2);
    expect(await repos.tasks.get(child.id)).toBeUndefined();
    expect(await repos.tasks.get(active.id)).toBeDefined();
    expect((await repos.tasks.listDeleted()).map((t) => t.id)).toEqual([other.id]);
  });

  it('ゴミ箱の変化を購読できる', async () => {
    const task = await repos.tasks.create({ title: '消す' });
    const seen: number[] = [];
    const unsubscribe = repos.tasks.subscribeDeleted((tasks) => {
      seen.push(tasks.length);
    });
    await vi.waitFor(() => {
      expect(seen).toContain(0);
    });
    await repos.tasks.softDelete(task.id);
    await vi.waitFor(() => {
      expect(seen.at(-1)).toBe(1);
    });
    unsubscribe();
  });
});

describe('ステータス', () => {
  it('追加・名前変更・色変更ができる', async () => {
    const created = await repos.statuses.create({
      name: 'レビュー待ち',
      color: 'purple',
      category: 'in_progress',
    });
    const updated = await repos.statuses.update(created.id, { name: '確認待ち', color: 'pink' });
    expect(updated).toMatchObject({ name: '確認待ち', color: 'pink', category: 'in_progress' });
    expect((await repos.statuses.list()).at(-1)?.id).toBe(created.id);
  });

  it('同じ名前は使えない', async () => {
    await expectDomainError(
      repos.statuses.create({ name: ' 完了 ', color: 'red', category: 'done' }),
      'duplicate-name',
    );
  });

  it('削除すると、そのステータスのタスクは移し先に移り、completedAt も合わせる', async () => {
    await repos.statuses.create({ name: 'アーカイブ', color: 'gray', category: 'done' });
    const done = await statusByName('完了');
    const todo = await statusByName('未着手');
    const task = await repos.tasks.create({ title: '終わった', statusId: done.id });
    expect(task.completedAt).not.toBeNull();

    await repos.statuses.remove(done.id, todo.id);
    const moved = await repos.tasks.get(task.id);
    expect(moved?.statusId).toBe(todo.id);
    expect(moved?.completedAt).toBeNull();
    expect(await repos.statuses.list()).toHaveLength(4);
  });

  it('種類が「完了」の最後の 1 つは、削除も種類の変更もできない', async () => {
    const done = await statusByName('完了');
    const todo = await statusByName('未着手');
    await expectDomainError(repos.statuses.remove(done.id, todo.id), 'last-done-status');
    await expectDomainError(
      repos.statuses.update(done.id, { category: 'todo' }),
      'last-done-status',
    );
    await repos.statuses.create({ name: '終了', color: 'gray', category: 'done' });
    await repos.statuses.update(done.id, { category: 'todo' });
    expect((await statusByName('完了')).category).toBe('todo');
  });

  it('カテゴリを完了に変えると、そのステータスのタスクに completedAt が入る', async () => {
    const onHold = await statusByName('保留');
    const task = await repos.tasks.create({ title: '保留中', statusId: onHold.id });
    await repos.statuses.update(onHold.id, { category: 'done' });
    expect((await repos.tasks.get(task.id))?.completedAt).not.toBeNull();
  });

  it('移し先が不正なら削除しない', async () => {
    const done = await statusByName('完了');
    await expectDomainError(repos.statuses.remove(done.id, done.id), 'invalid-replacement');
    await expectDomainError(repos.statuses.remove(done.id, 'missing'), 'invalid-replacement');
  });

  it('最後の 1 つは削除できない', async () => {
    const statuses = await repos.statuses.list();
    const keep = await statusByName('完了');
    const rest = statuses.filter((status) => status.id !== keep.id);
    for (const status of rest) {
      await repos.statuses.remove(status.id, keep.id);
    }
    await expectDomainError(repos.statuses.remove(keep.id, keep.id), 'last-status');
  });
});

describe('タグ', () => {
  it('名前順に並び、削除するとタスクからも外れる', async () => {
    const work = await repos.tags.create({ name: '仕事', color: 'blue' });
    const home = await repos.tags.create({ name: 'いえ', color: 'green' });
    expect((await repos.tags.list()).map((t) => t.name)).toEqual(['いえ', '仕事']);

    const task = await repos.tasks.create({ title: '資料', tagIds: [work.id, home.id] });
    await repos.tags.remove(work.id);
    expect((await repos.tasks.get(task.id))?.tagIds).toEqual([home.id]);
  });

  it('同じ名前は使えない（大文字・小文字は区別しない）', async () => {
    await repos.tags.create({ name: 'Work', color: 'blue' });
    await expectDomainError(repos.tags.create({ name: 'work', color: 'red' }), 'duplicate-name');
  });
});

describe('プロジェクト', () => {
  it('プロジェクトを削除しても、タスクは残り、指定だけ外れる', async () => {
    const project = await repos.projects.create({ name: '引っ越し', color: 'orange', icon: '📦' });
    const task = await repos.tasks.create({ title: '段ボール', projectId: project.id });

    await repos.projects.remove(project.id);
    expect((await repos.tasks.get(task.id))?.projectId).toBeNull();
    expect(await repos.projects.list()).toHaveLength(0);
  });

  it('アイコンは 1 文字に整え、アーカイブできる', async () => {
    const project = await repos.projects.create({ name: '旅行', color: 'blue', icon: ' 🧳と' });
    expect(project.icon).toBe('🧳');
    const archived = await repos.projects.update(project.id, { archived: true, icon: '' });
    expect(archived.archived).toBe(true);
    expect(archived.icon).toBe('');
  });
});

describe('Inbox と仕分けの段階', () => {
  it('初めて開くと、3 つの段階が用意されている', async () => {
    expect((await repos.triageStages.list()).map((s) => s.question)).toEqual([
      '実行する必要があるか',
      '重要度は高いか',
      '期限は近いか',
    ]);
  });

  it('段階を足し・書き換え・並べ替え・削除でき、最後の 1 つは削除できない', async () => {
    const added = await repos.triageStages.create('  費用はかからないか ');
    expect(added.question).toBe('費用はかからないか');
    await repos.triageStages.update(added.id, { question: '費用は小さいか', order: 0 });
    const stages = await repos.triageStages.list();
    expect(stages[0]?.question).toBe('費用は小さいか');

    for (const stage of stages.slice(1)) await repos.triageStages.remove(stage.id);
    await expect(repos.triageStages.remove(added.id)).rejects.toThrow('最低 1 つ');
  });

  it('段階は 5 つまで', async () => {
    await repos.triageStages.create('四');
    await repos.triageStages.create('五');
    await expect(repos.triageStages.create('六')).rejects.toThrow('5つまで');
  });

  it('Inbox に入れて作り、仕分けると外れる', async () => {
    const task = await repos.tasks.create({ title: '思いつき', inbox: true });
    expect(task.inbox).toBe(true);
    const sorted = await repos.tasks.update(task.id, { inbox: false, priority: 'high' });
    expect(sorted.inbox).toBe(false);
    expect(sorted.priority).toBe('high');
    expect((await repos.tasks.create({ title: 'ふつう' })).inbox).toBe(false);
  });

  it('優先度を手で決めると Inbox から外れる（ほかの項目の変更では外れない）', async () => {
    const task = await repos.tasks.create({ title: 'メモ', inbox: true });
    expect((await repos.tasks.update(task.id, { title: 'メモ 2' })).inbox).toBe(true);
    expect((await repos.tasks.update(task.id, { priority: 'low' })).inbox).toBe(false);
  });
});

describe('バックアップ', () => {
  it('全データを取り出し、そのまま置き換えられる（ゴミ箱のタスクも含む）', async () => {
    const tag = await repos.tags.create({ name: '仕事', color: 'blue' });
    const kept = await repos.tasks.create({ title: '残す', tagIds: [tag.id] });
    const trashed = await repos.tasks.create({ title: '消した' });
    await repos.tasks.softDelete(trashed.id);
    const snapshot = await repos.backup.exportAll();
    expect(snapshot.tasks).toHaveLength(2);

    await repos.tasks.create({ title: 'あとで足した' });
    await repos.tags.create({ name: '家', color: 'green' });
    await repos.backup.replaceAll(snapshot);

    expect((await repos.tasks.list()).map((t) => t.id)).toEqual([kept.id]);
    expect((await repos.tasks.listDeleted()).map((t) => t.id)).toEqual([trashed.id]);
    expect((await repos.tags.list()).map((t) => t.name)).toEqual(['仕事']);
  });

  it('途中で失敗したら、元のデータのまま残す', async () => {
    const task = await repos.tasks.create({ title: '元のデータ' });
    const snapshot = await repos.backup.exportAll();
    // 同じ ID のタグが 2 つあると、追加の途中で失敗する
    const duplicate = { id: 'dup', name: '重複', color: 'gray' as const };
    await expect(
      repos.backup.replaceAll({ ...snapshot, tasks: [], tags: [duplicate, duplicate] }),
    ).rejects.toThrow();
    expect((await repos.tasks.list()).map((t) => t.id)).toEqual([task.id]);
  });
});

describe('変更の購読', () => {
  it('タスクが変わるたびに最新の一覧が届く', async () => {
    const received: Task[][] = [];
    const unsubscribe = repos.tasks.subscribe((tasks) => {
      received.push(tasks);
    });
    try {
      await vi.waitFor(() => {
        expect(received.at(-1)).toEqual([]);
      });
      await repos.tasks.create({ title: '届くか' });
      await vi.waitFor(() => {
        expect(received.at(-1)?.map((t) => t.title)).toEqual(['届くか']);
      });
    } finally {
      unsubscribe();
    }
  });
});
