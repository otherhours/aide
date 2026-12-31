import { expect } from "e2e";

import { test, WEB } from "./platy.ts";

test(
  "Tab moves from the add-project Git URL field to its submit button",
  WEB,
  async ({ platy, app, screen, browser }) => {
    await platy.project("demo");
    await platy.open();

    await screen.getByRole("combobox", "Projects").tap();
    await screen.getByRole("option", "Add project").tap();
    await screen.getByText("Git URL").tap();
    await screen.getByRole("combobox").fill("https://github.com/otherhours/platy.git");
    const submit = screen.getByRole("button", "Continue (Enter)");
    await expect(submit).toBeEnabled();

    await browser.keyboard.press("Tab");
    await app.screenshot("after-tab");
    await expect(submit).toBeFocused();
  },
);
