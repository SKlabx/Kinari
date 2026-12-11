import { format } from 'date-fns';
import { DownloadSimpleIcon as Download, UploadSimpleIcon as Upload } from '@phosphor-icons/react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  backupFileName,
  createBackupFile,
  parseBackup,
  serializeBackup,
  type BackupFile,
} from '../../data/backup/backup';
import { downloadTextFile } from '../../lib/download';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast, showUndoToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';

function describeContents(backup: BackupFile): string {
  const { tasks, statuses, tags, projects } = backup.data;
  const trashed = tasks.filter((task) => task.deletedAt !== null).length;
  const trashNote = trashed > 0 ? `（うちゴミ箱 ${String(trashed)} 件）` : '';
  return `タスク ${String(tasks.length)} 件${trashNote}、ステータス ${String(statuses.length)} 件、タグ ${String(tags.length)} 件、プロジェクト ${String(projects.length)} 件`;
}

/** 全データを JSON ファイルに書き出す・JSON ファイルから読み込んで置き換える */
export function BackupSettings() {
  const repositories = useRepositories();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);

  function exportBackup() {
    repositories.backup
      .exportAll()
      .then((data) => {
        const now = new Date();
        downloadTextFile(backupFileName(now), serializeBackup(createBackupFile(data, now)));
        showToast({
          message: `バックアップを書き出しました（タスク ${String(data.tasks.length)} 件）`,
        });
      })
      .catch((caught: unknown) => {
        reportActionError(caught, '書き出せませんでした。もう一度お試しください');
      });
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // 同じファイルを選び直しても change が起きるように、選択を空にしておく
    input.value = '';
    if (!file) return;
    setError(null);
    const result = parseBackup(await file.text());
    if (result.ok) {
      setPending(result.backup);
    } else {
      setError(`「${file.name}」を読み込めませんでした。${result.error}`);
    }
  }

  async function importBackup(backup: BackupFile) {
    // 元に戻せるように、置き換える前のデータを控えておく
    const previous = await repositories.backup.exportAll();
    await repositories.backup.replaceAll(backup.data);
    showUndoToast('バックアップを読み込みました', async () => {
      await repositories.backup.replaceAll(previous);
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">
        タスク（ゴミ箱を含む）・ステータス・タグ・ビューを 1 つの JSON
        ファイルにまとめます。データはこのブラウザの中にだけあるので、ときどき書き出しておくと安心です。
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportBackup}>
          <Download aria-hidden="true" className="size-4" />
          JSON に書き出す
        </Button>
        <Button
          onClick={() => {
            fileInput.current?.click();
          }}
        >
          <Upload aria-hidden="true" className="size-4" />
          JSON から読み込む
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          aria-label="バックアップファイルを選ぶ"
          className="hidden"
          onChange={(event) => {
            void readFile(event);
          }}
        />
      </div>
      {error !== null && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="バックアップを読み込む"
        description={
          pending ? (
            <div className="space-y-2">
              <p>
                {format(new Date(pending.exportedAt), 'yyyy年M月d日 H:mm')} に書き出したデータです。
              </p>
              <p>{describeContents(pending)}</p>
              <p className="font-medium text-ink">
                今のデータはすべて、このファイルの内容に置き換わります。
              </p>
            </div>
          ) : null
        }
        confirmLabel="置き換えて読み込む"
        danger
        onConfirm={async () => {
          if (pending) await importBackup(pending);
        }}
      />
    </div>
  );
}
