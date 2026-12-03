const { test: setup, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');

const authFile = 'playwright/.auth/user.json';
const { ECOROUTE_USERNAME, ECOROUTE_EMAIL, ECOROUTE_PASSWORD } = process.env;
// The login form accepts a username or an email.
const loginId = ECOROUTE_USERNAME || ECOROUTE_EMAIL;

setup('authenticate dedicated test account', async ({ page }) => {
  setup.skip(!loginId || !ECOROUTE_PASSWORD, 'BLOCKED: set ECOROUTE_EMAIL (or ECOROUTE_USERNAME) and ECOROUTE_PASSWORD in .env');

  const login = new LoginPage(page);
  await login.goto();
  await login.rememberMeLabel.click();
  await expect(login.rememberMe).toBeChecked();
  await login.login(loginId, ECOROUTE_PASSWORD);

  // /verify-code means 2FA is still on; /welcome means onboarding is unfinished.
  await expect(page, 'account must have 2FA OFF and onboarding finished').toHaveURL(/\/dashboard/);
  await page.context().storageState({ path: authFile });
});
