import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(clientDir, '../server');
const port = Number(process.env.PW_PORT || 4173);
const baseURL = process.env.PW_BASE_URL || `http://127.0.0.1:${port}`;

/**
 * E2E against the Vite production preview (build once, then serve).
 * Locally: reuses an already-running preview/dev server when present.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // Deep seed suites register many users; keep workers low to avoid flaky races.
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'hr-HR',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Optional local/CI expansion:
    // { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    {
      command: 'node scripts/e2e-api.mjs',
      cwd: serverDir,
      url: `http://127.0.0.1:${process.env.E2E_API_PORT || 4001}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: process.env.E2E_API_PORT || '4001',
        CLIENT_ORIGIN: baseURL,
        CLIENT_ORIGINS: [
          baseURL,
          'http://127.0.0.1:4173',
          'http://127.0.0.1:4174',
          'http://localhost:4173',
          'http://localhost:4174',
        ].join(','),
      },
    },
    {
      command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ...process.env,
        // Always point the preview build at the ephemeral e2e API, never a local .env /api proxy.
        VITE_API_URL: `http://127.0.0.1:${process.env.E2E_API_PORT || 4001}/api`,
        VITE_APP_MODE: process.env.VITE_APP_MODE || 'development',
        VITE_SENTRY_DSN: process.env.VITE_SENTRY_DSN || '',
      },
    },
  ],
  // Ensure helper fetches hit the ephemeral API, not a local `npm run dev` on :4001.
  env: {
    ...process.env,
    E2E_API_PORT: process.env.E2E_API_PORT || '4001',
    PW_API_URL: `http://127.0.0.1:${process.env.E2E_API_PORT || 4001}/api`,
  },
});
