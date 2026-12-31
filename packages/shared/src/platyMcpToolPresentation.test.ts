import { describe, expect, it } from "vite-plus/test";

import {
  PLATY_MCP_TOOL_NAMES,
  resolvePlatyMcpSummaryAction,
  resolvePlatyMcpToolPresentation,
} from "./platyMcpToolPresentation.ts";

describe("resolvePlatyMcpToolPresentation", () => {
  it("recognizes every platy tool across provider prefixes and completion suffixes", () => {
    for (const tool of PLATY_MCP_TOOL_NAMES) {
      const presentation = resolvePlatyMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__platy__",
        "mcp__platy-code__",
        "mcp__platy_code__",
        "platy-code.",
        "platy.",
        "platy-code-direct.",
        "mcp__platy_code_direct__",
        "platy_code/",
        "platy:",
        "mcp_platy_",
        "platy ",
        "platy-code · ",
      ]) {
        expect(resolvePlatyMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolvePlatyMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolvePlatyMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolvePlatyMcpSummaryAction("mcp__platy__platy_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolvePlatyMcpSummaryAction("platy_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolvePlatyMcpSummaryAction("platy_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolvePlatyMcpSummaryAction("platy_thread_configure", {})).toBe("thread-configuration");
    expect(
      resolvePlatyMcpSummaryAction("platy_thread_configure", {
        toolName: "platy_thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolvePlatyMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolvePlatyMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
