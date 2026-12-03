const { fillSecret } = require('./fillSecret');

class PasswordRecoveryPage {
  constructor(page) {
    this.page = page;

    // Forgot password
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot password?' });
    this.emailInput = page.getByPlaceholder('Enter your email address');
    this.sendLinkButton = page.getByRole('button', { name: /Send Reset Link/ });
    this.checkEmailHeading = page.getByRole('heading', { name: 'Check your email' });
    this.neutralMessage = page.getByText('If an account exists for that email, a password reset link has been sent.');

    // Reset password
    this.resetHeading = page.getByRole('heading', { name: 'Reset Password' });
    this.newPassword = page.getByLabel('New Password', { exact: true });
    this.confirmPassword = page.getByLabel('Confirm New Password', { exact: true });
    this.resetButton = page.getByRole('button', { name: /Reset Password/ });
    this.mismatchMessage = page.getByText('Passwords do not match.');
    this.invalidLinkMessage = page.getByText('This password reset link is invalid or incomplete.');
  }

  async openForgotPassword() {
    await this.page.goto('/login');
    await this.forgotPasswordLink.click();
  }

  /** Submits the form and returns the API response. */
  async requestReset(email) {
    await fillSecret(this.emailInput, email);
    const response = this.page.waitForResponse((r) => r.url().includes('/api/Auth/forgot-password'));
    await this.sendLinkButton.click();
    return response;
  }

  /** Opens an emailed link without page.goto(), which would record the token in the report. */
  async openResetLink(link) {
    await this.page.goto('/login');
    await this.page.evaluate((url) => { window.location.href = url; }, link);
    await this.page.waitForURL(/\/reset-password/);
  }

  async submitNewPassword(password, confirmation) {
    await this.newPassword.fill(password);
    await this.confirmPassword.fill(confirmation);
    await this.resetButton.click();
  }
}

module.exports = { PasswordRecoveryPage };
