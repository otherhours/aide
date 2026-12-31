import { expect } from "e2e";

import { test, WEB } from "./platy.ts";

test(
  "An automatic thread title keeps a Khmer conjunct intact",
  WEB,
  async ({ platy, app, screen }) => {
    await platy.project("demo");
    await platy.open();
    const prefix = "a".repeat(47);
    const composer = screen.getByRole("textbox");
    await composer.waitFor({ timeout: 120_000 });
    await composer.fill(`${prefix} ក្ក additional text`);
    await composer.press("Enter");

    const title = screen.getByRole("heading", new RegExp(`^${prefix}`));
    await title.waitFor();
    await app.screenshot("first-message-title");
    expect(await title.textContent()).toBe(`${prefix}...`);
  },
);
