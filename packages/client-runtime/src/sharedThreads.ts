import type { EnvironmentId } from "@diffy/contracts/baseSchemas";
import type { GuestShareListResult } from "@diffy/contracts/guestShare";
import { mSource, msg, type M } from "gt-i18n";

import { toServerClock } from "./clock.ts";
import { formatExpiresInLabel } from "./relativeTime.ts";

type GuestShare = GuestShareListResult["shares"][number];

/** A thread with a guest link that still works. */
export interface SharedThread extends GuestShare {
  readonly key: string;
  readonly environmentId: EnvironmentId;
  readonly environmentLabel: string;
  readonly canStop: boolean;
}

/** A connected environment whose shared threads couldn't be read. */
export interface UnreadSharedThreads {
  readonly environmentId: EnvironmentId;
  readonly label: string;
  readonly error: unknown;
  readonly retrying: boolean;
}

export interface SharedThreads {
  readonly threads: ReadonlyArray<SharedThread>;
  readonly unread: ReadonlyArray<UnreadSharedThreads>;
}

/** Who the link is with. */
export const guestLinkStatus = (guestName: string | null, resolve: M = mSource): string =>
  guestName === null
    ? resolve(msg("Guest link active"))
    : resolve(msg`${{ guestName }} is a guest`);

/** When the link ends, to the minute, or null where the environment doesn't say. */
export function guestLinkEnd(
  environmentId: EnvironmentId,
  expiresAt: string | undefined,
  nowMs: number,
  resolve: M = mSource,
): string | null {
  if (expiresAt === undefined) return null;
  const minute = 60_000;
  const endMs = Date.parse(expiresAt);
  const minutesLeft = Math.ceil((endMs - toServerClock(environmentId, nowMs)) / minute);
  return formatExpiresInLabel(expiresAt, endMs - minutesLeft * minute, resolve);
}
