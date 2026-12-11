import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCI = Boolean(process.env.CI);

// 事前に `npm run build` を実行しておくこと（ビルド済みの dist をプレビューサーバーで配信して確認する）
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${String(PORT)}/Kinari/`,
    trace: 'on-first-retry',
    // Service Worker はテストの邪魔にならないよう止める（pwa.spec.ts だけで動かす）
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run preview -- --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}/Kinari/`,
    reuseExistingServer: !isCI,
  },
});
