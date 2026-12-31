import type { EnvironmentId } from "@platy/contracts/baseSchemas";
import {
  PLATY_PROJECT_FILE_NAME,
  type PlatyProjectFile,
  type PlatyProjectFileScript,
} from "@platy/contracts/platyProjectFile";
import { parsePlatyProjectFile } from "@platy/shared/platyProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<PlatyProjectFileScript> = [];

export interface PlatyProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: PlatyProjectFile | null;
  scripts: ReadonlyArray<PlatyProjectFileScript>;
  refresh: () => void;
}

export function usePlatyProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): PlatyProjectFileState {
  const query = useProjectFileQuery(environmentId, cwd ?? "", PLATY_PROJECT_FILE_NAME, cwd !== null);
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
  const file = parsePlatyProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
