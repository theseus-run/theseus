import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import * as HttpClient from "effect/unstable/http/HttpClient";
import { ServerConfig } from "../config.ts";
import { NarratorSourceProvider } from "./provider.ts";
import { NarratorSourceProviderLive } from "./source-provider-layer.ts";

const serverConfigLayer = (narratorSource: "mock" | "github-recorded" | "github-live") =>
  Layer.succeed(ServerConfig)(
    ServerConfig.of({
      port: 4800,
      languageModelProvider: "copilot",
      narratorSource,
    }),
  );

const unusedHttpClientLayer = Layer.succeed(HttpClient.HttpClient)(
  HttpClient.make(() => Effect.die("unexpected GitHub live request")),
);

describe("NarratorSourceProviderLive", () => {
  test("selects the mock provider by config", async () => {
    const snapshot = await Effect.runPromise(
      Effect.gen(function* () {
        const provider = yield* NarratorSourceProvider;
        return yield* provider.getSnapshot;
      }).pipe(
        Effect.provide(
          Layer.provide(
            NarratorSourceProviderLive,
            Layer.mergeAll(serverConfigLayer("mock"), unusedHttpClientLayer),
          ),
        ),
      ),
    );

    expect(snapshot.sourceCoverage).toEqual([{ sourceId: "github-theseus", sourceType: "github" }]);
  });

  test("selects the recorded GitHub provider by config", async () => {
    const snapshot = await Effect.runPromise(
      Effect.gen(function* () {
        const provider = yield* NarratorSourceProvider;
        return yield* provider.getSnapshot;
      }).pipe(
        Effect.provide(
          Layer.provide(
            NarratorSourceProviderLive,
            Layer.mergeAll(serverConfigLayer("github-recorded"), unusedHttpClientLayer),
          ),
        ),
      ),
    );

    expect(snapshot.sourceCoverage).toEqual([
      { sourceId: "github-acme-dashboard", sourceType: "github" },
    ]);
  });
});
