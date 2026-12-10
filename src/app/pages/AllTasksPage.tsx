import { BookmarkPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { NameDialog } from '../../features/views/NameDialog';
import { TaskCollection } from '../../features/views/TaskCollection';
import { ViewToolbar } from '../../features/views/ViewToolbar';
import { viewInputFromSettings, type ViewSettings } from '../../features/views/viewSettings';
import { useDisplayPrefs } from '../../state/displayPrefs';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { PageContainer } from './PageContainer';

const LABEL = 'すべてのタスク';

export function AllTasksPage() {
  const prefs = useDisplayPrefs();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const repositories = useRepositories();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // 選んでいなければ、PC はテーブル、スマホはリスト
  const settings: ViewSettings = {
    layout: prefs.layout ?? (isDesktop ? 'table' : 'list'),
    visibleColumns: prefs.visibleColumns,
    query: prefs.query,
  };

  function update(next: ViewSettings) {
    if (next.layout !== settings.layout) prefs.setLayout(next.layout);
    if (next.visibleColumns !== settings.visibleColumns)
      prefs.setVisibleColumns(next.visibleColumns);
    if (next.query !== settings.query) prefs.setQuery(next.query);
  }

  async function saveAsView(name: string) {
    const view = await repositories.views.create(viewInputFromSettings(name, settings));
    setSaving(false);
    showToast({ message: `ビュー「${view.name}」を保存しました` });
    void navigate(`/views/${view.id}`);
  }

  return (
    <PageContainer>
      <PageHeader title={LABEL} actions={<AddTaskButton />} />
      <ViewToolbar settings={settings} onChange={update}>
        <Button
          variant="ghost"
          onClick={() => {
            setSaving(true);
          }}
        >
          <BookmarkPlus aria-hidden="true" className="size-4" />
          ビューとして保存
        </Button>
      </ViewToolbar>
      <TaskCollection settings={settings} label={LABEL} />
      <NameDialog
        open={saving}
        onOpenChange={setSaving}
        title="ビューとして保存"
        initialName=""
        submitLabel="保存する"
        onSubmit={saveAsView}
      />
    </PageContainer>
  );
}
