const fs = require('fs');
const { defineConfig, devices } = require('@playwright/test');

if (fs.existsSync('.env')) process.loadEnvFile('.env');

const chrome = devices['Desktop Chrome'];

module.exports = defineConfig({
  testDir: './tests',
  // One shared test account: parallel runs would race on its 2FA setting.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://ecorouteai.com',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    // No traces: they record passwords, session cookies and the reset token. No login screenshot either.
    { name: 'chromium-auth-setup', testMatch: /auth\.setup\.js/, use: { ...chrome, trace: 'off', screenshot: 'off' } },
    { name: 'chromium-account-security', testMatch: /account-security\.spec\.js/, dependencies: ['chromium-auth-setup'], use: { ...chrome, trace: 'off' } },
    { name: 'chromium-password-recovery', testMatch: /password-recovery\.spec\.js/, use: { ...chrome, trace: 'off' } },
  ],
});
