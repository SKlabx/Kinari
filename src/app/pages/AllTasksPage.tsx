import { PageHeader } from '../../components/PageHeader';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { TaskCollection } from '../../features/views/TaskCollection';
import { ViewToolbar } from '../../features/views/ViewToolbar';
import type { ViewSettings } from '../../features/views/viewSettings';
import { useDisplayPrefs } from '../../state/displayPrefs';
import { PageContainer } from './PageContainer';

const LABEL = 'すべてのタスク';

export function AllTasksPage() {
  const prefs = useDisplayPrefs();

  const settings: ViewSettings = {
    layout: prefs.layout ?? 'table',
    visibleColumns: prefs.visibleColumns,
    query: prefs.query,
  };

  function update(next: ViewSettings) {
    if (next.layout !== settings.layout) prefs.setLayout(next.layout);
    if (next.visibleColumns !== settings.visibleColumns)
      prefs.setVisibleColumns(next.visibleColumns);
    if (next.query !== settings.query) prefs.setQuery(next.query);
  }

  return (
    <PageContainer>
      <PageHeader title={LABEL} actions={<AddTaskButton />} />
      <ViewToolbar settings={settings} onChange={update} />
      <TaskCollection settings={settings} label={LABEL} />
    </PageContainer>
  );
}
