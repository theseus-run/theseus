import { Effect, Layer } from "effect";
import { NarratorSourceProvider } from "../provider.ts";
import { GitHubClient } from "./client.ts";
import { normalizeGitHubSnapshots } from "./normalizer.ts";

export const GitHubNarratorSourceProviderLive = Layer.effect(NarratorSourceProvider)(
  Effect.gen(function* () {
    const github = yield* GitHubClient;
    return NarratorSourceProvider.of({
      getSnapshot: github.getSnapshots.pipe(Effect.map(normalizeGitHubSnapshots)),
    });
  }),
);
