import type { ReactNode } from 'react';
import { useProjects, useStatuses, useTags } from '../../state/liveData';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { FilterMenu } from './query/FilterMenu';
import { GroupSelect, SortMenu } from './query/SortMenu';
import { ColumnsMenu, LayoutSwitcher } from './ViewControls';
import type { ViewSettings } from './viewSettings';

/** 表示形式・フィルター・並び替え・グループ・列の操作欄 */
export function ViewToolbar({
  settings,
  onChange,
  children,
}: {
  settings: ViewSettings;
  onChange: (settings: ViewSettings) => void;
  /** 右側に置く操作 */
  children?: ReactNode;
}) {
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const { query, layout } = settings;

  return (
    <div role="group" aria-label="表示の設定" className="mb-3 flex flex-wrap items-center gap-2">
      <LayoutSwitcher
        value={layout}
        onChange={(next) => {
          onChange({ ...settings, layout: next });
        }}
      />
      <FilterMenu
        filters={query.filters}
        statuses={statuses.status === 'ready' ? statuses.data : []}
        tags={tags.status === 'ready' ? tags.data : []}
        projects={projects.status === 'ready' ? projects.data : []}
        onChange={(filters) => {
          onChange({ ...settings, query: { ...query, filters } });
        }}
      />
      <SortMenu
        sorts={query.sorts}
        onChange={(sorts) => {
          onChange({ ...settings, query: { ...query, sorts } });
        }}
      />
      {layout !== 'board' && layout !== 'calendar' && (
        <GroupSelect
          value={query.groupBy}
          onChange={(groupBy) => {
            onChange({ ...settings, query: { ...query, groupBy } });
          }}
        />
      )}
      {layout === 'table' && isDesktop && (
        <ColumnsMenu
          value={settings.visibleColumns}
          onChange={(visibleColumns) => {
            onChange({ ...settings, visibleColumns });
          }}
        />
      )}
      {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
