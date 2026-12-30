import { ProviderDriverKind, ProviderInstanceId } from "@aide/contracts/providerInstance";
import type { ServerProvider } from "@aide/contracts/server";
import { describe, expect, it } from "vite-plus/test";
import { buildHeaderUsageBarSummary, togglePinnedUsageBarWindow } from "./headerUsageBars.ts";

const NOW_ISO = "2026-12-30T17:00:00.000Z";
const NOW = Date.parse(NOW_ISO);

function makeProvider(
  id: string,
  driver: string,
  windows: NonNullable<ServerProvider["usageLimits"]>["windows"],
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(id),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: NOW_ISO,
    models: [],
    usageLimits: {
      checkedAt: NOW_ISO,
      windows,
    },
  } as unknown as ServerProvider;
}

describe("buildHeaderUsageBarSummary", () => {
  const claude = makeProvider("claude-1", "claudeAgent", [
    { id: "five_hour", kind: "session", label: "5h", usedPercent: 30 },
    { id: "seven_day_opus", kind: "weekly", label: "Opus", usedPercent: 10 },
    { id: "seven_day", kind: "weekly", label: "Weekly", usedPercent: 85 },
  ]);
  const codex = makeProvider("codex-1", "codex", [
    { id: "primary", kind: "session", label: "5h", usedPercent: 20 },
    { id: "secondary", kind: "weekly", label: "Weekly", usedPercent: 95 },
  ]);
  const cursor = makeProvider("cursor-1", "cursor", [
    { id: "apiPercentUsed", kind: "monthly", label: "API", usedPercent: 40 },
    { id: "autoPercentUsed", kind: "monthly", label: "Auto", usedPercent: 20 },
  ]);

  it("returns empty entries when off", () => {
    const result = buildHeaderUsageBarSummary({
      mode: "off",
      activeProviderInstanceId: claude.instanceId,
      providers: [claude, codex],
      now: NOW,
      showUsed: false,
    });
    expect(result.visible).toEqual([]);
    expect(result.all).toEqual([]);
  });

  it("orders active provider first, picks five_hour + seven_day for Claude, and honors showUsed", () => {
    const remaining = buildHeaderUsageBarSummary({
      mode: "all",
      activeProviderInstanceId: claude.instanceId,
      providers: [codex, claude, cursor],
      now: NOW,
      showUsed: false,
    });
    expect(remaining.visible.map((p) => p.instanceId)).toEqual([
      claude.instanceId,
      codex.instanceId,
      cursor.instanceId,
    ]);
    expect(remaining.visible[0]!.bars.map((b) => [b.id, b.displayedPercent, b.tone])).toEqual([
      ["five_hour", 70, null],
      ["seven_day", 15, "warning"],
    ]);

    const used = buildHeaderUsageBarSummary({
      mode: "all",
      activeProviderInstanceId: claude.instanceId,
      providers: [claude],
      now: NOW,
      showUsed: true,
    });
    expect(used.visible[0]!.bars.map((b) => b.displayedPercent)).toEqual([30, 85]);
  });

  it("tracks overflow count and worst hidden tone when above maxVisible", () => {
    const extra1 = makeProvider("p-4", "antigravity", [
      { id: "gemini-session", kind: "session", label: "Session", usedPercent: 10 },
    ]);
    const extra2 = makeProvider("p-5", "copilot", [
      { id: "monthly", kind: "monthly", label: "Monthly", usedPercent: 95 },
    ]);
    const result = buildHeaderUsageBarSummary({
      mode: "all",
      activeProviderInstanceId: cursor.instanceId,
      providers: [cursor, claude, codex, extra1, extra2],
      now: NOW,
      showUsed: false,
      maxVisible: 2,
    });
    expect(result.visible).toHaveLength(2);
    expect(result.overflowCount).toBe(3);
    expect(result.overflowTone).toBe("error");
  });

  it("isolates active provider and reports otherTightTone in active mode", () => {
    const result = buildHeaderUsageBarSummary({
      mode: "active",
      activeProviderInstanceId: cursor.instanceId,
      providers: [claude, codex, cursor],
      now: NOW,
      showUsed: false,
    });
    expect(result.visible.map((p) => p.instanceId)).toEqual([cursor.instanceId]);
    expect(result.otherTightTone).toBe("error");
  });

  it("filters to only tight providers in alerts mode", () => {
    const result = buildHeaderUsageBarSummary({
      mode: "alerts",
      activeProviderInstanceId: cursor.instanceId,
      providers: [cursor, claude, codex],
      now: NOW,
      showUsed: false,
    });
    expect(result.visible.map((p) => p.instanceId)).toEqual([codex.instanceId, claude.instanceId]);
  });

  it("renders pinned windows in order, marks duplicate providers with showWindowLabel, and skips stale pins", () => {
    const result = buildHeaderUsageBarSummary({
      mode: "all",
      activeProviderInstanceId: cursor.instanceId,
      providers: [claude, codex, cursor],
      now: NOW,
      showUsed: false,
      pinned: [
        { instanceId: claude.instanceId, windowId: "seven_day" },
        { instanceId: codex.instanceId, windowId: "secondary" },
        { instanceId: claude.instanceId, windowId: "five_hour" },
        { instanceId: ProviderInstanceId.make("missing"), windowId: "foo" },
        { instanceId: claude.instanceId, windowId: "seven_day" },
      ],
    });
    expect(result.visible).toEqual([]);
    expect(
      result.pinned.map((item) => [
        item.instanceId,
        item.window.id,
        item.window.displayedPercent,
        item.showWindowLabel,
      ]),
    ).toEqual([
      [claude.instanceId, "seven_day", 15, true],
      [codex.instanceId, "secondary", 5, false],
      [claude.instanceId, "five_hour", 70, true],
    ]);
  });

  it("toggles pinned windows cleanly", () => {
    const added = togglePinnedUsageBarWindow([], claude.instanceId, "five_hour");
    expect(added).toEqual([{ instanceId: claude.instanceId, windowId: "five_hour" }]);
    const removed = togglePinnedUsageBarWindow(added, claude.instanceId, "five_hour");
    expect(removed).toEqual([]);
  });
});
