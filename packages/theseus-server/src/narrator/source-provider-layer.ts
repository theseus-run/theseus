import { Effect, Layer } from "effect";
import { ServerConfig } from "../config.ts";
import { LiveGitHubClientLive } from "./github/live-client.ts";
import { GitHubNarratorSourceProviderLive } from "./github/provider.ts";
import { RecordedGitHubClientLive } from "./github/recorded-client.ts";
import { MockNarratorSourceProviderLive } from "./mock-provider.ts";

export const GitHubRecordedNarratorSourceProviderLive = Layer.provide(
  GitHubNarratorSourceProviderLive,
  RecordedGitHubClientLive,
);

export const GitHubLiveNarratorSourceProviderLive = Layer.provide(
  GitHubNarratorSourceProviderLive,
  LiveGitHubClientLive,
);

export const NarratorSourceProviderLive = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* ServerConfig;
    if (config.narratorSource === "github-recorded")
      return GitHubRecordedNarratorSourceProviderLive;
    if (config.narratorSource === "github-live") return GitHubLiveNarratorSourceProviderLive;
    return MockNarratorSourceProviderLive;
  }),
);
