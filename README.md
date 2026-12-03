# EcoRoute AI: Playwright E2E tests

End-to-end tests for <https://ecorouteai.com>, written in JavaScript with Playwright and the Page Object Model.
Login is shared setup (`tests/auth.setup.js`), not one of the tested modules.

| Module | Test | Needs |
|---|---|---|
| Account Security | AUTH-ACC-HP-01 view account details | test account |
| Account Security | AUTH-ACC-HP-02 turn on 2FA, verify after reload | test account |
| Account Security | AUTH-ACC-UP-02 wrong current password rejected | test account |
| Password Recovery | AUTH-PASS-HP-04 request reset (request step only) | registered email |
| Password Recovery | AUTH-PASS-UP-01 unregistered email | nothing |
| Password Recovery | AUTH-PASS-UP-03 password mismatch on valid link | reset link from inbox |
| Password Recovery | Supplementary: mismatch validation with a placeholder token | nothing |
| Password Recovery | Supplementary: reset page without a token | nothing |

A test with a missing prerequisite is **skipped** with a `BLOCKED:` reason. Skipped is not passed.

## Project layout

```
pages/                 page objects (locators and reusable actions) and fillSecret.js
tests/                 auth.setup.js and the two spec files (assertions)
playwright/.auth/      saved login state (git-ignored, created at run time)
playwright.config.js
```

## Install

Requires Node.js 20.12 or newer.

```bash
npm install
npx playwright install chromium
```

## Configure

Copy `.env.example` to `.env` and fill it in.

| Variable | Meaning |
|---|---|
| `ECOROUTE_USERNAME` | Test account username (optional: the email is used to log in if empty) |
| `ECOROUTE_EMAIL` | Test account email |
| `ECOROUTE_PASSWORD` | Test account password |
| `ECOROUTE_RESET_LINK` | Full link from the reset email (expires after 1 hour) |

Use a **dedicated test account**, never a personal or production one. It must have onboarding finished and 2FA **off**.

## Run

```bash
npm test                  # everything
npm run test:account      # Account Security only
npm run test:recovery     # Password Recovery only
npm run report            # open the HTML report
```

To get the reset link: request a reset on `/forgot-password` for the test account, copy the link from the email into `.env`, then run
`npx playwright test --project=chromium-password-recovery -g AUTH-PASS-UP-03`.
The mismatch test runs before the registered-email test, because that one sends a new reset email.

## Report screenshot

Start the report server in one terminal (`npm run report -- --port 9323`), then run in another:

```bash
npx playwright screenshot --full-page --viewport-size=1400,900 --wait-for-timeout=1500 "http://localhost:9323/#?q=s:passed%20s:failed%20s:flaky%20s:skipped" playwright-report-screenshot.png
```

The filter in the URL is needed because the report hides skipped tests by default.

## Cautions

- The 2FA test switches 2FA on and then off again. If a run is killed in between, turn 2FA off by hand (an emailed code is needed to log in).
- The wrong-password test expects rejection. If the app wrongly accepted it, the new password would be the old one (first 40 characters) followed by `#New1a`.
- Secrets are kept out of reports: passwords and the email are typed with `pages/fillSecret.js` (not `fill()`), the reset link is opened without `page.goto()`, and traces are off in every project because they record passwords, cookies and tokens. If you turn a trace on to debug, do not share it.
- Failure screenshots and error messages can still show account details such as the email. `playwright-report/` is git-ignored; review it before sharing.
- Email delivery is not verified. The tests check only what the application shows and returns.

## Limitations

- The password-mismatch check happens in the browser before the token is sent to the server. Even with a real link, that test cannot prove the server still accepts the token. Proving that would mean actually resetting the password.
- The 2FA toggle exposes no checked state, so its accessible name (Enable / Disable) is asserted. `toBeChecked()` is used on the login "Remember me" checkbox.
- A few Settings values have no label or test id in the app, so their page objects use CSS classes.
