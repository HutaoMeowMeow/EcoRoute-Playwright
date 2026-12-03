const { test, expect } = require('@playwright/test');
const { AccountSecurityPage } = require('../pages/AccountSecurityPage');
const { LoginPage } = require('../pages/LoginPage');

const { ECOROUTE_USERNAME, ECOROUTE_EMAIL, ECOROUTE_PASSWORD } = process.env;

test.describe('Account Security', () => {
  test.skip(!ECOROUTE_EMAIL || !ECOROUTE_PASSWORD,
    'BLOCKED: dedicated test account credentials are not set in .env');
  test.use({ storageState: 'playwright/.auth/user.json' });

  test('AUTH-ACC-HP-01: view account details', async ({ page }) => {
    const account = new AccountSecurityPage(page);
    const me = page.waitForResponse((r) => r.url().endsWith('/api/Users/me') && r.ok());
    await account.openAccountSection();
    const user = await (await me).json();

    await expect(page).toHaveURL(/\/settings\/account$/);
    await expect(account.accountHeading).toBeVisible();
    await expect(account.fullName).toBeVisible();
    await expect(account.fullName).toHaveText(user.fullName);
    await expect(account.email).toBeVisible();
    await expect(account.email).toHaveText(ECOROUTE_EMAIL, { ignoreCase: true });
  });

  test('AUTH-ACC-HP-02: turn on two-factor authentication', async ({ page }) => {
    const account = new AccountSecurityPage(page);
    await account.openSecuritySection();
    await expect(page).toHaveURL(/\/settings\/security$/);
    // Leftover from an interrupted run: restore the OFF precondition first.
    if (await account.isTwoFactorEnabled()) await account.disableTwoFactor(ECOROUTE_PASSWORD);

    try {
      await expect(account.twoFactorToggle).toHaveAccessibleName('Enable two-factor authentication');
      await expect(account.twoFactorToggle).toBeEnabled();
      await account.twoFactorToggle.click();

      await expect(account.twoFactorSuccess).toBeVisible();
      test.info().annotations.push({ type: 'observed 2FA message', description: await account.twoFactorSuccess.innerText() });
      await expect(account.twoFactorSuccess).toHaveText('Two-factor authentication enabled.');
      await page.reload();
      await expect(account.twoFactorToggle).toHaveAccessibleName('Disable two-factor authentication');
    } finally {
      // Leaving 2FA on would make the next login demand an emailed code.
      await page.reload();
      if (await account.isTwoFactorEnabled()) await account.disableTwoFactor(ECOROUTE_PASSWORD);
      await expect(account.twoFactorToggle).toHaveAccessibleName('Enable two-factor authentication');
    }
  });

  test('AUTH-ACC-UP-02: change password with wrong current password', async ({ page, browser }) => {
    const account = new AccountSecurityPage(page);
    // Derived from the real password so it is recoverable if the app wrongly accepts it.
    const newPassword = `${ECOROUTE_PASSWORD.slice(0, 40)}#New1a`;
    await account.openSecuritySection();

    const response = page.waitForResponse((r) => r.url().endsWith('/api/Users/password'));
    await account.changePassword('Wrong#Current9x', newPassword);

    const status = (await response).status();
    await expect(account.passwordError).toBeVisible();
    test.info().annotations.push({ type: 'observed rejection', description: `HTTP ${status}: ${await account.passwordError.innerText()}` });
    expect(status).toBe(400);
    await expect(account.passwordError).toHaveText('Current password is incorrect.');
    await expect(account.passwordSuccess).toBeHidden();

    // The original password must still log in.
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      const freshPage = await context.newPage();
      const login = new LoginPage(freshPage);
      await login.goto();
      await login.login(ECOROUTE_USERNAME || ECOROUTE_EMAIL, ECOROUTE_PASSWORD);
      await expect(freshPage).toHaveURL(/\/dashboard/);
    } finally {
      await context.close();
    }
  });
});
