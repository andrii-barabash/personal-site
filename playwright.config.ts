import { defineConfig, devices } from '@playwright/test';

// Not 4321: that is the dev server's port, and reuseExistingServer would happily
// test the dev build (dev toolbar and all) instead of the production output.
const PORT = 4329;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 15'] } },
  ],
  // Tests run against the real production build, not the dev server, so what CI
  // checks is what Cloudflare serves.
  webServer: {
    command: `npm run build && npx astro preview --port ${PORT}`,
    // Astro 7 auto-backgrounds "astro preview" when it detects an AI-agent
    // shell.
    // Playwright needs the process to stay in the foreground or it reports the
    // server as having exited early. Any value here opts out of that detection.
    env: { ASTRO_PREVIEW_BACKGROUND: '0' },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
