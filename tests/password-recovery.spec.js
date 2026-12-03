const { test, expect } = require('@playwright/test');
const { PasswordRecoveryPage } = require('../pages/PasswordRecoveryPage');

const { ECOROUTE_EMAIL, ECOROUTE_RESET_LINK } = process.env;

/** Checks the API reply leaks nothing, then records it in the report. */
async function expectNeutralReply(response) {
  const body = await response.text();
  expect(response.status()).toBe(200);
  expect(body).not.toMatch(/token|userId|username|fullName|not (found|registered)|no account/i);
  test.info().annotations.push({ type: 'observed response', description: `HTTP ${response.status()}: ${body}` });
}

/** Fails the test if the browser ever sends the reset request. */
function watchResetCalls(page) {
  const calls = [];
  page.on('request', (r) => r.url().includes('/api/Auth/reset-password') && calls.push(r.url()));
  return calls;
}

test.describe('Password Recovery', () => {
  // Keep first: the registered-email test sends a new reset email that may invalidate the saved link.
  test('AUTH-PASS-UP-03: mismatched passwords rejected on a valid reset link', async ({ page }) => {
    test.skip(!ECOROUTE_RESET_LINK, 'BLOCKED: no valid reset link. Set ECOROUTE_RESET_LINK from the test inbox');
    const recovery = new PasswordRecoveryPage(page);
    const calls = watchResetCalls(page);
    await recovery.openResetLink(ECOROUTE_RESET_LINK);
    await expect(recovery.resetHeading).toBeVisible();
    await expect(recovery.invalidLinkMessage).toBeHidden();

    await recovery.submitNewPassword('Reset@12345', 'Reset@54321');

    await expect(recovery.mismatchMessage).toBeVisible();
    // Not toHaveURL(): its failure message would print the token.
    expect(new URL(page.url()).pathname).toBe('/reset-password');
    expect(calls).toHaveLength(0);
  });

  test('AUTH-PASS-HP-04 (request step): request password reset for a registered email', async ({ page }) => {
    test.skip(!ECOROUTE_EMAIL, 'BLOCKED: ECOROUTE_EMAIL (registered test account) is not set in .env');
    const recovery = new PasswordRecoveryPage(page);
    await recovery.openForgotPassword();
    await expect(page).toHaveURL(/\/forgot-password$/);

    const response = await recovery.requestReset(ECOROUTE_EMAIL);

    await expectNeutralReply(response);
    await expect(recovery.checkEmailHeading).toBeVisible();
    await expect(recovery.neutralMessage).toBeVisible();
    // Email delivery is not verified here: that needs inbox access.
  });

  test('AUTH-PASS-UP-01: unregistered email gets a neutral response', async ({ page }) => {
    const recovery = new PasswordRecoveryPage(page);
    await recovery.openForgotPassword();

    const response = await recovery.requestReset(`nobody-${Date.now()}@example.com`);

    // Same status and wording as the registered-email test, so accounts cannot be enumerated.
    await expectNeutralReply(response);
    await expect(recovery.checkEmailHeading).toBeVisible();
    await expect(recovery.neutralMessage).toBeVisible();
    await expect(page.getByText(/not (found|registered)|does not exist|no account/i)).toHaveCount(0);
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test('Supplementary: browser-side mismatch validation (placeholder token, NOT a valid-token test)', async ({ page }) => {
    const recovery = new PasswordRecoveryPage(page);
    const calls = watchResetCalls(page);
    await page.goto('/reset-password?token=placeholder-not-a-real-token');
    await expect(recovery.resetButton).toBeEnabled();

    await recovery.submitNewPassword('Reset@12345', 'Reset@54321');

    await expect(recovery.mismatchMessage).toBeVisible();
    await expect(page).toHaveURL(/\/reset-password/);
    expect(calls).toHaveLength(0);
  });

  test('Supplementary: reset page without a token is rejected', async ({ page }) => {
    const recovery = new PasswordRecoveryPage(page);
    await page.goto('/reset-password');

    await expect(recovery.invalidLinkMessage).toBeVisible();
  });
});
