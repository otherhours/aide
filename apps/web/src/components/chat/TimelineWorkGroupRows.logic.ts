import { toServerClock } from "@diffy/client-runtime/clock";
import type { EnvironmentId } from "@diffy/contracts/baseSchemas";
import { formatWholeSecondsDuration } from "@diffy/shared/orchestrationTimingCopy";
import type { M } from "gt-react";

export function formatWorkingTimerNow(
  startIso: string,
  environmentId: EnvironmentId,
  m: M,
): string {
  const startedAtMs = Date.parse(startIso);
  return formatWholeSecondsDuration(toServerClock(environmentId, Date.now()) - startedAtMs, m);
}
