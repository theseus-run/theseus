import { Effect, Layer } from "effect";
import { GitHubClient } from "./client.ts";
import { syntheticGitHubSnapshot } from "./fixtures.ts";

export const RecordedGitHubClientLive = Layer.succeed(GitHubClient)(
  GitHubClient.of({
    getSnapshots: Effect.succeed([syntheticGitHubSnapshot]),
  }),
);
