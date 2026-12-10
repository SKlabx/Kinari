import type { ReactNode } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { StatusSettings } from '../../features/settings/StatusSettings';
import { TagSettings } from '../../features/settings/TagSettings';
import { TrashSettings } from '../../features/settings/TrashSettings';
import { PageContainer } from './PageContainer';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`settings-${title}`} className="border-t border-line py-6">
      <h2 id={`settings-${title}`} className="text-base font-medium text-ink">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader title="設定" />
      <Section title="ステータス">
        <StatusSettings />
      </Section>
      <Section title="タグ">
        <TagSettings />
      </Section>
      <Section title="バックアップ">
        <p className="text-sm text-ink-muted">準備中です。</p>
      </Section>
      <Section title="ゴミ箱">
        <TrashSettings />
      </Section>
    </PageContainer>
  );
}
