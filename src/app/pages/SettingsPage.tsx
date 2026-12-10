import type { ReactNode } from 'react';
import { ColorBadge } from '../../components/ColorBadge';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, LoadingState } from '../../components/ui/States';
import type { StatusCategory } from '../../domain/types';
import { useStatuses } from '../../state/liveData';
import { PageContainer } from './PageContainer';

const CATEGORY_LABELS: Record<StatusCategory, string> = {
  todo: '未着手',
  in_progress: '進行中',
  done: '完了',
  on_hold: '保留',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-6">
      <h2 className="text-base font-medium text-ink">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ComingSoon() {
  return <p className="text-sm text-ink-muted">準備中です。</p>;
}

function StatusList() {
  const statuses = useStatuses();
  if (statuses.status === 'loading') return <LoadingState />;
  if (statuses.status === 'error') return <ErrorState title="ステータスを読み込めませんでした" />;
  return (
    <ul className="space-y-2">
      {statuses.data.map((status) => (
        <li key={status.id} className="flex items-center gap-3 text-sm">
          <ColorBadge color={status.color}>{status.name}</ColorBadge>
          <span className="text-xs text-ink-muted">
            種類：{CATEGORY_LABELS[status.category]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader title="設定" />
      <Section title="ステータス">
        <StatusList />
        <p className="mt-4 text-xs text-ink-muted">追加・名前や色の変更は準備中です。</p>
      </Section>
      <Section title="タグ">
        <ComingSoon />
      </Section>
      <Section title="バックアップ">
        <ComingSoon />
      </Section>
      <Section title="ゴミ箱">
        <p className="text-sm text-ink-muted">
          削除したタスクは 30 日間ここに残り、その後自動で削除されます。一覧の表示は準備中です。
        </p>
      </Section>
    </PageContainer>
  );
}
