import { describe, expect, it } from "vite-plus/test";

import {
  DIFFY_MCP_TOOL_NAMES,
  resolveDiffyMcpSummaryAction,
  resolveDiffyMcpToolPresentation,
} from "./diffyMcpToolPresentation.ts";

describe("resolveDiffyMcpToolPresentation", () => {
  it("recognizes every diffy tool across provider prefixes and completion suffixes", () => {
    for (const tool of DIFFY_MCP_TOOL_NAMES) {
      const presentation = resolveDiffyMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__diffy__",
        "mcp__diffy-code__",
        "mcp__diffy_code__",
        "diffy-code.",
        "diffy.",
        "diffy-code-direct.",
        "mcp__diffy_code_direct__",
        "diffy_code/",
        "diffy:",
        "mcp_diffy_",
        "diffy ",
        "diffy-code · ",
      ]) {
        expect(resolveDiffyMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveDiffyMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolveDiffyMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveDiffyMcpSummaryAction("mcp__diffy__diffy_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveDiffyMcpSummaryAction("diffy_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveDiffyMcpSummaryAction("diffy_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveDiffyMcpSummaryAction("diffy_thread_configure", {})).toBe("thread-configuration");
    expect(
      resolveDiffyMcpSummaryAction("diffy_thread_configure", {
        toolName: "diffy_thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolveDiffyMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveDiffyMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
