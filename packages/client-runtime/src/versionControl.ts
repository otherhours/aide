import type { EnvironmentId } from "@platy/contracts/baseSchemas";
import type { VcsDiscoveryItem } from "@platy/contracts/sourceControl";

import { type MatrixRow } from "./environmentMatrix.ts";

export interface VersionControlRow extends MatrixRow {
  readonly kind: string;
  /** What each environment reported, for the row's details. */
  readonly items: ReadonlyMap<EnvironmentId, VcsDiscoveryItem>;
}
