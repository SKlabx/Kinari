import { CompassIcon as Compass } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { EmptyState } from '../../components/ui/States';
import { PageContainer } from './PageContainer';

export function NotFoundPage() {
  return (
    <PageContainer>
      <EmptyState
        icon={<Compass />}
        title="ページが見つかりません"
        description="URL が間違っているか、ページが移動した可能性があります。"
        action={
          <Link to="/" className="text-sm text-ai underline underline-offset-2">
            すべてのタスクへ戻る
          </Link>
        }
      />
    </PageContainer>
  );
}
