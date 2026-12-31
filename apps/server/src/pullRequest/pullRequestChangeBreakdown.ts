import type { PullRequestChangeBreakdown } from "@platy/contracts/pullRequest";
import { summarizeChangedFiles } from "@platy/shared/changedFileKind";
import type { ProviderFileStats } from "@platy/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
