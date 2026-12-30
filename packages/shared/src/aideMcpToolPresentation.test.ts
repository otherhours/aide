import { describe, expect, it } from "vite-plus/test";

import {
  AIDE_MCP_TOOL_NAMES,
  resolveAideMcpSummaryAction,
  resolveAideMcpToolPresentation,
} from "./aideMcpToolPresentation.ts";

describe("resolveAideMcpToolPresentation", () => {
  it("recognizes every aide tool across provider prefixes and completion suffixes", () => {
    for (const tool of AIDE_MCP_TOOL_NAMES) {
      const presentation = resolveAideMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__aide__",
        "mcp__aide-code__",
        "mcp__aide_code__",
        "aide-code.",
        "aide.",
        "aide-code-direct.",
        "mcp__aide_code_direct__",
        "aide_code/",
        "aide:",
        "mcp_aide_",
        "aide ",
        "aide-code · ",
      ]) {
        expect(resolveAideMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveAideMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolveAideMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveAideMcpSummaryAction("mcp__aide__aide_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveAideMcpSummaryAction("aide_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveAideMcpSummaryAction("aide_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveAideMcpSummaryAction("aide_thread_configure", {})).toBe("thread-configuration");
    expect(
      resolveAideMcpSummaryAction("aide_thread_configure", {
        toolName: "aide_thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolveAideMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveAideMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
