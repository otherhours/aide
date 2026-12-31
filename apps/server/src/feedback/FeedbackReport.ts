import { AgentFeedbackKind, AgentFeedbackTrace } from "@diffy/contracts/agentFeedback";
import { resolveDiffyMcpToolId } from "@diffy/shared/diffyMcpToolPresentation";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

// Code points, as the scrubber caps them, so a valid input stays a valid report after redaction.
const FeedbackText = Schema.String.check(Schema.isMaxCodePoints(300));

/** Turns the outline of a requested report covers at least. */
export const FEEDBACK_TRACE_TURNS = 5;

const reportFields = {
  kind: AgentFeedbackKind,
  subject: Schema.String.annotate({ description: "diffy tool name, `diffy` command, or `general`." }),
  expected: FeedbackText,
  actual: FeedbackText,
  workaround: FeedbackText.annotate({ description: "What you did instead, or empty." }),
  // Annotate before the default: an annotation after it never reaches the JSON schema.
  userRequested: Schema.Boolean.annotate({ description: "The user asked for this report." }).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(false)),
  ),
};

export const FeedbackInput = Schema.Struct({
  ...reportFields,
  turns: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))
    .annotate({
      description: "How many recent turns, counting this one, the problem spans.",
    })
    .pipe(Schema.withDecodingDefaultKey(Effect.succeed(1))),
});

export const FeedbackTrace = AgentFeedbackTrace;
export type FeedbackTrace = AgentFeedbackTrace;

const storedFields = {
  id: Schema.String,
  threadId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  source: Schema.Literals(["mcp", "cli"]),
  sent: Schema.Boolean,
};

export const FeedbackReport = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace),
});

export const automaticFeedbackNote = (sent: boolean) =>
  sent
    ? "Queued metadata for delivery, including kind and subject. The report text (expected, actual, workaround), threadId, id and createdAt stayed local. No conversation was sent."
    : "Saved locally. Nothing was sent.";

/** The local report and delivery status for automatic feedback. */
export const FeedbackSubmitResult = Schema.Struct({
  ...reportFields,
  ...storedFields,
  note: Schema.optionalKey(Schema.String),
  trace: Schema.NullOr(FeedbackTrace.mapFields(Struct.omit(["entries"]))),
});

export const FEEDBACK_AWAITING_APPROVAL_NOTE =
  "The user sees this report in a card and chooses there whether to send it and whether to include the conversation. Nothing is sent until they do, and you will not learn their choice. Do not wait for it or send it another way. Call again only if the user asks to change it; that shows a new card.";

/** What `diffy_feedback` answers for a requested report: shown to the user, not yet sent. */
export const FeedbackAwaitingApproval = Schema.Struct({
  status: Schema.Literal("awaiting_approval"),
  note: Schema.String,
});
export type FeedbackAwaitingApproval = typeof FeedbackAwaitingApproval.Type;

export const FEEDBACK_OFF_MESSAGE =
  "Agent feedback is off. Turn it on in diffy under Settings > Maintenance, then try again.";

export class FeedbackOffError extends Schema.TaggedError<FeedbackOffError>()(
  "FeedbackOffError",
  {},
) {
  override get message() {
    return FEEDBACK_OFF_MESSAGE;
  }
}

export type FeedbackSource = "mcp" | "cli";

// Requested reports count when their card is shown, unprompted ones when stored.
export const MAX_REPORTS_PER_TURN = 3;
// Reports from no turn, such as `diffy feedback`, have no turn to count in.
export const MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR = 10;

// One machine sends a problem (a subject and the failed call it follows) once in this long, so a
// day's reports of a problem count machines. Repeats are kept here and not sent.
export const REPEAT_REPORT_WINDOW_HOURS = 24;

export class FeedbackLimitError extends Schema.TaggedError<FeedbackLimitError>()(
  "FeedbackLimitError",
  { scope: Schema.Literals(["turn", "hour", "cards"]) },
) {
  override get message() {
    switch (this.scope) {
      case "turn":
        return `This turn already sent ${MAX_REPORTS_PER_TURN} agent feedback reports; nothing was sent.`;
      case "cards":
        return `This turn already showed the user ${MAX_REPORTS_PER_TURN} agent feedback reports to approve; nothing was shown.`;
      case "hour":
        return `This machine already sent ${MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR} agent feedback reports outside a turn in the last hour; nothing was sent.`;
    }
  }
}

export class FeedbackNotRequestedError extends Schema.TaggedError<FeedbackNotRequestedError>()(
  "FeedbackNotRequestedError",
  { source: Schema.Literals(["mcp", "cli"]) },
) {
  override get message() {
    return this.source === "cli"
      ? "Agent feedback is set to When I ask: ask your agent in a thread to send it, so you can approve what is sent."
      : "Agent feedback is set to When I ask: send a report only when the user asks for one.";
  }
}

export class FeedbackStorageError extends Schema.TaggedError<FeedbackStorageError>()(
  "FeedbackStorageError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return "Could not save agent feedback.";
  }
}

/** The MCP client label `diffy feedback` signs in with, so its reports count as `cli`. */
export const FEEDBACK_CLI_CLIENT_LABEL = "diffy feedback cli";

/** Listed `diffy` command paths a report may name. */
const DIFFY_CLI_COMMANDS: ReadonlyArray<string> = [
  "diffy",
  "diffy help",
  "diffy serve",
  "diffy app",
  "diffy pair",
  "diffy auth",
  "diffy auth connect-device",
  "diffy auth connect-device approve",
  "diffy auth connect-device list",
  "diffy auth connect-device revoke",
  "diffy auth pairing",
  "diffy auth pairing create",
  "diffy auth pairing list",
  "diffy auth pairing revoke",
  "diffy auth session",
  "diffy auth session issue",
  "diffy auth session list",
  "diffy auth session revoke",
  "diffy environment",
  "diffy environment name",
  "diffy environment link",
  "diffy environment list",
  "diffy environment unlink",
  "diffy mcp",
  "diffy mcp url",
  "diffy browser",
  "diffy browser open",
  "diffy browser setup",
  "diffy project",
  "diffy project add",
  "diffy project remove",
  "diffy project rename",
  "diffy thread",
  "diffy thread list",
  "diffy thread start",
  "diffy thread send",
  "diffy thread show",
  "diffy thread configure",
  "diffy thread settle",
  "diffy thread unsettle",
  "diffy usage",
  "diffy usage limits",
  "diffy usage tokens",
  "diffy usage cost",
  "diffy feedback",
  "diffy feedback list",
  "diffy workflow",
  "diffy workflow start",
  "diffy workflow list",
  "diffy workflow show",
  "diffy workflow resume",
  "diffy workflow cancel",
  "diffy workflow signal",
  "diffy workflow withdraw",
  "diffy workflow questions",
  "diffy workflow hooks",
  "diffy workflow store",
  "diffy workflow store list",
  "diffy workflow store set",
  "diffy workflow store delete",
  "diffy up",
  "diffy status",
  "diffy service",
  "diffy service install",
  "diffy service restart",
  "diffy service uninstall",
  "diffy service status",
  "diffy service protect",
  "diffy update",
  "diffy install",
  "diffy uninstall",
  "diffy theme",
  "diffy theme set",
  "diffy theme clear",
  "diffy theme show",
  "diffy trace",
  "diffy trace summary",
  "diffy doctor",
  "diffy policy",
  "diffy policy show",
  "diffy policy check",
  "diffy policy templates",
  "diffy policy settings",
  "diffy policy sign",
  "diffy triage",
  "diffy connect",
  "diffy connect link",
  "diffy connect login",
  "diffy connect logout",
  "diffy connect publish",
  "diffy connect request",
  "diffy connect request status",
  "diffy connect request cancel",
  "diffy connect status",
  "diffy connect unlink",
];

export type FeedbackInput = typeof FeedbackInput.Type;
export type FeedbackReport = typeof FeedbackReport.Type;

// The shared resolver knows the presented tools; the prefix covers the rest, such as these.
// Codex also registers `diffy-code-direct` for diffy tools it keeps out of Code Mode.
const DIFFY_PREFIX = /^(?:mcp[-_]{1,2})?diffy[-_]?code(?:[-_]direct)?(?:_{1,2}|[.:/])/iu;

/** The bare name of a registered diffy tool however a provider prefixed it, else undefined. */
export const resolveDiffyToolName = (name: string, toolNames: ReadonlyArray<string>) => {
  const tool = resolveDiffyMcpToolId(name) ?? name.replace(DIFFY_PREFIX, "");
  if (toolNames.includes(tool)) return tool;
  // OpenCode 2 prefixes tools with `diffy-code-<thread>_`, underscores and all: the longest name wins.
  if (!/^diffy-code-/iu.test(name)) return undefined;
  return toolNames
    .filter((candidate) => name.endsWith(`_${candidate}`))
    .toSorted((a, b) => b.length - a.length)[0];
};

/**
 * The stored subject: a diffy tool, a `diffy` command, or `general` for anything else. An agent names
 * what it had trouble with, such as a bundled CLI; refusing that loses the report, and storing it
 * would send its free text.
 */
export const resolveFeedbackSubject = (value: string, toolNames: ReadonlyArray<string>) => {
  const subject = value.trim();
  if (DIFFY_CLI_COMMANDS.includes(subject)) return subject;
  return resolveDiffyToolName(subject, toolNames) ?? "general";
};
