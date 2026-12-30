import { useAtomValue } from "@effect/atom-react";
import {
  buildHeaderUsageBarSummary,
  togglePinnedUsageBarWindow,
  type HeaderUsageTone,
} from "@aide/client-runtime/header-usage-bars";
import { resolveProvidersForCwd } from "@aide/client-runtime/providerSkills";
import type { EnvironmentId } from "@aide/contracts/baseSchemas";
import type { ProviderInstanceId } from "@aide/contracts/providerInstance";
import type { UsageLimitSourceSnapshots } from "@aide/contracts/providerUsageLimits";
import { Link } from "@tanstack/react-router";
import { useGT } from "gt-react";
import { memo } from "react";

import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import { useNowMinute } from "../../hooks/useNowMinute";
import { cn } from "../../lib/utils";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "../../state/server";
import { providerClients } from "../settings/providerDriverMeta";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { readUsagePagePreferences, saveUsagePagePreferences } from "../usage/usagePagePreferences";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import { ThreadDetailsUsageContent } from "./ThreadDetailsUsage";

function barFillClass(tone: HeaderUsageTone): string {
  if (tone === "error") return "bg-error";
  if (tone === "warning") return "bg-warning";
  return "bg-foreground/60";
}

function percentTextClass(tone: HeaderUsageTone): string {
  if (tone === "error") return "text-error-foreground";
  if (tone === "warning") return "text-warning-foreground";
  return "text-foreground/85";
}

function dotToneClass(tone: HeaderUsageTone): string {
  if (tone === "error") return "bg-error";
  if (tone === "warning") return "bg-warning";
  return "bg-muted-foreground/50";
}

function shortWindowLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower === "5h" || lower === "session") return "5h";
  if (lower === "weekly") return "W";
  return label.slice(0, 1).toUpperCase();
}

function openUsageLimits() {
  saveUsagePagePreferences({ ...readUsagePagePreferences(), metric: "limits" });
}

export interface HeaderUsageBarsProps {
  readonly environmentId: EnvironmentId;
  readonly providerInstanceId: ProviderInstanceId | null;
  readonly model: string | null;
  readonly sources: UsageLimitSourceSnapshots;
  readonly cwd: string | null;
}

export const HeaderUsageBars = memo(function HeaderUsageBars({
  environmentId,
  providerInstanceId,
  model,
  sources,
  cwd,
}: HeaderUsageBarsProps) {
  const gt = useGT();
  const mode = useClientSettings((settings) => settings.usageBarDisplay);
  const style = useClientSettings((settings) => settings.usageBarStyle);
  const pinnedWindows = useClientSettings((settings) => settings.pinnedUsageBarWindows);
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const providers = resolveProvidersForCwd(
    useAtomValue(serverEnvironment.providersValueAtom(environmentId)) ?? EMPTY_SERVER_PROVIDERS,
    cwd,
  );
  const nowMinute = useNowMinute();
  const now = Date.parse(`${nowMinute}:00Z`);

  const summary = buildHeaderUsageBarSummary({
    mode,
    activeProviderInstanceId: providerInstanceId,
    providers,
    now,
    showUsed,
    pinned: pinnedWindows,
  });

  const pinnedIdsByInstance = new Map<ProviderInstanceId, Set<string>>();
  for (const item of pinnedWindows) {
    let set = pinnedIdsByInstance.get(item.instanceId);
    if (!set) {
      set = new Set();
      pinnedIdsByInstance.set(item.instanceId, set);
    }
    set.add(item.windowId);
  }

  if (summary.visible.length === 0 && summary.pinned.length === 0) return null;

  const hasPinned = summary.pinned.length > 0;
  const triggerAriaLabel = gt`Usage limits`;
  const tooltipLines = hasPinned
    ? summary.pinned.map((item) => {
        const name = item.displayName ?? providerClients.get(item.driver)?.label ?? item.driver;
        return `${name} · ${item.window.label}: ${item.window.displayedPercent}%`;
      })
    : summary.visible.map((entry) => {
        const name = entry.displayName ?? providerClients.get(entry.driver)?.label ?? entry.driver;
        const parts = entry.bars.map((bar) => `${bar.label} ${bar.displayedPercent}%`);
        return `${name}: ${parts.join(", ")}`;
      });

  const handleTogglePin = (instanceId: ProviderInstanceId, windowId: string) => {
    void updateClientSettings({
      pinnedUsageBarWindows: [...togglePinnedUsageBarWindow(pinnedWindows, instanceId, windowId)],
    });
  };

  const renderPercentItems = () => {
    if (hasPinned) {
      return summary.pinned.map((item) => {
        const name = item.displayName ?? providerClients.get(item.driver)?.label ?? item.driver;
        return (
          <span key={item.key} className="inline-flex items-center gap-1 text-xs tabular-nums">
            <ProviderInstanceIcon
              driverKind={item.driver}
              displayName={name}
              iconClassName="size-3.5"
            />
            {item.showWindowLabel ? (
              <span className="text-muted-foreground">{shortWindowLabel(item.window.label)}</span>
            ) : null}
            <span className={cn("font-medium", percentTextClass(item.window.tone))}>
              {item.window.displayedPercent}%
            </span>
          </span>
        );
      });
    }

    return summary.visible.map((entry) => {
      const name = entry.displayName ?? providerClients.get(entry.driver)?.label ?? entry.driver;
      const tight = [...entry.bars].sort((a, b) => a.leftPercent - b.leftPercent)[0];
      if (!tight) return null;
      return (
        <span
          key={entry.instanceId}
          className="inline-flex items-center gap-1 text-xs tabular-nums"
        >
          <ProviderInstanceIcon
            driverKind={entry.driver}
            displayName={name}
            iconClassName="size-3.5"
          />
          <span className={cn("font-medium", percentTextClass(tight.tone))}>
            {tight.displayedPercent}%
          </span>
        </span>
      );
    });
  };

  const renderBarItems = () => {
    if (hasPinned) {
      return summary.pinned.map((item) => (
        <span key={item.key} className="flex h-3.5 items-end">
          <span className="flex h-3.5 w-[4px] items-end overflow-hidden rounded-full bg-foreground/15">
            <span
              className={cn("w-full rounded-full", barFillClass(item.window.tone))}
              style={{ height: `${Math.max(12, item.window.displayedPercent)}%` }}
            />
          </span>
        </span>
      ));
    }

    return summary.visible.map((entry) => (
      <span key={entry.instanceId} className="flex h-3.5 items-end gap-0.5">
        {entry.bars.map((bar) => (
          <span
            key={bar.id}
            className="flex h-3.5 w-[3.5px] items-end overflow-hidden rounded-full bg-foreground/15"
          >
            <span
              className={cn("w-full rounded-full", barFillClass(bar.tone))}
              style={{ height: `${Math.max(12, bar.displayedPercent)}%` }}
            />
          </span>
        ))}
      </span>
    ));
  };

  return (
    <span className="flex shrink-0 items-center gap-1">
      <Popover>
        <SharedTooltipTrigger
          render={
            <PopoverTrigger
              render={
                <button
                  type="button"
                  aria-label={triggerAriaLabel}
                  data-header-usage-bars=""
                  className="flex h-7 shrink-0 items-center gap-2 rounded-md px-2 outline-none [-webkit-app-region:no-drag] hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-popup-open:bg-accent"
                />
              }
            />
          }
          label={
            <span className="flex flex-col gap-0.5">
              <span>{showUsed ? gt`Usage limits (used)` : gt`Usage limits (left)`}</span>
              {tooltipLines.map((line) => (
                <span key={line} className="text-muted-foreground tabular-nums">
                  {line}
                </span>
              ))}
            </span>
          }
          side="bottom"
        >
          <span className="flex items-center gap-2" aria-hidden>
            {style === "percent" ? (
              <span className="flex items-center gap-2">{renderPercentItems()}</span>
            ) : (
              <span className="flex items-center gap-1.5">{renderBarItems()}</span>
            )}
            {summary.overflowCount > 0 ? (
              <span className={cn("size-1.5 rounded-full", dotToneClass(summary.overflowTone))} />
            ) : summary.otherTightTone ? (
              <span className={cn("size-1.5 rounded-full", dotToneClass(summary.otherTightTone))} />
            ) : null}
          </span>
        </SharedTooltipTrigger>

        <PopoverPopup align="end" side="bottom" sideOffset={8} width="md" padding="compact">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-2.5">
            <span className="text-xs font-medium text-foreground">{gt`Usage limits`}</span>
            <span className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={
                  style === "percent"
                    ? gt`Switch header to micro-bars`
                    : gt`Switch header to percent`
                }
                onClick={() =>
                  void updateClientSettings({
                    usageBarStyle: style === "percent" ? "bars" : "percent",
                  })
                }
                className="rounded px-1.5 py-0.5 text-2xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {style === "percent" ? gt`Bars` : gt`%`}
              </button>
              <Link
                to="/usage"
                onClick={openUsageLimits}
                className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
              >
                {gt`Open usage`}
              </Link>
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {summary.all.map((entry) => (
              <ThreadDetailsUsageContent
                key={entry.instanceId}
                environmentId={environmentId}
                providerInstanceId={entry.instanceId}
                model={entry.isActive ? model : null}
                sources={sources}
                cwd={cwd}
                defaultExpanded={
                  entry.isActive || entry.worstTone !== null || summary.all.length <= 2
                }
                pinnedWindowIds={pinnedIdsByInstance.get(entry.instanceId)}
                onTogglePin={(windowId) => handleTogglePin(entry.instanceId, windowId)}
              />
            ))}
          </div>
        </PopoverPopup>
      </Popover>
      <span aria-hidden className="mx-0.5 h-3.5 w-px bg-border" />
    </span>
  );
});
