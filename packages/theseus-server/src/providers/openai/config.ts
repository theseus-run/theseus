import { Config, Context, Effect, Layer, Option, type Redacted } from "effect";
import {
  loadConfig,
  optionalLiteralStringConfig,
  positiveIntConfigWithFallback,
} from "../../config-values.ts";

export type OpenAIReasoningEffort = "low" | "medium" | "high" | "xhigh";
export type OpenAITextVerbosity = "low" | "medium" | "high";

export const OpenAIConfigDefaults = {
  apiUrl: "https://api.openai.com",
  model: "gpt-5.5",
  maxOutputTokens: 4096,
} as const;

export const OpenAIReasoningEfforts = [
  "low",
  "medium",
  "high",
  "xhigh",
] as const satisfies ReadonlyArray<OpenAIReasoningEffort>;

export const OpenAITextVerbosities = [
  "low",
  "medium",
  "high",
] as const satisfies ReadonlyArray<OpenAITextVerbosity>;

export class OpenAIConfig extends Context.Service<
  OpenAIConfig,
  {
    readonly apiKey: Redacted.Redacted | undefined;
    readonly apiUrl: string;
    readonly model: string;
    readonly maxOutputTokens: number;
    readonly reasoningEffort: OpenAIReasoningEffort | undefined;
    readonly textVerbosity: OpenAITextVerbosity | undefined;
  }
>()("OpenAIConfig") {}

const optionalApiKey = Config.option(Config.redacted("OPENAI_API_KEY")).pipe(
  Config.map((option) => Option.getOrUndefined(option)),
);

export const OpenAIConfigDescription = Config.all({
  apiKey: optionalApiKey,
  apiUrl: Config.nonEmptyString("THESEUS_OPENAI_API_URL").pipe(
    Config.withDefault(OpenAIConfigDefaults.apiUrl),
  ),
  model: Config.nonEmptyString("THESEUS_MODEL").pipe(
    Config.withDefault(OpenAIConfigDefaults.model),
  ),
  maxOutputTokens: positiveIntConfigWithFallback({
    primaryKey: "THESEUS_MAX_OUTPUT_TOKENS",
    fallbackKey: "THESEUS_MAX_TOKENS",
    defaultValue: OpenAIConfigDefaults.maxOutputTokens,
  }),
  reasoningEffort: optionalLiteralStringConfig({
    key: "THESEUS_REASONING_EFFORT",
    literals: OpenAIReasoningEfforts,
  }),
  textVerbosity: optionalLiteralStringConfig({
    key: "THESEUS_TEXT_VERBOSITY",
    literals: OpenAITextVerbosities,
  }),
});

export const OpenAIConfigLive = Layer.effect(OpenAIConfig)(
  Effect.gen(function* () {
    const config = yield* loadConfig(OpenAIConfigDescription);
    return OpenAIConfig.of(config);
  }),
);
