import type { ScopedProjectRef } from "@aide/contracts/environment";
import type { SidebarProjectSortOrder } from "@aide/contracts/settings";

import type { EnvironmentProject } from "./models.ts";

/** The project choices of a mobile thread list's filter: one per project group. */
export type HomeProjectSortOrder = Exclude<SidebarProjectSortOrder, "manual">;

export interface HomeProjectScope {
  readonly key: string;
  readonly title: string;
  readonly representative: EnvironmentProject;
  readonly projects: ReadonlyArray<EnvironmentProject>;
  readonly projectRefs: ReadonlyArray<ScopedProjectRef>;
  readonly pinned: boolean;
  readonly archived: boolean;
}
