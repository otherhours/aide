import type { PullRequestChangeBreakdown } from "@aide/contracts/pullRequest";
import { summarizeChangedFiles } from "@aide/shared/changedFileKind";
import type { ProviderFileStats } from "@aide/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
