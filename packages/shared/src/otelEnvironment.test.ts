import { assert, describe, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";

import * as OtelEnvironment from "./otelEnvironment.ts";

const load = (env: Record<string, string>) =>
  OtelEnvironment.load.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))));

const SPEC_OFF =
  "OTEL_SDK_DISABLED is set, so no telemetry is exported, whatever configured it; set DIFFY_OTEL_SDK_DISABLED=false to export anyway";
const DIFFY_OFF =
  "DIFFY_OTEL_SDK_DISABLED is set, so no telemetry is exported, whatever configured it";

describe("OtelEnvironment", () => {
  it.effect.each([
    { name: "spec true", env: { OTEL_SDK_DISABLED: "true" }, disabled: true, warnings: [SPEC_OFF] },
    { name: "diffy 1", env: { DIFFY_OTEL_SDK_DISABLED: "1" }, disabled: true, warnings: [DIFFY_OFF] },
    {
      name: "diffy false overrides spec true",
      env: { DIFFY_OTEL_SDK_DISABLED: "false", OTEL_SDK_DISABLED: "true" },
      disabled: false,
      warnings: [],
    },
  ])("$name", ({ env, disabled, warnings }) =>
    Effect.gen(function* () {
      const resolved = yield* load(env);
      assert.strictEqual(resolved.disabled, disabled);
      assert.deepStrictEqual(resolved.warnings, warnings);
    }),
  );

  it.effect.each([
    {
      name: "a percent-encoded list",
      env: { OTEL_RESOURCE_ATTRIBUTES: "team=core,message=hello%20world" },
      resourceAttributes: { team: "core", message: "hello world" },
      warnings: [],
    },
    {
      name: "trims whitespace around keys and values without touching encoded spaces",
      env: {
        OTEL_RESOURCE_ATTRIBUTES: "team=core, host.name = build-7 ,message=%20kept%20",
      },
      resourceAttributes: { team: "core", "host.name": "build-7", message: " kept " },
      warnings: [],
    },
  ])("resource attributes: $name", ({ env, resourceAttributes, warnings }) =>
    Effect.gen(function* () {
      const resolved = yield* load(env);
      assert.deepStrictEqual(resolved.resourceAttributes, resourceAttributes);
      assert.deepStrictEqual(resolved.warnings, warnings);
    }),
  );

  describe("endpoints", () => {
    const urlOf = (signal: OtelEnvironment.OtelSignal) =>
      OtelEnvironment.OtelSignal.$match(signal, {
        Export: ({ url }) => url,
        Off: () => "Off",
        Unset: () => "Unset",
      });
    it.effect.each([
      {
        name: "generic endpoint appends each signal's path, keeping the query",
        env: { OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector:4318/base?api_key=secret" },
        traces: "https://collector:4318/base/v1/traces?api_key=secret",
        metrics: "https://collector:4318/base/v1/metrics?api_key=secret",
        logs: "https://collector:4318/base/v1/logs?api_key=secret",
        warnings: [],
      },
      {
        name: "a per-signal endpoint beats the generic one",
        env: {
          OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: "https://tempo:4318/custom",
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector:4318/base",
        },
        traces: "https://tempo:4318/custom",
        metrics: "https://collector:4318/base/v1/metrics",
        logs: "https://collector:4318/base/v1/logs",
        warnings: [],
      },
      {
        name: "the kill switch wins outright over a valid endpoint",
        env: {
          DIFFY_OTEL_SDK_DISABLED: "true",
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector:4318/base",
        },
        traces: "Unset",
        metrics: "Unset",
        logs: "Unset",
        warnings: [DIFFY_OFF],
      },
      {
        name: "an exporter of none turns off only its signal",
        env: {
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector:4318",
          OTEL_LOGS_EXPORTER: "none",
        },
        traces: "https://collector:4318/v1/traces",
        metrics: "https://collector:4318/v1/metrics",
        logs: "Off",
        warnings: [],
      },
    ])("$name", ({ env, traces, metrics, logs, warnings }) =>
      Effect.gen(function* () {
        const resolved = yield* load(env);
        assert.strictEqual(urlOf(resolved.traces), traces);
        assert.strictEqual(urlOf(resolved.metrics), metrics);
        assert.strictEqual(urlOf(resolved.logs), logs);
        assert.deepStrictEqual(resolved.warnings, warnings);
      }),
    );

    const ENDPOINT = { OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector:4318" };
    const exportOf = (signal: OtelEnvironment.OtelSignal): unknown =>
      OtelEnvironment.OtelSignal.$match(signal, {
        Export: ({ protocol, headers }) => ({ protocol, headers }),
        Off: () => "Off",
        Unset: () => "Unset",
      });
    it.effect.each([
      {
        name: "a per-signal protocol and headers beat the generic ones",
        env: {
          ...ENDPOINT,
          OTEL_EXPORTER_OTLP_PROTOCOL: "http/json",
          OTEL_EXPORTER_OTLP_HEADERS: "api-key=shared",
          OTEL_EXPORTER_OTLP_TRACES_PROTOCOL: "http/protobuf",
          OTEL_EXPORTER_OTLP_TRACES_HEADERS: "api-key=traces%20only",
        },
        traces: { protocol: "http/protobuf", headers: { "api-key": "traces only" } },
        logs: { protocol: "http/json", headers: { "api-key": "shared" } },
        warnings: [],
      },
    ])("$name", ({ env, traces, logs, warnings }) =>
      Effect.gen(function* () {
        const resolved = yield* load(env);
        assert.deepStrictEqual(exportOf(resolved.traces), traces);
        assert.deepStrictEqual(exportOf(resolved.logs), logs);
        assert.deepStrictEqual(resolved.warnings, warnings);
      }),
    );
  });

  describe("resolveSignalEndpoint", () => {
    const diffyExport = {
      protocol: "http/json",
      headers: { "x-key": "diffy" },
      exportIntervalMs: 5_000,
    } as const;
    const withLogs = (logs: OtelEnvironment.OtelSignal, disabled = false) => ({
      ...OtelEnvironment.none,
      disabled,
      logs,
    });
    const otelExport = OtelEnvironment.OtelSignal.Export({
      url: "http://otel:4318/v1/logs",
      variable: "OTEL_EXPORTER_OTLP_LOGS_ENDPOINT",
      protocol: "http/protobuf",
      headers: { "x-key": "otel" },
    });
    it.each([
      {
        name: "DIFFY_OTLP_*_URL wins over a signal the OTEL variables turned off",
        otel: withLogs(OtelEnvironment.OtelSignal.Off()),
        diffyUrl: "http://diffy:4318/v1/logs",
        expected: {
          url: "http://diffy:4318/v1/logs",
          export: diffyExport,
          source: "environment" as const,
          variable: "DIFFY_OTLP_LOGS_URL",
        },
      },
      {
        name: "an OTEL endpoint brings its headers and protocol over the fallback",
        otel: withLogs(otelExport),
        diffyUrl: " ",
        expected: {
          url: "http://otel:4318/v1/logs",
          export: {
            protocol: "http/protobuf" as const,
            headers: { "x-key": "otel" },
            exportIntervalMs: 5_000,
          },
          source: "environment" as const,
          variable: "OTEL_EXPORTER_OTLP_LOGS_ENDPOINT",
        },
      },
      {
        name: "a signal the OTEL variables turned off does not fall through",
        otel: withLogs(OtelEnvironment.OtelSignal.Off()),
        diffyUrl: undefined,
        expected: undefined,
      },
      {
        name: "an unset signal takes the first non-blank fallback, without the DIFFY_OTLP_HEADERS",
        otel: withLogs(OtelEnvironment.OtelSignal.Unset()),
        diffyUrl: undefined,
        expected: {
          url: "http://settings:4318/v1/logs",
          export: { ...diffyExport, headers: undefined },
          source: "settings" as const,
        },
      },
      {
        name: "a desktop bootstrap URL that differs from the setting wins as the desktop's own",
        otel: withLogs(OtelEnvironment.OtelSignal.Unset()),
        diffyUrl: undefined,
        bootstrapUrl: "http://desktop:4318/v1/logs",
        expected: {
          url: "http://desktop:4318/v1/logs",
          export: diffyExport,
          source: "bootstrap" as const,
        },
      },
    ])("$name", ({ otel, diffyUrl, bootstrapUrl = "", expected }) => {
      assert.deepStrictEqual(
        OtelEnvironment.resolveSignalEndpoint(
          otel,
          "logs",
          { url: diffyUrl, export: diffyExport },
          { bootstrapUrl, settingsUrl: "http://settings:4318/v1/logs" },
        ),
        expected,
      );
    });
  });
});

describe("isRelayTracingEnabled", () => {
  it("turns off for DO_NOT_TRACK, even when diffy telemetry is on", () => {
    assert.isFalse(OtelEnvironment.isRelayTracingEnabled({ DO_NOT_TRACK: "1" }));
    assert.isFalse(
      OtelEnvironment.isRelayTracingEnabled({
        DO_NOT_TRACK: "true",
        DIFFY_TELEMETRY_ENABLED: "1",
      }),
    );
    assert.isTrue(
      OtelEnvironment.isRelayTracingEnabled({ DO_NOT_TRACK: "0", DIFFY_TELEMETRY_ENABLED: "1" }),
    );
    assert.isTrue(
      OtelEnvironment.isRelayTracingEnabled({ DO_NOT_TRACK: "", DIFFY_TELEMETRY_ENABLED: "1" }),
    );
  });

  it("defaults off and respects the DiffyCODE SDK override of the standard kill switch", () => {
    assert.isFalse(OtelEnvironment.isRelayTracingEnabled({}));
    assert.isFalse(
      OtelEnvironment.isRelayTracingEnabled({
        OTEL_SDK_DISABLED: "true",
        DIFFY_TELEMETRY_ENABLED: "1",
      }),
    );
    assert.isTrue(
      OtelEnvironment.isRelayTracingEnabled({
        OTEL_SDK_DISABLED: "true",
        DIFFY_OTEL_SDK_DISABLED: "false",
        DIFFY_TELEMETRY_ENABLED: "1",
      }),
    );
    assert.isFalse(
      OtelEnvironment.isRelayTracingEnabled({
        OTEL_SDK_DISABLED: "false",
        DIFFY_OTEL_SDK_DISABLED: "true",
      }),
    );
  });

  it.effect("product opt-out beats SDK enable without disabling user-configured tracing", () =>
    Effect.gen(function* () {
      const env = {
        DIFFY_TELEMETRY_ENABLED: "false",
        DIFFY_OTEL_SDK_DISABLED: "false",
        OTEL_SDK_DISABLED: "true",
        OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: "https://user.example.test/v1/traces",
      };
      assert.isFalse(OtelEnvironment.isRelayTracingEnabled(env));

      const otel = yield* load(env);
      assert.isFalse(otel.disabled);
      assert.deepStrictEqual(
        otel.traces,
        OtelEnvironment.OtelSignal.Export({
          url: env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT,
          variable: "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT",
          protocol: "http/protobuf",
          headers: undefined,
        }),
      );
    }),
  );
});

describe("resolveTelemetryStatus", () => {
  const tierOf = (
    env: Record<string, string>,
    configuredTier?: "off" | "minimal" | "full",
    deniedByPolicy?: string,
  ) => {
    const status = OtelEnvironment.resolveTelemetryStatus({ env, configuredTier, deniedByPolicy });
    return [status.effectiveTier, status.lockDetail ?? null] as const;
  };

  it("uses the saved choice, with Off as the default", () => {
    assert.deepStrictEqual(tierOf({}), ["off", null]);
    assert.deepStrictEqual(tierOf({}, "full"), ["full", null]);
    assert.deepStrictEqual(tierOf({}, "off"), ["off", null]);
  });

  it("lets an opt-out win over every opt-in", () => {
    assert.deepStrictEqual(tierOf({ DIFFY_TELEMETRY_TIER: "full" }, "full", "Acme"), [
      "off",
      "Acme",
    ]);
    assert.deepStrictEqual(tierOf({ DO_NOT_TRACK: "1", DIFFY_TELEMETRY_TIER: "full" }), [
      "off",
      "DO_NOT_TRACK",
    ]);
    assert.deepStrictEqual(
      tierOf({ DIFFY_TELEMETRY_ENABLED: "false", DIFFY_TELEMETRY_TIER: "full" }),
      ["off", "DIFFY_TELEMETRY_ENABLED"],
    );
    assert.deepStrictEqual(tierOf({ CI: "true" }, "full"), ["off", "CI"]);
  });

  it("locks to the environment's tier, and reads an unknown tier as off", () => {
    assert.deepStrictEqual(tierOf({ DIFFY_TELEMETRY_TIER: "Full" }, "off"), [
      "full",
      "DIFFY_TELEMETRY_TIER",
    ]);
    assert.deepStrictEqual(tierOf({ DIFFY_TELEMETRY_TIER: "everything" }, "full"), [
      "off",
      "DIFFY_TELEMETRY_TIER",
    ]);
    // `DIFFY_TELEMETRY_ENABLED=true` turns telemetry on at the saved tier, never above it.
    assert.deepStrictEqual(tierOf({ CI: "true", DIFFY_TELEMETRY_ENABLED: "true" }, "off"), [
      "minimal",
      "DIFFY_TELEMETRY_ENABLED",
    ]);
    assert.deepStrictEqual(tierOf({ DIFFY_TELEMETRY_ENABLED: "true" }, "full"), [
      "full",
      "DIFFY_TELEMETRY_ENABLED",
    ]);
  });
});
