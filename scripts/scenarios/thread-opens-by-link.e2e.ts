import { expect } from "e2e";

import { test, WEB } from "./platy.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ platy, app, screen }) => {
    const project = await platy.project("demo");
    const thread = await platy.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await platy.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
