import { SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useViews } from '../../state/liveData';
import { PageContainer } from './PageContainer';

/** 保存したビュー（中身の表示はステップ6〜8で作る） */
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

  return (
    <PageContainer>
      <PageHeader title={view.name} />
    </PageContainer>
  );
}
