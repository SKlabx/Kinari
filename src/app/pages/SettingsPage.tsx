import type { ReactNode } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { BackupSettings } from '../../features/settings/BackupSettings';
import { ProjectSettings } from '../../features/settings/ProjectSettings';
import { StatusSettings } from '../../features/settings/StatusSettings';
import { TagSettings } from '../../features/settings/TagSettings';
import { ThemeSettings } from '../../features/settings/ThemeSettings';
import { TrashSettings } from '../../features/settings/TrashSettings';
import { TriageSettings } from '../../features/settings/TriageSettings';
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
      <Section title="表示テーマ">
        <ThemeSettings />
      </Section>
      <Section title="Inbox の仕分け">
        <TriageSettings />
      </Section>
      <Section title="ステータス">
        <StatusSettings />
      </Section>
      <Section title="タグ">
        <TagSettings />
      </Section>
      <Section title="プロジェクト">
        <ProjectSettings />
      </Section>
      <Section title="バックアップ">
        <BackupSettings />
      </Section>
      <Section title="ゴミ箱">
        <TrashSettings />
      </Section>
    </PageContainer>
  );
}
