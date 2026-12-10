import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// GitHub Pages では https://sklabx.github.io/Kinari/ で公開される。
// パスは大文字・小文字を区別するので、リポジトリ名と完全に一致させる。
const BASE_PATH = '/Kinari/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [react(), tailwindcss()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
    // テストでは本物の IndexedDB の代わりにメモリ上の実装を使う
    setupFiles: ['fake-indexeddb/auto'],
  },
});
