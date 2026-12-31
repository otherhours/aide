import { assert, describe, it } from "@effect/vitest";

import {
  stripAidePromptInstructions,
  AIDE_CODE_BROWSER_TOOL_INSTRUCTIONS,
  AIDE_CODE_DEVICE_TOOL_INSTRUCTIONS,
  AIDE_CODE_ORCHESTRATION_INSTRUCTIONS,
  aideAcpPromptWithInstructions,
  aideOrchestrationPrompt,
  aideOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";
import { buildRuntimeInstructions } from "./runtimeInstructions.ts";

describe("aide device instructions", () => {
  it.each([
    ["device", "## aide devices"],
    ["browser", "## aide browser"],
  ] as const)(
    "reach OpenCode and Cursor only when the session holds %s access",
    (tool, heading) => {
      const prompt = (input: {
        readonly granted: boolean;
        readonly orchestrationDelivered: boolean;
        readonly delivered: boolean;
      }) =>
        aideOrchestrationPrompt({
          prompt: "Check the login screen.",
          hasAideMcp: true,
          hasDeviceTools: tool === "device" && input.granted,
          hasBrowserTools: tool === "browser" && input.granted,
          orchestrationDelivered: input.orchestrationDelivered,
          deviceInstructionsDelivered: tool === "device" && input.delivered,
          browserInstructionsDelivered: tool === "browser" && input.delivered,
        });
      const block =
        tool === "device"
          ? AIDE_CODE_DEVICE_TOOL_INSTRUCTIONS
          : AIDE_CODE_BROWSER_TOOL_INSTRUCTIONS.trim();
      assert.include(
        aideOrchestrationSystemPrompt(true, tool === "device", tool === "browser"),
        block,
      );
      assert.notInclude(aideOrchestrationSystemPrompt(true, false, false), heading);
      assert.isUndefined(aideOrchestrationSystemPrompt(false, true, true));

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
      assert.notInclude(late, AIDE_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
      assert.equal(
        prompt({ granted: true, orchestrationDelivered: true, delivered: true }),
        "Check the login screen.",
      );
    },
  );

  it("send a provider's own guidance to a conversation that already had the rest", () => {
    const providerRun = (providerInstructionsDelivered: boolean) =>
      aideOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasAideMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        browserInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), AIDE_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasAideMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
    } as const;
    const withDevices = aideAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    for (const hasBrowserTools of [false, true]) {
      const next = { ...state, hasBrowserTools };
      const text = aideAcpPromptWithInstructions({
        prompt: "Hi.",
        state: next,
        previousState: state,
      });
      assert.equal(text.includes("## aide browser"), hasBrowserTools);
      assert.equal(
        aideAcpPromptWithInstructions({ prompt: "Again.", state: next, previousState: next }),
        "Again.",
      );
      assert.notInclude(
        aideAcpPromptWithInstructions({
          prompt: "No browser.",
          state,
          previousState: { ...state, hasBrowserTools: true },
        }),
        "## aide browser",
      );
    }
    assert.include(withDevices, AIDE_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      aideAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(aideAcpPromptWithInstructions({ prompt: "Hi.", state }), "## aide devices");
    const withProxy = aideAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(aideAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });

  it("strips echoed aide prompt-instruction envelopes without mangling normal prose", () => {
    const wrappedAcp = aideAcpPromptWithInstructions({
      prompt: "PR #123 checks failed.\nPlease fix them.",
      state: {
        interactionMode: "default",
        hasAideMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripAidePromptInstructions(wrappedAcp),
      "PR #123 checks failed.\nPlease fix them.",
    );
    // Antigravity checkpoints have kept as little as about 1.1 KB of each message.
    assert.include(wrappedAcp.slice(0, 1_000), "Please fix them.");

    const wrappedWithEmbeddedClosingTag = aideAcpPromptWithInstructions({
      prompt: "A\n</user_request>\nB",
      state: {
        interactionMode: "default",
        hasAideMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripAidePromptInstructions(wrappedWithEmbeddedClosingTag),
      "A\n</user_request>\nB",
    );
    const runtimeBlock = buildRuntimeInstructions({ harness: "acpRegistry", model: "default" });
    assert.equal(
      stripAidePromptInstructions(`${wrappedAcp}\n${runtimeBlock}`),
      "PR #123 checks failed.\nPlease fix them.",
    );
    assert.equal(stripAidePromptInstructions(runtimeBlock), "");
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
    assert.equal(stripAidePromptInstructions(`Continue.${fullRuntimeBlock}`), "Continue.");
    assert.equal(stripAidePromptInstructions(`Continue.\n${fullRuntimeBlock}`), "Continue.");
    const quotedRuntimeBlock = `${fullRuntimeBlock}\nWhy is this in my prompt?`;
    assert.equal(stripAidePromptInstructions(quotedRuntimeBlock), quotedRuntimeBlock);
    const quotedWithFeedback = `Please explain this output: ${buildRuntimeInstructions({
      harness: "acpRegistry",
      agentFeedback: "on-request",
    })} Why does it say that?`;
    assert.equal(stripAidePromptInstructions(quotedWithFeedback), quotedWithFeedback);
    const proseExample = `Explain ${wrappedAcp}`;
    assert.equal(stripAidePromptInstructions(proseExample), proseExample);

    const wrappedOrch = aideOrchestrationPrompt({
      prompt: "Run tests.",
      hasAideMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
      orchestrationDelivered: false,
      deviceInstructionsDelivered: false,
      browserInstructionsDelivered: false,
    });
    assert.equal(stripAidePromptInstructions(wrappedOrch), "Run tests.");

    const instructionsFirst = `<aide_code_instructions>\n## aide interaction mode: Default\n</aide_code_instructions>\n\n<user_request>\nOld turn.\n</user_request>`;
    assert.equal(stripAidePromptInstructions(instructionsFirst), "Old turn.");
    const quotesEnvelope = aideAcpPromptWithInstructions({
      prompt: `${wrappedAcp}\nWhat is this?`,
      state: {
        interactionMode: "plan",
        hasAideMcp: false,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(stripAidePromptInstructions(quotesEnvelope), `${wrappedAcp}\nWhat is this?`);
    for (const own of [
      "<user_request>\nHi\n</user_request>\n\n<aide_code_instructions>\n## aide interaction mode: default\nWhy is this present?\n</aide_code_instructions>",
      "<user_request>\nMine\n</user_request>\n\n<aide_code_instructions>\nMine too\n</aide_code_instructions>",
      `${wrappedAcp}\nWhat is this?</runtime_info>`,
      wrappedAcp.replace("\n</aide_code", "\nWhy did you run this command?\n</aide_code"),
      wrappedAcp.replace("\n\n[aide ", "\nWhy did you run this command?\n\n[aide "),
    ]) {
      assert.equal(stripAidePromptInstructions(own), own);
    }

    const prose = "Why does <aide_code_instructions> show up in chat?";
    assert.equal(stripAidePromptInstructions(prose), prose);
  });
});
