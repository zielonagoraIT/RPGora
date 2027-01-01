import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const isCI = Boolean(process.env.CI);
// Lets machines with a preinstalled Chromium skip `playwright install`.
const executablePath = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: isCI,
  // Machines of GitHub differ in speed by half. At the usual 30 seconds a slow one failed tests that
  // had passed on the same code minutes before.
  timeout: isCI ? 60_000 : 30_000,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${String(port)}`,
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  // Tests run against the production build, the same files that go to the server.
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${String(port)} --strictPort`,
    port,
    reuseExistingServer: false,
  },
});
