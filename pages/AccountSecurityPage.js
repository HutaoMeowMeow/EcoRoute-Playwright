const { fillSecret } = require('./fillSecret');

class AccountSecurityPage {
  constructor(page) {
    this.page = page;

    // Navigation
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.accountTab = page.getByRole('link', { name: /^Account Profile/ });
    this.securityTab = page.getByRole('link', { name: /^Security Password/ });

    // Account section. The app has no label association or test ids here, hence the CSS classes.
    this.accountHeading = page.getByRole('heading', { name: 'Account Information' });
    this.fullName = this.#accountValue('Full Name');
    this.email = this.#accountValue('Email Address');

    // Change password
    this.currentPassword = page.getByLabel('Current Password', { exact: true });
    this.newPassword = page.getByLabel('New Password', { exact: true });
    this.confirmPassword = page.getByLabel('Confirm New Password', { exact: true });
    this.updatePasswordButton = page.getByRole('button', { name: 'Update Password' });
    this.passwordError = page.locator('#change-password .password-message.error');
    this.passwordSuccess = page.locator('#change-password .password-message.success');

    // Two-factor authentication. The toggle has no checked state, only an accessible name.
    this.twoFactorToggle = page.getByRole('button', { name: /^(Enable|Disable) two-factor authentication$/ });
    this.twoFactorSuccess = page.locator('.two-factor-message.success');
    this.disableDialog = page.getByRole('dialog', { name: 'Turn off two-factor authentication?' });
  }

  #accountValue(label) {
    return this.page.locator('.information-item').filter({ hasText: label }).locator('.information-value');
  }

  async openSettings() {
    await this.page.goto('/dashboard');
    await this.settingsLink.click();
  }

  async openAccountSection() {
    await this.openSettings();
    await this.accountTab.click();
  }

  async openSecuritySection() {
    await this.openSettings();
    await this.securityTab.click();
  }

  async isTwoFactorEnabled() {
    // The toggle renders only after the setting has loaded.
    await this.twoFactorToggle.waitFor();
    return (await this.twoFactorToggle.getAttribute('aria-label')).startsWith('Disable');
  }

  async disableTwoFactor(password) {
    await this.twoFactorToggle.click();
    await fillSecret(this.disableDialog.getByLabel('Password', { exact: true }), password);
    await this.disableDialog.getByRole('button', { name: 'Turn Off 2FA' }).click();
    await this.disableDialog.waitFor({ state: 'hidden' });
  }

  async changePassword(current, next) {
    await fillSecret(this.currentPassword, current);
    await fillSecret(this.newPassword, next);
    await fillSecret(this.confirmPassword, next);
    await this.updatePasswordButton.click();
  }
}

module.exports = { AccountSecurityPage };
