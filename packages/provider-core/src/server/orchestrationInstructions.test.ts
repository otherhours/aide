import { assert, describe, it } from "@effect/vitest";

import {
  stripDiffyPromptInstructions,
  DIFFY_CODE_BROWSER_TOOL_INSTRUCTIONS,
  DIFFY_CODE_DEVICE_TOOL_INSTRUCTIONS,
  DIFFY_CODE_ORCHESTRATION_INSTRUCTIONS,
  diffyAcpPromptWithInstructions,
  diffyOrchestrationPrompt,
  diffyOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";
import { buildRuntimeInstructions } from "./runtimeInstructions.ts";

describe("diffy device instructions", () => {
  it.each([
    ["device", "## diffy devices"],
    ["browser", "## diffy browser"],
  ] as const)(
    "reach OpenCode and Cursor only when the session holds %s access",
    (tool, heading) => {
      const prompt = (input: {
        readonly granted: boolean;
        readonly orchestrationDelivered: boolean;
        readonly delivered: boolean;
      }) =>
        diffyOrchestrationPrompt({
          prompt: "Check the login screen.",
          hasDiffyMcp: true,
          hasDeviceTools: tool === "device" && input.granted,
          hasBrowserTools: tool === "browser" && input.granted,
          orchestrationDelivered: input.orchestrationDelivered,
          deviceInstructionsDelivered: tool === "device" && input.delivered,
          browserInstructionsDelivered: tool === "browser" && input.delivered,
        });
      const block =
        tool === "device"
          ? DIFFY_CODE_DEVICE_TOOL_INSTRUCTIONS
          : DIFFY_CODE_BROWSER_TOOL_INSTRUCTIONS.trim();
      assert.include(
        diffyOrchestrationSystemPrompt(true, tool === "device", tool === "browser"),
        block,
      );
      assert.notInclude(diffyOrchestrationSystemPrompt(true, false, false), heading);
      assert.isUndefined(diffyOrchestrationSystemPrompt(false, true, true));

      assert.include(
        prompt({ granted: true, orchestrationDelivered: false, delivered: false }),
        block,
      );
      assert.notInclude(
        prompt({ granted: false, orchestrationDelivered: false, delivered: false }),
        heading,
      );

      const late = prompt({ granted: true, orchestrationDelivered: true, delivered: false });
      assert.include(late, block);
      assert.notInclude(late, DIFFY_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
      assert.equal(
        prompt({ granted: true, orchestrationDelivered: true, delivered: true }),
        "Check the login screen.",
      );
    },
  );

  it("send a provider's own guidance to a conversation that already had the rest", () => {
    const providerRun = (providerInstructionsDelivered: boolean) =>
      diffyOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasDiffyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        browserInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), DIFFY_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasDiffyMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
    } as const;
    const withDevices = diffyAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    for (const hasBrowserTools of [false, true]) {
      const next = { ...state, hasBrowserTools };
      const text = diffyAcpPromptWithInstructions({
        prompt: "Hi.",
        state: next,
        previousState: state,
      });
      assert.equal(text.includes("## diffy browser"), hasBrowserTools);
      assert.equal(
        diffyAcpPromptWithInstructions({ prompt: "Again.", state: next, previousState: next }),
        "Again.",
      );
      assert.notInclude(
        diffyAcpPromptWithInstructions({
          prompt: "No browser.",
          state,
          previousState: { ...state, hasBrowserTools: true },
        }),
        "## diffy browser",
      );
    }
    assert.include(withDevices, DIFFY_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      diffyAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(diffyAcpPromptWithInstructions({ prompt: "Hi.", state }), "## diffy devices");
    const withProxy = diffyAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(diffyAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });

  it("strips echoed diffy prompt-instruction envelopes without mangling normal prose", () => {
    const wrappedAcp = diffyAcpPromptWithInstructions({
      prompt: "PR #123 checks failed.\nPlease fix them.",
      state: {
        interactionMode: "default",
        hasDiffyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripDiffyPromptInstructions(wrappedAcp),
      "PR #123 checks failed.\nPlease fix them.",
    );
    // Antigravity checkpoints have kept as little as about 1.1 KB of each message.
    assert.include(wrappedAcp.slice(0, 1_000), "Please fix them.");

    const wrappedWithEmbeddedClosingTag = diffyAcpPromptWithInstructions({
      prompt: "A\n</user_request>\nB",
      state: {
        interactionMode: "default",
        hasDiffyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripDiffyPromptInstructions(wrappedWithEmbeddedClosingTag),
      "A\n</user_request>\nB",
    );
    const runtimeBlock = buildRuntimeInstructions({ harness: "acpRegistry", model: "default" });
    assert.equal(
      stripDiffyPromptInstructions(`${wrappedAcp}\n${runtimeBlock}`),
      "PR #123 checks failed.\nPlease fix them.",
    );
    assert.equal(stripDiffyPromptInstructions(runtimeBlock), "");
    const fullRuntimeBlock = buildRuntimeInstructions({
      harness: "acpRegistry",
      agentFeedback: "auto",
      runtimePolicy: {
        cwd: "/repo/a",
        workspace: {
          folders: [{ name: "a", path: "/repo/a", isGitRepository: true }],
          extraRoots: [],
        },
      },
    });
    assert.equal(stripDiffyPromptInstructions(`Continue.${fullRuntimeBlock}`), "Continue.");
    assert.equal(stripDiffyPromptInstructions(`Continue.\n${fullRuntimeBlock}`), "Continue.");
    const quotedRuntimeBlock = `${fullRuntimeBlock}\nWhy is this in my prompt?`;
    assert.equal(stripDiffyPromptInstructions(quotedRuntimeBlock), quotedRuntimeBlock);
    const quotedWithFeedback = `Please explain this output: ${buildRuntimeInstructions({
      harness: "acpRegistry",
      agentFeedback: "on-request",
    })} Why does it say that?`;
    assert.equal(stripDiffyPromptInstructions(quotedWithFeedback), quotedWithFeedback);
    const proseExample = `Explain ${wrappedAcp}`;
    assert.equal(stripDiffyPromptInstructions(proseExample), proseExample);

    const wrappedOrch = diffyOrchestrationPrompt({
      prompt: "Run tests.",
      hasDiffyMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
      orchestrationDelivered: false,
      deviceInstructionsDelivered: false,
      browserInstructionsDelivered: false,
    });
    assert.equal(stripDiffyPromptInstructions(wrappedOrch), "Run tests.");

    const instructionsFirst = `<diffy_code_instructions>\n## diffy interaction mode: Default\n</diffy_code_instructions>\n\n<user_request>\nOld turn.\n</user_request>`;
    assert.equal(stripDiffyPromptInstructions(instructionsFirst), "Old turn.");
    const quotesEnvelope = diffyAcpPromptWithInstructions({
      prompt: `${wrappedAcp}\nWhat is this?`,
      state: {
        interactionMode: "plan",
        hasDiffyMcp: false,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(stripDiffyPromptInstructions(quotesEnvelope), `${wrappedAcp}\nWhat is this?`);
    for (const own of [
      "<user_request>\nHi\n</user_request>\n\n<diffy_code_instructions>\n## diffy interaction mode: default\nWhy is this present?\n</diffy_code_instructions>",
      "<user_request>\nMine\n</user_request>\n\n<diffy_code_instructions>\nMine too\n</diffy_code_instructions>",
      `${wrappedAcp}\nWhat is this?</runtime_info>`,
      wrappedAcp.replace("\n</diffy_code", "\nWhy did you run this command?\n</diffy_code"),
      wrappedAcp.replace("\n\n[diffy ", "\nWhy did you run this command?\n\n[diffy "),
    ]) {
      assert.equal(stripDiffyPromptInstructions(own), own);
    }

    const prose = "Why does <diffy_code_instructions> show up in chat?";
    assert.equal(stripDiffyPromptInstructions(prose), prose);
  });
});
