// oxlint-disable-next-line effecttsgo/node-builtin-import -- Unbundled Node loads the extension as text in dev and tests.
import * as NodeFS from "node:fs";
import {
  AIDE_CODE_BROWSER_TOOL_INSTRUCTIONS,
  AIDE_CODE_ORCHESTRATION_INSTRUCTIONS,
  aideCodeOrchestrationSections,
} from "@aide/provider-core/server/orchestrationInstructions";
import { PULL_REQUEST_LINKING_INSTRUCTIONS } from "@aide/provider-core/server/runtimeInstructions";
import { SKILL_TRAILING_PUNCTUATION } from "@aide/shared/composerInlineTokens";
import { SCRIPT_PUNCTUATION } from "@aide/shared/markdownLinks";

export const PI_AIDE_MCP_EXTENSION_FILENAME = "pi-aide-mcp-extension.ts";

export const AIDE_MCP_BROWSER_TOOLS_ENV = "AIDE_MCP_BROWSER_TOOLS";

export const AIDE_MCP_URL_ENV = "AIDE_MCP_URL";
export const AIDE_MCP_BEARER_ENV = "AIDE_MCP_BEARER_TOKEN";
export const AIDE_PI_RUNTIME_MODE_ENV = "AIDE_PI_RUNTIME_MODE";
export const AIDE_PI_MCP_EXTENSION_PATH_ENV = "AIDE_PI_MCP_EXTENSION_PATH";
export const PI_AIDE_SERVICE_TIER_COMMAND = "aide-service-tier";
// Tells the extension how much of the next prompt is handed-off history: "<history length> <prompt length>".
export const PI_AIDE_INLINE_CONTEXT_COMMAND = "aide-inline-context";
export const PI_AIDE_PREPARED_COMPACTION_COMMAND = "aide-prepared-compaction";
// Pi reports no compaction settings over RPC, so the extension reports its model's compaction
// point as this status whenever a turn starts or the model changes.
export const PI_AIDE_COMPACTION_POINT_STATUS = "aide-compaction-point";
// Turns that status on; aide sends it before each turn while background compaction is on.
export const PI_AIDE_COMPACTION_POINT_COMMAND = "aide-compaction-point";
// Pi's built-in compaction.reserveTokens.
const PI_DEFAULT_COMPACTION_RESERVE_TOKENS = 16_384;
// Anthropic models with fast mode (the \`speed\` field, no beta header); Pi's catalog lists no tiers for them.
export const PI_ANTHROPIC_FAST_MODE_MODELS = [
  "claude-fable-5-2",
  "claude-mythos-5-2",
  "claude-opus-5-5",
] as const;

// These tools trigger file-change approvals, bypassed by Auto-accept edits.
export const PI_FILE_CHANGE_TOOLS = ["edit", "write"] as const;

// Pi serializes the first 2,000 characters of a tool result. Keep that prefix intact
// and show a bounded continuation only to the summarizer on the copy.
export const AIDE_PI_CACHE_SESSION_ID_ENV = "AIDE_PI_CACHE_SESSION_ID";

/**
 * Loaded into a prompt-suggestion copy of a session: nothing the prediction asks for may run,
 * and requests carry the live session's id, which providers like OpenAI key their cache on.
 */
export const PI_AIDE_SUGGESTION_GUARD_EXTENSION_SOURCE = `\
const LIVE_SESSION_ID = process.env[${JSON.stringify("AIDE_PI_CACHE_SESSION_ID")}];

export default function aideSuggestionGuard(pi) {
  pi.on("tool_call", () => ({
    block: true,
    reason: "Tools are unavailable while predicting the next prompt.",
  }));
  if (!LIVE_SESSION_ID) return;
  const own = (ctx) => ctx.sessionManager.getSessionId();
  pi.on("before_provider_request", (event, ctx) =>
    event.payload?.prompt_cache_key === own(ctx)
      ? { ...event.payload, prompt_cache_key: LIVE_SESSION_ID }
      : undefined,
  );
  pi.on("before_provider_headers", (event, ctx) => {
    for (const [name, value] of Object.entries(event.headers)) {
      if (value === own(ctx)) event.headers[name] = LIVE_SESSION_ID;
    }
  });
}
`;

export const PI_AIDE_COMPACTION_EXTENSION_SOURCE = `\
import * as Pi from "@earendil-works/pi-coding-agent";

function preserveToolOutput(preparation) {
  const withTail = (message) => {
    if (message.role !== "toolResult" || !Array.isArray(message.content) ||
        !message.content.every((part) => part?.type === "text" && typeof part.text === "string")) return [message];
    const output = message.content.map((part) => part.text).join("");
    if (output.length <= 2000 || Pi.serializeConversation?.([message])?.includes(output)) return [message];
    const tail = output.slice(Math.max(2000, output.length - 750)).toWellFormed();
    const text = "[end of preceding tool result]\\n" + tail;
    return [message, { ...message, content: [{ type: "text", text }] }];
  };
  preparation.messagesToSummarize = preparation.messagesToSummarize.flatMap(withTail);
  preparation.turnPrefixMessages = preparation.turnPrefixMessages.flatMap(withTail);
}

export default function aideCompaction(pi: Pi.ExtensionAPI) {
  pi.on("session_before_compact", ({ preparation }) => {
    const { messagesToSummarize, turnPrefixMessages, settings, tokensBefore } = preparation;
    const messages = [...messagesToSummarize, ...turnPrefixMessages];
    // With a large new prompt Pi may only be summarizing a tiny preceding turn.
    // Wait until the cut advances past enough history to leave space for another step.
    const minimum = Math.min(settings?.keepRecentTokens ?? 0, tokensBefore / 10);
    if (Pi.estimateTokens && messages.reduce((sum, message) => sum + Pi.estimateTokens(message), 0) < minimum) {
      return { cancel: true };
    }
    preserveToolOutput(preparation);
  });
}
`;

export const piMcpConfig = {
  URL_ENV: AIDE_MCP_URL_ENV,
  TOKEN_ENV: AIDE_MCP_BEARER_ENV,
  RUNTIME_MODE_ENV: AIDE_PI_RUNTIME_MODE_ENV,
  EXTENSION_PATH_ENV: AIDE_PI_MCP_EXTENSION_PATH_ENV,
  BROWSER_TOOLS_ENV: AIDE_MCP_BROWSER_TOOLS_ENV,
  BROWSER_INSTRUCTIONS: AIDE_CODE_BROWSER_TOOL_INSTRUCTIONS.trim(),
  ORCHESTRATION_INSTRUCTIONS: AIDE_CODE_ORCHESTRATION_INSTRUCTIONS.trim(),
  DELEGATE_ONLY_INSTRUCTIONS: aideCodeOrchestrationSections(false).join("\n\n"),
  PULL_REQUEST_LINKING_INSTRUCTIONS,
  SERVICE_TIER_COMMAND: PI_AIDE_SERVICE_TIER_COMMAND,
  INLINE_CONTEXT_COMMAND: PI_AIDE_INLINE_CONTEXT_COMMAND,
  PREPARED_COMPACTION_COMMAND: PI_AIDE_PREPARED_COMPACTION_COMMAND,
  COMPACTION_POINT_STATUS: PI_AIDE_COMPACTION_POINT_STATUS,
  COMPACTION_POINT_COMMAND: PI_AIDE_COMPACTION_POINT_COMMAND,
  DEFAULT_COMPACTION_RESERVE_TOKENS: PI_DEFAULT_COMPACTION_RESERVE_TOKENS,
  ANTHROPIC_FAST_MODE_MODELS: PI_ANTHROPIC_FAST_MODE_MODELS,
  SKILL_MENTION_PATTERN: String.raw`(?<=(?:^|\s|${SCRIPT_PUNCTUATION.source})[*~]*)\p{Sc}((?:(?!${SCRIPT_PUNCTUATION.source})\S)+)`,
  SKILL_TRAILING_PUNCTUATION: [...SKILL_TRAILING_PUNCTUATION],
  FILE_CHANGE_TOOLS: PI_FILE_CHANGE_TOOLS,
};

declare const __AIDE_PI_MCP_EXTENSION__: string;

const extension =
  typeof __AIDE_PI_MCP_EXTENSION__ === "string"
    ? __AIDE_PI_MCP_EXTENSION__
    : NodeFS.readFileSync(new URL("./mcpExtension.ts", import.meta.url), "utf8");

// Pi loads this file from its cache and resolves its own dependencies.
export const PI_AIDE_MCP_EXTENSION_SOURCE = extension.replace(
  'import { piMcpConfig } from "./mcpExtensionSource.ts";',
  () => `const piMcpConfig = ${JSON.stringify(piMcpConfig)};`,
);
