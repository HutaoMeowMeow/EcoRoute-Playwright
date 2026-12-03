/** Types a secret without recording it: the HTML report stores the arguments of fill(), not of evaluate(). */
async function fillSecret(locator, value) {
  await locator.click(); // same visibility/enabled checks a user needs
  await locator.evaluate((el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

module.exports = { fillSecret };
