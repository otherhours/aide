import { expect } from "e2e";

import { test, WEB } from "./aide.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ aide, app, screen }) => {
    const project = await aide.project("demo");
    const thread = await aide.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await aide.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
