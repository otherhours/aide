import type { EnvironmentId } from "@diffy/contracts/baseSchemas";
import {
  DIFFY_PROJECT_FILE_NAME,
  type DiffyProjectFile,
  type DiffyProjectFileScript,
} from "@diffy/contracts/diffyProjectFile";
import { parseDiffyProjectFile } from "@diffy/shared/diffyProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<DiffyProjectFileScript> = [];

export interface DiffyProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: DiffyProjectFile | null;
  scripts: ReadonlyArray<DiffyProjectFileScript>;
  refresh: () => void;
}

export function useDiffyProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): DiffyProjectFileState {
  const query = useProjectFileQuery(environmentId, cwd ?? "", DIFFY_PROJECT_FILE_NAME, cwd !== null);
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  const refresh = query.refresh;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
      refresh,
    } as const;
  }
  const file = parseDiffyProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
