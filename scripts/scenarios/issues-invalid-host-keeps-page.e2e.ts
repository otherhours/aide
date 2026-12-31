import { expect } from "e2e";

import { test, WEB } from "./platy.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ platy, app, browser }) => {
  await platy.project("demo");
  await platy.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
