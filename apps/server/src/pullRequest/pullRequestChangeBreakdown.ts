import type { PullRequestChangeBreakdown } from "@diffy/contracts/pullRequest";
import { summarizeChangedFiles } from "@diffy/shared/changedFileKind";
import type { ProviderFileStats } from "@diffy/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
