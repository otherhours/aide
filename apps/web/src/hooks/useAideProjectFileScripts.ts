import type { EnvironmentId } from "@aide/contracts/baseSchemas";
import {
  AIDE_PROJECT_FILE_NAME,
  type AideProjectFile,
  type AideProjectFileScript,
} from "@aide/contracts/aideProjectFile";
import { parseAideProjectFile } from "@aide/shared/aideProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<AideProjectFileScript> = [];

export interface AideProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: AideProjectFile | null;
  scripts: ReadonlyArray<AideProjectFileScript>;
  refresh: () => void;
}

export function useAideProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): AideProjectFileState {
  const query = useProjectFileQuery(environmentId, cwd ?? "", AIDE_PROJECT_FILE_NAME, cwd !== null);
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
  const file = parseAideProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
