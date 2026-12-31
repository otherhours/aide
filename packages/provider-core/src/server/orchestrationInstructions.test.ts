import { assert, describe, it } from "@effect/vitest";

import {
  stripPlatyPromptInstructions,
  PLATY_CODE_BROWSER_TOOL_INSTRUCTIONS,
  PLATY_CODE_DEVICE_TOOL_INSTRUCTIONS,
  PLATY_CODE_ORCHESTRATION_INSTRUCTIONS,
  platyAcpPromptWithInstructions,
  platyOrchestrationPrompt,
  platyOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";
import { buildRuntimeInstructions } from "./runtimeInstructions.ts";

describe("platy device instructions", () => {
  it.each([
    ["device", "## platy devices"],
    ["browser", "## platy browser"],
  ] as const)(
    "reach OpenCode and Cursor only when the session holds %s access",
    (tool, heading) => {
      const prompt = (input: {
        readonly granted: boolean;
        readonly orchestrationDelivered: boolean;
        readonly delivered: boolean;
      }) =>
        platyOrchestrationPrompt({
          prompt: "Check the login screen.",
          hasPlatyMcp: true,
          hasDeviceTools: tool === "device" && input.granted,
          hasBrowserTools: tool === "browser" && input.granted,
          orchestrationDelivered: input.orchestrationDelivered,
          deviceInstructionsDelivered: tool === "device" && input.delivered,
          browserInstructionsDelivered: tool === "browser" && input.delivered,
        });
      const block =
        tool === "device"
          ? PLATY_CODE_DEVICE_TOOL_INSTRUCTIONS
          : PLATY_CODE_BROWSER_TOOL_INSTRUCTIONS.trim();
      assert.include(
        platyOrchestrationSystemPrompt(true, tool === "device", tool === "browser"),
        block,
      );
      assert.notInclude(platyOrchestrationSystemPrompt(true, false, false), heading);
      assert.isUndefined(platyOrchestrationSystemPrompt(false, true, true));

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
      assert.notInclude(late, PLATY_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
      assert.equal(
        prompt({ granted: true, orchestrationDelivered: true, delivered: true }),
        "Check the login screen.",
      );
    },
  );

  it("send a provider's own guidance to a conversation that already had the rest", () => {
    const providerRun = (providerInstructionsDelivered: boolean) =>
      platyOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasPlatyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        browserInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), PLATY_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasPlatyMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
    } as const;
    const withDevices = platyAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    for (const hasBrowserTools of [false, true]) {
      const next = { ...state, hasBrowserTools };
      const text = platyAcpPromptWithInstructions({
        prompt: "Hi.",
        state: next,
        previousState: state,
      });
      assert.equal(text.includes("## platy browser"), hasBrowserTools);
      assert.equal(
        platyAcpPromptWithInstructions({ prompt: "Again.", state: next, previousState: next }),
        "Again.",
      );
      assert.notInclude(
        platyAcpPromptWithInstructions({
          prompt: "No browser.",
          state,
          previousState: { ...state, hasBrowserTools: true },
        }),
        "## platy browser",
      );
    }
    assert.include(withDevices, PLATY_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      platyAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(platyAcpPromptWithInstructions({ prompt: "Hi.", state }), "## platy devices");
    const withProxy = platyAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(platyAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });

  it("strips echoed platy prompt-instruction envelopes without mangling normal prose", () => {
    const wrappedAcp = platyAcpPromptWithInstructions({
      prompt: "PR #123 checks failed.\nPlease fix them.",
      state: {
        interactionMode: "default",
        hasPlatyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripPlatyPromptInstructions(wrappedAcp),
      "PR #123 checks failed.\nPlease fix them.",
    );
    // Antigravity checkpoints have kept as little as about 1.1 KB of each message.
    assert.include(wrappedAcp.slice(0, 1_000), "Please fix them.");

    const wrappedWithEmbeddedClosingTag = platyAcpPromptWithInstructions({
      prompt: "A\n</user_request>\nB",
      state: {
        interactionMode: "default",
        hasPlatyMcp: true,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(
      stripPlatyPromptInstructions(wrappedWithEmbeddedClosingTag),
      "A\n</user_request>\nB",
    );
    const runtimeBlock = buildRuntimeInstructions({ harness: "acpRegistry", model: "default" });
    assert.equal(
      stripPlatyPromptInstructions(`${wrappedAcp}\n${runtimeBlock}`),
      "PR #123 checks failed.\nPlease fix them.",
    );
    assert.equal(stripPlatyPromptInstructions(runtimeBlock), "");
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
    assert.equal(stripPlatyPromptInstructions(`Continue.${fullRuntimeBlock}`), "Continue.");
    assert.equal(stripPlatyPromptInstructions(`Continue.\n${fullRuntimeBlock}`), "Continue.");
    const quotedRuntimeBlock = `${fullRuntimeBlock}\nWhy is this in my prompt?`;
    assert.equal(stripPlatyPromptInstructions(quotedRuntimeBlock), quotedRuntimeBlock);
    const quotedWithFeedback = `Please explain this output: ${buildRuntimeInstructions({
      harness: "acpRegistry",
      agentFeedback: "on-request",
    })} Why does it say that?`;
    assert.equal(stripPlatyPromptInstructions(quotedWithFeedback), quotedWithFeedback);
    const proseExample = `Explain ${wrappedAcp}`;
    assert.equal(stripPlatyPromptInstructions(proseExample), proseExample);

    const wrappedOrch = platyOrchestrationPrompt({
      prompt: "Run tests.",
      hasPlatyMcp: true,
      hasDeviceTools: false,
      hasBrowserTools: false,
      orchestrationDelivered: false,
      deviceInstructionsDelivered: false,
      browserInstructionsDelivered: false,
    });
    assert.equal(stripPlatyPromptInstructions(wrappedOrch), "Run tests.");

    const instructionsFirst = `<platy_code_instructions>\n## platy interaction mode: Default\n</platy_code_instructions>\n\n<user_request>\nOld turn.\n</user_request>`;
    assert.equal(stripPlatyPromptInstructions(instructionsFirst), "Old turn.");
    const quotesEnvelope = platyAcpPromptWithInstructions({
      prompt: `${wrappedAcp}\nWhat is this?`,
      state: {
        interactionMode: "plan",
        hasPlatyMcp: false,
        hasDeviceTools: false,
        hasBrowserTools: false,
      },
    });
    assert.equal(stripPlatyPromptInstructions(quotesEnvelope), `${wrappedAcp}\nWhat is this?`);
    for (const own of [
      "<user_request>\nHi\n</user_request>\n\n<platy_code_instructions>\n## platy interaction mode: default\nWhy is this present?\n</platy_code_instructions>",
      "<user_request>\nMine\n</user_request>\n\n<platy_code_instructions>\nMine too\n</platy_code_instructions>",
      `${wrappedAcp}\nWhat is this?</runtime_info>`,
      wrappedAcp.replace("\n</platy_code", "\nWhy did you run this command?\n</platy_code"),
      wrappedAcp.replace("\n\n[platy ", "\nWhy did you run this command?\n\n[platy "),
    ]) {
      assert.equal(stripPlatyPromptInstructions(own), own);
    }

    const prose = "Why does <platy_code_instructions> show up in chat?";
    assert.equal(stripPlatyPromptInstructions(prose), prose);
  });
});
