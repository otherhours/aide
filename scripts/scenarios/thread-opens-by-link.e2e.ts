import { expect } from "e2e";

import { test, WEB } from "./diffy.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ diffy, app, screen }) => {
    const project = await diffy.project("demo");
    const thread = await diffy.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await diffy.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
