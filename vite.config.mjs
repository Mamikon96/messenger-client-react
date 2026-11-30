import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: /api идёт на бэкенд — порт реального бэкенда всегда 3333 (SPA и API на одном origin, как в контракте).
// Для e2e и ручной работы с mock-BFF: BACKEND_URL=http://localhost:3334 npm start.
export const getProxyTarget = (env = process.env) => env.BACKEND_URL || 'http://localhost:3333';

// JSX лежит в .js-файлах src/: по расширению сборщик разбирает их как js, поэтому JSX снимаем до него
const jsAsJsx = () => ({
  name: 'js-as-jsx',
  enforce: 'pre',
  transform(code, id) {
    if (id.includes('/node_modules/') || !/\/src\/.*\.js$/.test(id)) return null;
    return transformWithOxc(code, id, { lang: 'jsx', jsx: { runtime: 'automatic' } });
  },
});

export default defineConfig(({ mode }) => {
  // BACKEND_URL без префикса VITE_: читаем из .env-файлов и окружения (окружение главнее), как делал CRA
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    plugins: [jsAsJsx(), react({ include: /\.(js|jsx)$/ })],
    build: { outDir: 'build' },
    server: {
      port: 3100,
      strictPort: true,
      proxy: { '/api': { target: getProxyTarget(env) } },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.js'], // scripts/*.test.js и e2e/ идут через node --test и Playwright
      globals: true,
      setupFiles: ['src/setupTests.js'],
      mockReset: true, // как resetMocks в CRA: моки сбрасываются перед каждым тестом
    },
  };
});
