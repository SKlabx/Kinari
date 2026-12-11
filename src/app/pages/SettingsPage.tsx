import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { BackupSettings } from '../../features/settings/BackupSettings';
import { ProjectSettings } from '../../features/settings/ProjectSettings';
import { ShortcutSettings } from '../../features/settings/ShortcutSettings';
import { wantsShortcuts } from '../../features/shortcuts/openShortcuts';
import { StatusSettings } from '../../features/settings/StatusSettings';
import { TagSettings } from '../../features/settings/TagSettings';
import { ThemeSettings } from '../../features/settings/ThemeSettings';
import { TrashSettings } from '../../features/settings/TrashSettings';
import { PageContainer } from './PageContainer';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={`settings-${title}`}
      className="scroll-mt-16 border-t border-line py-6"
    >
      <h2
        id={`settings-${title}`}
        tabIndex={-1}
        className="text-base font-medium text-ink focus:outline-none"
      >
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

const SHORTCUTS_TITLE = 'キーボードショートカット';

export function SettingsPage() {
  const location = useLocation();
  // ? キーやコマンドパレットから来たときは、ショートカット一覧の見出しへスクロールしてフォーカスする
  useEffect(() => {
    if (!wantsShortcuts(location.state)) return;
    const heading = document.getElementById(`settings-${SHORTCUTS_TITLE}`);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  }, [location.key, location.state]);

  return (
    <PageContainer>
      <PageHeader title="設定" />
      <Section title="表示テーマ">
        <ThemeSettings />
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
      <Section title={SHORTCUTS_TITLE}>
        <ShortcutSettings />
      </Section>
    </PageContainer>
  );
}
