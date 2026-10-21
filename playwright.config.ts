import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser', timeout: 60000, workers: 1,
  reporter: 'line', use: { baseURL: 'http://127.0.0.1:5174', headless: true, trace: 'retain-on-failure' },
  webServer: { command: 'npx next start --port 5174', url: 'http://127.0.0.1:5174', reuseExistingServer: true, timeout: 180000 },
});
