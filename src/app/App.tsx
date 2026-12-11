import { Suspense, use, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Button } from '../components/ui/Button';
import { ErrorState, LoadingState } from '../components/ui/States';
import { AppErrorBoundary } from './AppErrorBoundary';
import { AppLayout } from './AppLayout';
import { getAppServices } from './bootstrap';
import { AllTasksPage } from './pages/AllTasksPage';
import { InboxPage } from './pages/InboxPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProjectPage } from './pages/ProjectPage';
import { SmartViewPage } from './pages/SmartViewPage';
import { RepositoriesProvider } from './RepositoriesProvider';

function FullScreen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center px-6">{children}</div>;
}

function AppRoutes() {
  const { repositories } = use(getAppServices());
  return (
    <RepositoriesProvider repositories={repositories}>
      <HashRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<AllTasksPage />} />
            <Route path="inbox" element={<InboxPage />} />
            {/* 「今日」「今週」はカレンダーの 1 日・週に移したので、前のアドレスは「すべてのタスク」へ */}
            <Route path="today" element={<Navigate to="/" replace />} />
            <Route path="week" element={<Navigate to="/" replace />} />
            <Route path="overdue" element={<SmartViewPage key="overdue" view="overdue" />} />
            <Route path="projects/:projectId" element={<ProjectPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </RepositoriesProvider>
  );
}

export function App() {
  return (
    <AppErrorBoundary
      fallback={() => (
        <FullScreen>
          <ErrorState
            title="データを読み込めませんでした"
            description="このブラウザでは、データの保存領域（IndexedDB）が使えない可能性があります。プライベートウィンドウや、サイトデータの保存を禁止する設定では使えないことがあります。"
            action={
              <Button
                variant="primary"
                onClick={() => {
                  window.location.reload();
                }}
              >
                再読み込みする
              </Button>
            }
          />
        </FullScreen>
      )}
    >
      <Suspense
        fallback={
          <FullScreen>
            <LoadingState label="データを準備しています…" />
          </FullScreen>
        }
      >
        <AppRoutes />
      </Suspense>
    </AppErrorBoundary>
  );
}
