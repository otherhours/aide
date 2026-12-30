import { expect } from "e2e";

import { test, WEB } from "./aide.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ aide, app, browser }) => {
  await aide.project("demo");
  await aide.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
