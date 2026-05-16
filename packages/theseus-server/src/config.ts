import { Config, Context, Effect, Layer } from "effect";
import { literalStringConfig, loadConfig } from "./config-values.ts";

export const languageModelProviders = ["copilot", "openai"] as const;
export const narratorSources = ["mock", "github-recorded", "github-live"] as const;

export type LanguageModelProvider = (typeof languageModelProviders)[number];
export type NarratorSource = (typeof narratorSources)[number];

export interface ServerConfigService {
  readonly port: number;
  readonly languageModelProvider: LanguageModelProvider;
  readonly narratorSource: NarratorSource;
}

export class ServerConfig extends Context.Service<ServerConfig, ServerConfigService>()(
  "ServerConfig",
) {}

export const ServerConfigDescription = Config.all({
  port: Config.port("THESEUS_PORT").pipe(Config.withDefault(4800)),
  languageModelProvider: literalStringConfig({
    key: "THESEUS_PROVIDER",
    literals: languageModelProviders,
    defaultValue: "copilot",
  }),
  narratorSource: literalStringConfig({
    key: "THESEUS_NARRATOR_SOURCE",
    literals: narratorSources,
    defaultValue: "mock",
  }),
});

export const ServerConfigLive = Layer.effect(ServerConfig)(
  Effect.gen(function* () {
    const config = yield* loadConfig(ServerConfigDescription);
    return ServerConfig.of(config);
  }),
);
