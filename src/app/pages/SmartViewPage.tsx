import { CalendarCheck, CalendarRange, PartyPopper } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/ui/States';
import type { CalendarMode } from '../../domain/calendar';
import { EMPTY_QUERY } from '../../domain/query';
import { SMART_VIEW_LABELS, SMART_VIEW_SELECTORS, type SmartViewId } from '../../domain/smartViews';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { TaskCollection } from '../../features/views/TaskCollection';
import { ColumnsMenu, LayoutSwitcher } from '../../features/views/ViewControls';
import type { ViewSettings } from '../../features/views/viewSettings';
import { useDisplayPrefs } from '../../state/displayPrefs';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { PageContainer } from './PageContainer';

const DESCRIPTIONS: Record<SmartViewId, string> = {
  today: '期日が今日のタスクと、期限切れのタスク',
  week: '期日が今週（日曜〜土曜）のタスク',
  overdue: '期日を過ぎた、まだ終わっていないタスク',
};

const EMPTY: Record<SmartViewId, { icon: ReactNode; title: string; description: string }> = {
  today: {
    icon: <CalendarCheck />,
    title: '今日の予定はありません',
    description: 'タスクに期日を入れると、その日にここへ表示されます。',
  },
  week: {
    icon: <CalendarRange />,
    title: '今週の予定はありません',
    description: 'タスクに期日を入れると、その週にここへ表示されます。',
  },
  overdue: {
    icon: <PartyPopper />,
    title: '期限切れのタスクはありません',
    description: 'すべて期日までに片付いています。',
  },
};

/** カレンダーで選べる範囲。「今日」「今週」は月表示をなくし、1 日と週だけにする */
const CALENDAR_MODES: Partial<Record<SmartViewId, readonly CalendarMode[]>> = {
  today: ['day', 'week'],
  week: ['week', 'day'],
};

/** 「今日」「今週」「期限切れ」のスマートビュー。表示形式と列は「すべてのタスク」と共通 */
export function SmartViewPage({ view }: { view: SmartViewId }) {
  const prefs = useDisplayPrefs();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const label = SMART_VIEW_LABELS[view];
  const empty = EMPTY[view];

  const settings: ViewSettings = {
    layout: prefs.layout ?? (isDesktop ? 'table' : 'list'),
    visibleColumns: prefs.visibleColumns,
    query: EMPTY_QUERY,
  };

  return (
    <PageContainer>
      <PageHeader title={label} description={DESCRIPTIONS[view]} actions={<AddTaskButton />} />
      <div role="group" aria-label="表示の設定" className="mb-3 flex flex-wrap items-center gap-2">
        <LayoutSwitcher value={settings.layout} onChange={prefs.setLayout} />
        {settings.layout === 'table' && (
          <ColumnsMenu value={settings.visibleColumns} onChange={prefs.setVisibleColumns} />
        )}
      </div>
      <TaskCollection
        settings={settings}
        label={label}
        select={SMART_VIEW_SELECTORS[view]}
        calendarModes={CALENDAR_MODES[view]}
        emptyState={
          <EmptyState icon={empty.icon} title={empty.title} description={empty.description} />
        }
      />
    </PageContainer>
  );
}
