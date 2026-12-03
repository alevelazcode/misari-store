import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against a production build that includes the clearly-labelled
 * development fixtures (SHOW_FIXTURES=true) and a fake Formspree form ID.
 * All third-party network requests are blocked or mocked in tests.
 */
const PORT = 4329;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'es-AR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `pnpm build:fixtures && pnpm preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /screenshots\.spec/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /screenshots\.spec/ },
    { name: 'screenshots', use: { ...devices['Desktop Chrome'] }, testMatch: /screenshots\.spec/ },
  ],
});
