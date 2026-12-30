import type { ProviderInstanceId } from "@aide/contracts/providerInstance";
import type { ServerProviderUsageWindow } from "@aide/contracts/providerUsageLimits";
import type { ServerProvider } from "@aide/contracts/server";
import type { PinnedUsageBarWindow, UsageBarDisplay } from "@aide/contracts/settings";
import {
  paceOf,
  paceRemainingPercent,
  planUsageWindows,
  remainingPercent,
  usageLimitDisplayPercent,
} from "@aide/shared/usageLimits";

export type HeaderUsageTone = "error" | "warning" | null;

export interface HeaderUsageWindowBar {
  readonly id: string;
  readonly kind: ServerProviderUsageWindow["kind"];
  readonly label: string;
  readonly leftPercent: number;
  readonly displayedPercent: number;
  readonly tone: HeaderUsageTone;
  readonly ahead: boolean;
}

export interface HeaderUsageProviderEntry {
  readonly instanceId: ProviderInstanceId;
  readonly driver: ServerProvider["driver"];
  readonly displayName: string | undefined;
  readonly isActive: boolean;
  readonly bars: readonly HeaderUsageWindowBar[];
  readonly allWindows: readonly HeaderUsageWindowBar[];
  readonly worstTone: HeaderUsageTone;
}

export interface HeaderUsagePinnedItem {
  readonly key: string;
  readonly instanceId: ProviderInstanceId;
  readonly driver: ServerProvider["driver"];
  readonly displayName: string | undefined;
  readonly window: HeaderUsageWindowBar;
  readonly showWindowLabel: boolean;
}

export interface HeaderUsageBarSummary {
  readonly visible: readonly HeaderUsageProviderEntry[];
  readonly pinned: readonly HeaderUsagePinnedItem[];
  readonly all: readonly HeaderUsageProviderEntry[];
  readonly overflowCount: number;
  readonly overflowTone: HeaderUsageTone;
  readonly otherTightTone: HeaderUsageTone;
}

export const DEFAULT_MAX_HEADER_USAGE_PROVIDERS = 4;

function toneRank(tone: HeaderUsageTone): number {
  if (tone === "error") return 2;
  if (tone === "warning") return 1;
  return 0;
}

function worseTone(a: HeaderUsageTone, b: HeaderUsageTone): HeaderUsageTone {
  return toneRank(b) > toneRank(a) ? b : a;
}

function windowTone(left: number, ahead: boolean): HeaderUsageTone {
  if (left <= 10) return "error";
  if (left <= 20 || ahead) return "warning";
  return null;
}

function pickProviderBars(
  windows: readonly HeaderUsageWindowBar[],
): readonly HeaderUsageWindowBar[] {
  if (windows.length <= 2) return windows;
  const session = windows.find((entry) => entry.kind === "session");
  const weekly =
    windows.find((entry) => entry.id === "seven_day") ??
    windows.find((entry) => entry.kind === "weekly");
  if (session && weekly) return [session, weekly];
  return windows.slice(0, 2);
}

function summarizeProvider(
  provider: ServerProvider,
  activeProviderInstanceId: ProviderInstanceId | null,
  now: number,
  showUsed: boolean,
): HeaderUsageProviderEntry | null {
  const rawWindows = planUsageWindows(provider.driver, provider.usageLimits?.windows ?? []);
  if (rawWindows.length === 0) return null;

  const summarized: HeaderUsageWindowBar[] = rawWindows.map((window) => {
    const left = remainingPercent(window);
    const pace = paceOf(window, now);
    const timeLeft = paceRemainingPercent(window, now);
    const ahead =
      pace === "ahead" && left > 0 && timeLeft !== null && left < timeLeft && timeLeft < 100;
    return {
      id: window.id,
      kind: window.kind,
      label: window.label,
      leftPercent: left,
      displayedPercent: usageLimitDisplayPercent(left, showUsed),
      tone: windowTone(left, ahead),
      ahead,
    };
  });

  let worstTone: HeaderUsageTone = null;
  for (const entry of summarized) {
    worstTone = worseTone(worstTone, entry.tone);
  }

  return {
    instanceId: provider.instanceId,
    driver: provider.driver,
    displayName: provider.displayName?.trim() || undefined,
    isActive: activeProviderInstanceId !== null && provider.instanceId === activeProviderInstanceId,
    bars: pickProviderBars(summarized),
    allWindows: summarized,
    worstTone,
  };
}

export function togglePinnedUsageBarWindow(
  pinned: readonly PinnedUsageBarWindow[],
  instanceId: ProviderInstanceId,
  windowId: string,
): readonly PinnedUsageBarWindow[] {
  const index = pinned.findIndex(
    (item) => item.instanceId === instanceId && item.windowId === windowId,
  );
  if (index === -1) return [...pinned, { instanceId, windowId }];
  return [...pinned.slice(0, index), ...pinned.slice(index + 1)];
}

export function buildHeaderUsageBarSummary(input: {
  readonly mode: UsageBarDisplay;
  readonly activeProviderInstanceId: ProviderInstanceId | null;
  readonly providers: readonly ServerProvider[];
  readonly now: number;
  readonly showUsed: boolean;
  readonly pinned?: readonly PinnedUsageBarWindow[];
  readonly maxVisible?: number;
}): HeaderUsageBarSummary {
  if (input.mode === "off") {
    return {
      visible: [],
      pinned: [],
      all: [],
      overflowCount: 0,
      overflowTone: null,
      otherTightTone: null,
    };
  }

  const maxVisible = input.maxVisible ?? DEFAULT_MAX_HEADER_USAGE_PROVIDERS;
  const entries = input.providers
    .map((provider) =>
      summarizeProvider(provider, input.activeProviderInstanceId, input.now, input.showUsed),
    )
    .filter((entry): entry is HeaderUsageProviderEntry => entry !== null);

  // Keep the active provider first, then surface tighter limits while keeping relative order stable.
  const ordered = [...entries].sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return toneRank(b.worstTone) - toneRank(a.worstTone);
  });

  const pinnedList = input.pinned ?? [];
  if (pinnedList.length > 0) {
    const byInstance = new Map(ordered.map((entry) => [entry.instanceId, entry]));
    const resolved: Array<{
      readonly key: string;
      readonly entry: HeaderUsageProviderEntry;
      readonly window: HeaderUsageWindowBar;
    }> = [];
    const seen = new Set<string>();
    const countByInstance = new Map<ProviderInstanceId, number>();

    for (const ref of pinnedList) {
      const key = JSON.stringify([ref.instanceId, ref.windowId]);
      if (seen.has(key)) continue;
      const entry = byInstance.get(ref.instanceId);
      const window = entry?.allWindows.find((candidate) => candidate.id === ref.windowId);
      if (!entry || !window) continue;
      seen.add(key);
      resolved.push({ key, entry, window });
      countByInstance.set(entry.instanceId, (countByInstance.get(entry.instanceId) ?? 0) + 1);
    }

    if (resolved.length > 0) {
      return {
        visible: [],
        pinned: resolved.map(({ key, entry, window }) => ({
          key,
          instanceId: entry.instanceId,
          driver: entry.driver,
          displayName: entry.displayName,
          window,
          showWindowLabel: (countByInstance.get(entry.instanceId) ?? 0) > 1,
        })),
        all: ordered,
        overflowCount: 0,
        overflowTone: null,
        otherTightTone: null,
      };
    }
  }

  if (input.mode === "active") {
    const active = ordered.find((entry) => entry.isActive);
    let otherTightTone: HeaderUsageTone = null;
    for (const entry of ordered) {
      if (!entry.isActive) otherTightTone = worseTone(otherTightTone, entry.worstTone);
    }
    return {
      visible: active ? [active] : [],
      pinned: [],
      all: ordered,
      overflowCount: 0,
      overflowTone: null,
      otherTightTone,
    };
  }

  const filtered =
    input.mode === "alerts" ? ordered.filter((entry) => entry.worstTone !== null) : ordered;
  const visible = filtered.slice(0, maxVisible);
  const hidden = filtered.slice(maxVisible);
  let overflowTone: HeaderUsageTone = null;
  for (const entry of hidden) {
    overflowTone = worseTone(overflowTone, entry.worstTone);
  }

  return {
    visible,
    pinned: [],
    all: ordered,
    overflowCount: hidden.length,
    overflowTone,
    otherTightTone: null,
  };
}
