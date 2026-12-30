import { resolveFilesystemReadAccess } from "@aide/client-runtime/state/filesystem";
import { isScratchProject } from "@aide/client-runtime/state/projects";
import type { EnvironmentProject } from "@aide/client-runtime/state/shell";
import type { ProjectReadFileResult } from "@aide/contracts/project";
import { DEFAULT_SERVER_SETTINGS } from "@aide/contracts/settings";
import { AIDE_PROJECT_FILE_NAME } from "@aide/contracts/aideProjectFile";
import { resolveNewThreadEnvMode, resolveProjectSettings } from "@aide/shared/projectSettings";
import { parseAideProjectFile } from "@aide/shared/aideProjectFile";

import { useMessages } from "gt-react-native";

import { useEnvironmentServerConfig } from "../../state/entities";
import { useEnvironmentConnection } from "../../state/presentation";
import { useProjectHasThreads } from "../../state/project-has-threads";
import { projectEnvironment } from "../../state/projects";
import { useEnvironmentQuery } from "../../state/query";
import { environmentSession } from "../../state/session";

/**
 * A project's new-task defaults: server settings merged with its aide.json. The
 * new-task flow and the home pending-drafts list both read the default
 * workspace mode here, so a draft that never picked one shows what it sends.
 * Every read is a shared per-environment or per-project atom.
 */
export function useNewTaskProjectDefaults(project: EnvironmentProject | null) {
  const m = useMessages();
  const serverConfig = useEnvironmentServerConfig(project?.environmentId ?? null);
  const isScratch =
    project !== null && isScratchProject(project, serverConfig?.scratchWorkspaceRoot);
  const hasWorkspace = project !== null && project.workspaceRoot !== "";
  const fileAccessSession = useEnvironmentQuery(
    hasWorkspace ? environmentSession.sessionStateAtom(project.environmentId) : null,
  );
  const fileEnvironment = useEnvironmentConnection(project?.environmentId ?? null);
  const fileAccess = resolveFilesystemReadAccess(
    {
      isCatalogReady: fileEnvironment.isReady,
      connection: fileEnvironment.connection,
      session: fileAccessSession.data,
      sessionError: fileAccessSession.error,
    },
    m,
  );
  const fileAccessPending = hasWorkspace && fileAccess.isPending;
  const aideProjectFileQuery = useEnvironmentQuery(
    fileAccess.canReadFiles && hasWorkspace
      ? projectEnvironment.readFile({
          environmentId: project.environmentId,
          input: {
            cwd: project.workspaceRoot,
            relativePath: AIDE_PROJECT_FILE_NAME,
            allowMissing: true,
          },
        })
      : null,
  );
  const aideProjectFileData = aideProjectFileQuery.data as ProjectReadFileResult | null;
  const aideProjectFile =
    aideProjectFileData === null || aideProjectFileData.exists === false || aideProjectFileData.truncated
      ? null
      : parseAideProjectFile(aideProjectFileData.contents);
  const projectSettings = resolveProjectSettings(
    serverConfig?.settings ?? DEFAULT_SERVER_SETTINGS,
    project?.id ?? null,
    project,
    aideProjectFile,
  );
  const projectHasThreads = useProjectHasThreads(project);
  const defaultWorkspaceMode = isScratch
    ? "local"
    : resolveNewThreadEnvMode({
        projectSettings,
        workspaceRoot: project?.workspaceRoot ?? null,
        newProjectsRoot: serverConfig?.newProjectsRoot,
        projectHasThreads,
      });
  // While aide.json loads, the environment default is provisional; aide.json may replace it.
  const defaultWorkspaceModeSettled =
    projectSettings.sources.defaultThreadEnvMode !== "environment" ||
    (!aideProjectFileQuery.isPending && !fileAccessPending);
  const retryFailedProjectFile = () => {
    if (aideProjectFileQuery.error !== null && !aideProjectFileQuery.isPending) {
      aideProjectFileQuery.refresh();
    }
  };
  return {
    serverConfig,
    isScratch,
    projectSettings,
    defaultWorkspaceMode,
    defaultWorkspaceModeSettled,
    retryFailedProjectFile,
  };
}
