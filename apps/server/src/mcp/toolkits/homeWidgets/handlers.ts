import type { HomeWidgetError } from "@aide/contracts/homeWidget";
import { OrchestratorMcpFailure } from "@aide/contracts/orchestratorMcp";
import * as Effect from "effect/Effect";
import * as HomeWidgets from "../../../homeWidgets.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { HomeWidgetToolkit } from "./tools.ts";

const PLACEMENT =
  "Saved. On their phone, the user long-presses the Home Screen, adds the aide widget, and picks this one by title. It updates when the aide app syncs.";

const toFailure = (error: HomeWidgetError) =>
  new OrchestratorMcpFailure({ code: "invalid_request", message: error.message });

const linkedCallers = { refused: "change this environment's Home Screen widgets" } as const;

export const layer = McpToolAccess.toLayer(HomeWidgetToolkit, {
  aide_widget_set: McpToolAccess.writes(
    ({ id, title, elements }) =>
      Effect.gen(function* () {
        const scope = yield* McpInvocationContext.McpInvocationContext;
        const widgets = yield* HomeWidgets.HomeWidgetService;
        const widget = yield* widgets
          .set({ id, content: { title, elements }, threadId: scope.thread?.threadId })
          .pipe(Effect.mapError(toFailure));
        return { widget, placement: PLACEMENT };
      }),
    { linkedCallers },
  ),
  aide_widget_list: McpToolAccess.reads(() =>
    HomeWidgets.HomeWidgetService.pipe(
      Effect.flatMap((widgets) => widgets.list()),
      Effect.mapError(toFailure),
    ),
  ),
  aide_widget_delete: McpToolAccess.writes(
    ({ id }) =>
      HomeWidgets.HomeWidgetService.pipe(
        Effect.flatMap((widgets) => widgets.delete(id)),
        Effect.mapError(toFailure),
      ),
    { linkedCallers },
  ),
});
