import { describe, expect, it } from 'vitest';
import type { StatusDef, Task, TriageStage } from '../../domain/types';
import { SCHEMA_VERSION } from '../dexie/migrations';
import type { BackupData } from '../repositories';
import {
  backupFileName,
  checkBackupIntegrity,
  createBackupFile,
  parseBackup,
  serializeBackup,
} from './backup';

const T = '2026-12-01T09:00:00.000Z';

const todoStatus: StatusDef = {
  id: 'todo',
  name: '未着手',
  color: 'gray',
  category: 'todo',
  order: 1,
};
const statuses: StatusDef[] = [
  todoStatus,
  { id: 'done', name: '完了', color: 'green', category: 'done', order: 2 },
];

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    statusId: 'todo',
    priority: null,
    dueDate: null,
    dueTime: null,
    startDate: null,
    startTime: null,
    tagIds: [],
    projectId: null,
    parentId: null,
    body: '',
    order: 1,
    createdAt: T,
    updatedAt: T,
    completedAt: null,
    deletedAt: null,
    recurrence: null,
    recurrenceSourceId: null,
    inbox: false,
    ...overrides,
  };
}

const stages: TriageStage[] = [{ id: 's1', question: '実行する必要があるか', order: 1 }];

function sample(overrides: Partial<BackupData> = {}): BackupData {
  return {
    tasks: [
      task('a', { dueDate: '2026-12-24', dueTime: '10:30', tagIds: ['t1'], priority: 'high' }),
      task('b', { parentId: 'a', deletedAt: T }),
    ],
    statuses,
    tags: [{ id: 't1', name: '仕事', color: 'blue' }],
    projects: [],
    triageStages: stages,
    ...overrides,
  };
}

function fileText(data: unknown, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: 'kinari-backup',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: T,
    data,
    ...extra,
  });
}

function errorOf(text: string): string {
  const result = parseBackup(text);
  if (result.ok) throw new Error('失敗するはず');
  return result.error;
}

describe('parseBackup', () => {
  it('書き出したものをそのまま読み込める', () => {
    const data = sample();
    const text = serializeBackup(createBackupFile(data, new Date(T)));
    const result = parseBackup(text);
    expect(result).toEqual({
      ok: true,
      backup: { format: 'kinari-backup', schemaVersion: SCHEMA_VERSION, exportedAt: T, data },
    });
  });

  it('バージョン 1 のファイルは、繰り返しの項目を足して読み込む', () => {
    const data = sample();
    const v1Tasks = data.tasks.map((t) => {
      const old: Partial<typeof t> = { ...t };
      delete old.recurrence;
      delete old.recurrenceSourceId;
      delete old.inbox;
      return old;
    });
    const result = parseBackup(fileText({ ...data, tasks: v1Tasks }, { schemaVersion: 1 }));
    expect(result.ok && result.backup.data.tasks).toEqual(data.tasks);
  });

  it('バージョン 2 のファイルは、ビューを捨て、Inbox と仕分けの段階を足して読み込む', () => {
    const data = sample();
    const v2Tasks = data.tasks.map((t) => {
      const old: Partial<typeof t> = { ...t };
      delete old.inbox;
      return old;
    });
    const v2 = {
      tasks: v2Tasks,
      statuses: data.statuses,
      tags: data.tags,
      projects: data.projects,
      views: [{ id: 'v1', name: '古いビュー' }],
    };
    const result = parseBackup(fileText(v2, { schemaVersion: 2 }));
    if (!result.ok) throw new Error(result.error);
    expect(result.backup.data.tasks).toEqual(data.tasks);
    expect(result.backup.data.triageStages.map((s) => s.question)).toEqual([
      '実行する必要があるか',
      '重要度は高いか',
      '期限は近いか',
    ]);
    expect('views' in result.backup.data).toBe(false);
  });

  it('知らない項目は捨てる', () => {
    const data = sample();
    const withExtra = { ...data, tags: [{ id: 't1', name: '仕事', color: 'blue', extra: 1 }] };
    const result = parseBackup(fileText(withExtra));
    expect(result.ok && result.backup.data.tags).toEqual([
      { id: 't1', name: '仕事', color: 'blue' },
    ]);
  });

  it('JSON でなければ、その旨を返す', () => {
    expect(errorOf('{ not json')).toContain('JSON として読み取れません');
  });

  it('Kinari のバックアップでなければ、その旨を返す', () => {
    expect(errorOf(JSON.stringify({ hello: 'world' }))).toBe(
      'Kinari のバックアップファイルではありません',
    );
  });

  it('新しいバージョンのファイルは読み込まない', () => {
    expect(errorOf(fileText(sample(), { schemaVersion: SCHEMA_VERSION + 1 }))).toContain(
      'より新しいバージョン',
    );
  });

  it('形が違えば、場所を添えて返す', () => {
    const broken = sample({ tasks: [task('a', { dueDate: '12/24' })] });
    expect(errorOf(fileText(broken))).toMatch(
      /^データの形が正しくありません（tasks\[0\]\.dueDate：/,
    );
  });
});

describe('checkBackupIntegrity', () => {
  it('正しいデータなら null', () => {
    expect(checkBackupIntegrity(sample())).toBeNull();
  });

  it('ID の重複を見つける', () => {
    expect(checkBackupIntegrity(sample({ tasks: [task('a'), task('a')] }))).toBe(
      'タスクの ID「a」が重複しています',
    );
  });

  it('完了のステータスがなければ不正', () => {
    expect(checkBackupIntegrity(sample({ statuses: [todoStatus] }))).toBe(
      '種類が「完了」のステータスがありません',
    );
  });

  it('存在しないステータス・タグ・親を指していれば不正', () => {
    expect(checkBackupIntegrity(sample({ tasks: [task('a', { statusId: 'x' })] }))).toContain(
      'ステータスが見つかりません',
    );
    expect(checkBackupIntegrity(sample({ tasks: [task('a', { tagIds: ['x'] })] }))).toContain(
      'タグが見つかりません',
    );
    expect(checkBackupIntegrity(sample({ tasks: [task('a', { parentId: 'x' })] }))).toContain(
      '親タスクが見つかりません',
    );
  });

  it('親子関係の循環を見つける', () => {
    const tasks = [task('a', { parentId: 'b' }), task('b', { parentId: 'a' })];
    expect(checkBackupIntegrity(sample({ tasks }))).toContain('循環');
  });
});

describe('backupFileName', () => {
  it('その土地の日時を入れる', () => {
    expect(backupFileName(new Date(2026, 11, 10, 9, 5))).toBe('kinari-backup-20261210-0905.json');
  });
});
