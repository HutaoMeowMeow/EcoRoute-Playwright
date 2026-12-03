const { fillSecret } = require('./fillSecret');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password', { exact: true });
    this.rememberMe = page.getByRole('checkbox', { name: 'Remember me' });
    // The checkbox input is visually replaced, so users click its text.
    this.rememberMeLabel = page.getByText('Remember me');
    this.logInButton = page.getByRole('button', { name: 'Log In' });
  }

  async goto() {
    await this.page.goto('/login');
  }

  async login(username, password) {
    await fillSecret(this.username, username);
    await fillSecret(this.password, password);
    await this.logInButton.click();
  }
}

module.exports = { LoginPage };
