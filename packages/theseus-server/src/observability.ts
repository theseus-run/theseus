import { Config, Effect, Layer, Logger, References } from "effect";
import type * as LogLevel from "effect/LogLevel";
import { literalStringConfig, loadConfig } from "./config-values.ts";

export const ServerObservabilityDefaults = {
  logLevel: "Info" satisfies LogLevel.LogLevel,
} as const;

const logLevels = ["All", "Trace", "Debug", "Info", "Warn", "Error", "Fatal", "None"] as const;

export const ServerObservabilityConfigDescription = Config.all({
  logLevel: literalStringConfig({
    key: "THESEUS_LOG_LEVEL",
    literals: logLevels,
    defaultValue: ServerObservabilityDefaults.logLevel,
  }),
});

export const ServerObservabilityLive = Layer.unwrap(
  Effect.gen(function* () {
    const { logLevel } = yield* loadConfig(ServerObservabilityConfigDescription);
    return Layer.mergeAll(
      Logger.layer([Logger.consoleLogFmt]),
      Layer.succeed(References.MinimumLogLevel)(logLevel),
    );
  }),
);
