import { readFile } from "node:fs/promises";
import { Config, Context, Effect, Layer, type Redacted, Schema } from "effect";
import { loadConfig, positiveIntConfig } from "../../config-values.ts";
import { NarratorProviderFailed } from "../errors.ts";

const ExplicitIdentityStrengthSchema = Schema.Literal("explicit");

export const GitHubRepoConfigSchema = Schema.Struct({
  sourceId: Schema.String,
  owner: Schema.String,
  repo: Schema.String,
});
export type GitHubRepoConfig = Schema.Schema.Type<typeof GitHubRepoConfigSchema>;

export const GitHubActorConfigSchema = Schema.Struct({
  actorId: Schema.String,
  displayName: Schema.String,
  githubLogin: Schema.String,
  identityStrength: Schema.optional(ExplicitIdentityStrengthSchema),
});
export type GitHubActorConfig = Schema.Schema.Type<typeof GitHubActorConfigSchema>;

const GitHubRepoConfigFileSchema = Schema.Array(GitHubRepoConfigSchema);
const GitHubActorConfigFileSchema = Schema.Array(GitHubActorConfigSchema);

const ConfigPathDescription = Config.all({
  reposFile: Config.nonEmptyString("THESEUS_GITHUB_REPOS_FILE"),
  actorsFile: Config.nonEmptyString("THESEUS_GITHUB_ACTORS_FILE"),
});

export const GitHubLiveConfigDescription = Config.all({
  token: Config.redacted("THESEUS_GITHUB_TOKEN"),
  apiUrl: Config.nonEmptyString("THESEUS_GITHUB_API_URL").pipe(
    Config.withDefault("https://api.github.com"),
  ),
  webUrl: Config.nonEmptyString("THESEUS_GITHUB_WEB_URL").pipe(
    Config.withDefault("https://github.com"),
  ),
  apiVersion: Config.nonEmptyString("THESEUS_GITHUB_API_VERSION").pipe(
    Config.withDefault("2026-03-10"),
  ),
  windowDays: positiveIntConfig({ key: "THESEUS_GITHUB_WINDOW_DAYS", defaultValue: 7 }),
  maxPrsPerRepo: positiveIntConfig({ key: "THESEUS_GITHUB_MAX_PRS_PER_REPO", defaultValue: 100 }),
  requestConcurrency: positiveIntConfig({
    key: "THESEUS_GITHUB_REQUEST_CONCURRENCY",
    defaultValue: 3,
  }),
});

export interface GitHubLiveConfigService {
  readonly token: Redacted.Redacted;
  readonly apiUrl: string;
  readonly webUrl: string;
  readonly apiVersion: string;
  readonly windowDays: number;
  readonly maxPrsPerRepo: number;
  readonly requestConcurrency: number;
  readonly repos: ReadonlyArray<GitHubRepoConfig>;
  readonly actors: ReadonlyArray<GitHubActorConfig>;
}

export class GitHubLiveConfig extends Context.Service<GitHubLiveConfig, GitHubLiveConfigService>()(
  "GitHubLiveConfig",
) {}

const readJsonFile = (path: string): Effect.Effect<unknown, NarratorProviderFailed> =>
  Effect.tryPromise({
    try: () => readFile(path, "utf8"),
    catch: (cause) =>
      new NarratorProviderFailed({
        reason: `Cannot read GitHub config file ${path}: ${String(cause)}`,
      }),
  }).pipe(
    Effect.flatMap((text) =>
      Effect.try({
        try: () => JSON.parse(text) as unknown,
        catch: (cause) =>
          new NarratorProviderFailed({
            reason: `Cannot parse GitHub config file ${path}: ${String(cause)}`,
          }),
      }),
    ),
  );

const decodeFile = <A>(
  schema: Schema.Decoder<A>,
  path: string,
): Effect.Effect<A, NarratorProviderFailed> =>
  readJsonFile(path).pipe(
    Effect.flatMap((raw) =>
      Effect.try({
        try: () => Schema.decodeUnknownSync(schema)(raw),
        catch: (cause) =>
          new NarratorProviderFailed({
            reason: `Invalid GitHub config file ${path}: ${String(cause)}`,
          }),
      }),
    ),
  );

export const GitHubLiveConfigLive = Layer.effect(GitHubLiveConfig)(
  Effect.gen(function* () {
    const config = yield* loadConfig(GitHubLiveConfigDescription);
    const paths = yield* loadConfig(ConfigPathDescription);
    const repos = yield* decodeFile(GitHubRepoConfigFileSchema, paths.reposFile);
    const actors = yield* decodeFile(GitHubActorConfigFileSchema, paths.actorsFile);
    return GitHubLiveConfig.of({
      ...config,
      repos,
      actors,
    });
  }),
);
