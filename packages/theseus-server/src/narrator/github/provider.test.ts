import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { NarratorProviderFailed } from "../errors.ts";
import { NarratorSourceProvider } from "../provider.ts";
import { NarratorService, NarratorServiceLive } from "../service.ts";
import { GitHubClient } from "./client.ts";
import { GitHubNarratorSourceProviderLive } from "./provider.ts";
import { RecordedGitHubClientLive } from "./recorded-client.ts";

const GitHubProviderLive = Layer.provide(
  GitHubNarratorSourceProviderLive,
  RecordedGitHubClientLive,
);
const TestLayer = Layer.provide(NarratorServiceLive, GitHubProviderLive);

describe("GitHubNarratorSourceProvider", () => {
  test("produces actor day matrix cells through NarratorService", async () => {
    const matrix = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayMatrix({});
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(matrix.sourceCoverage).toEqual([
      { sourceId: "github-acme-dashboard", sourceType: "github" },
    ]);
    expect(matrix.actors.map((actor) => actor.displayName)).toEqual([
      "Mara",
      "Ivan",
      "Lea",
      "Noah",
    ]);
    expect(matrix.cells.some((cell) => cell.coverage === "observed")).toBe(true);
    expect(matrix.cells.some((cell) => cell.coverage === "no_visible_activity")).toBe(true);
    expect(matrix.cells.some((cell) => cell.coverage === "source_unavailable")).toBe(true);
  });

  test("detail view returns GitHub-derived facts and signals behind a selected cell", async () => {
    const actors = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listActors;
      }).pipe(Effect.provide(TestLayer)),
    );
    const ivan = actors.find((actor) => actor.displayName === "Ivan");
    expect(ivan).toBeDefined();
    if (ivan === undefined) {
      throw new Error("Ivan actor missing from recorded GitHub fixture");
    }

    const detail = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayDetail({
          actorId: ivan.actorId,
          date: "2026-05-12",
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(detail.facts.map((fact) => fact.eventType)).toContain("updated");
    expect(detail.facts.map((fact) => fact.eventType)).toContain("failed_verification");
    expect(detail.signals.map((signal) => signal.signalType)).toContain("blocked_verification");
  });

  test("surfaces GitHub client failures as provider failures", async () => {
    const FailingGitHubClientLive = Layer.succeed(GitHubClient)(
      GitHubClient.of({
        getSnapshots: Effect.fail(new NarratorProviderFailed({ reason: "recorded GitHub failed" })),
      }),
    );
    const FailingProviderLive = Layer.provide(
      GitHubNarratorSourceProviderLive,
      FailingGitHubClientLive,
    );

    const failure = await Effect.runPromise(
      Effect.gen(function* () {
        const provider = yield* NarratorSourceProvider;
        return yield* provider.getSnapshot.pipe(Effect.flip);
      }).pipe(Effect.provide(FailingProviderLive)),
    );

    expect(failure).toMatchObject({
      _tag: "NarratorProviderFailed",
      reason: "recorded GitHub failed",
    });
  });
});
