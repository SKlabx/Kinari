import { Pencil, RotateCcw, Save, SearchX, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import type { View } from '../../domain/types';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { reportActionError } from '../../features/tasks/taskActions';
import { NameDialog } from '../../features/views/NameDialog';
import { TaskCollection } from '../../features/views/TaskCollection';
import { ViewToolbar } from '../../features/views/ViewToolbar';
import {
  isSameSettings,
  settingsFromView,
  viewInputFromSettings,
  type ViewSettings,
} from '../../features/views/viewSettings';
import { useViews } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast, showUndoToast } from '../../state/toastStore';
import { useQuickAddProject } from '../../state/quickAddStore';
import { PageContainer } from './PageContainer';

/** 保存したビュー。設定を変えると「未保存の変更」になり、保存するか元に戻すかを選べる */
function ViewEditor({ view }: { view: View }) {
  const repositories = useRepositories();
  const navigate = useNavigate();
  const saved = settingsFromView(view);
  const [draft, setDraft] = useState<ViewSettings>(saved);
  const [renaming, setRenaming] = useState(false);
  const dirty = !isSameSettings(draft, saved);
  useQuickAddProject(view.projectId);

  function save() {
    const input = viewInputFromSettings(view.name, draft, view.projectId);
    repositories.views
      .update(view.id, input)
      .then((updated) => {
        setDraft(settingsFromView(updated));
        showToast({ message: `ビュー「${updated.name}」を保存しました` });
      })
      .catch((error: unknown) => {
        reportActionError(error, 'ビューを保存できませんでした。もう一度お試しください');
      });
  }

  async function rename(name: string) {
    await repositories.views.update(view.id, { name });
    setRenaming(false);
  }

  function remove() {
    // 元に戻すときのために、保存されている内容を控えておく
    const backup = viewInputFromSettings(view.name, saved, view.projectId);
    void navigate('/');
    repositories.views
      .remove(view.id)
      .then(() => {
        showUndoToast(`ビュー「${view.name}」を削除しました`, async () => {
          const restored = await repositories.views.create(backup);
          void navigate(`/views/${restored.id}`);
        });
      })
      .catch((error: unknown) => {
        reportActionError(error, 'ビューを削除できませんでした。もう一度お試しください');
      });
  }

  return (
    <PageContainer>
      <PageHeader
        title={view.name}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setRenaming(true);
              }}
            >
              <Pencil aria-hidden="true" className="size-4" />
              名前を変更
            </Button>
            <Button variant="ghost" className="hover:text-red-700" onClick={remove}>
              <Trash2 aria-hidden="true" className="size-4" />
              ビューを削除
            </Button>
            <AddTaskButton />
          </>
        }
      />
      <ViewToolbar settings={draft} onChange={setDraft}>
        {dirty && (
          <>
            <span role="status" className="text-xs text-ink-muted">
              未保存の変更があります
            </span>
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(saved);
              }}
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              元に戻す
            </Button>
            <Button variant="primary" onClick={save}>
              <Save aria-hidden="true" className="size-4" />
              ビューを保存
            </Button>
          </>
        )}
      </ViewToolbar>
      <TaskCollection settings={draft} label={view.name} projectId={view.projectId} />
      <NameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title="ビューの名前を変更"
        initialName={view.name}
        submitLabel="変更する"
        onSubmit={rename}
      />
    </PageContainer>
  );
}

export function ViewPage() {
  const { viewId } = useParams();
  const views = useViews();

  if (views.status === 'loading') {
    return (
      <PageContainer>
        <LoadingState />
      </PageContainer>
    );
  }
  if (views.status === 'error') {
    return (
      <PageContainer>
        <ErrorState title="ビューを読み込めませんでした" />
      </PageContainer>
    );
  }

  const view = views.data.find((v) => v.id === viewId);
  if (!view) {
    return (
      <PageContainer>
        <EmptyState
          icon={<SearchX />}
          title="ビューが見つかりません"
          description="削除されたか、URL が間違っている可能性があります。"
          action={
            <Link to="/" className="text-sm text-ai underline underline-offset-2">
              すべてのタスクへ戻る
            </Link>
          }
        />
      </PageContainer>
    );
  }

  // ビューを切り替えたら、未保存の変更を持ち越さない
  return <ViewEditor key={view.id} view={view} />;
}
