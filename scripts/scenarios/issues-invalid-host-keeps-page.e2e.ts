import { expect } from "e2e";

import { test, WEB } from "./diffy.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ diffy, app, browser }) => {
  await diffy.project("demo");
  await diffy.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
