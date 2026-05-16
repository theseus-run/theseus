import { describe, expect, test } from "bun:test";
import { NarratorActorIdSchema, NarratorFactIdSchema } from "@theseus.run/core/Narrator";
import { Effect, Layer, Schema } from "effect";
import { MockNarratorSourceProviderLive } from "./mock-provider.ts";
import { NarratorService, NarratorServiceLive } from "./service.ts";

const TestLayer = Layer.provide(NarratorServiceLive, MockNarratorSourceProviderLive);
const actorId = Schema.decodeSync(NarratorActorIdSchema);
const factId = Schema.decodeSync(NarratorFactIdSchema);

describe("NarratorService", () => {
  test("mock provider produces actor day matrix cells", async () => {
    const matrix = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayMatrix({});
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(matrix.actors.map((actor) => actor.displayName)).toEqual([
      "Mara",
      "Ivan",
      "Lea",
      "Noah",
    ]);
    expect(matrix.dates).toContain("2026-05-12");
    expect(matrix.cells.length).toBe(matrix.actors.length * matrix.dates.length);
  });

  test("coverage states distinguish observed, no visible activity, and unavailable sources", async () => {
    const matrix = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayMatrix({
          startDate: "2026-05-12",
          endDate: "2026-05-12",
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    const byActor = new Map(matrix.cells.map((cell) => [cell.actorId, cell.coverage]));
    expect(byActor.get(actorId("actor:mara"))).toBe("observed");
    expect(byActor.get(actorId("actor:lea"))).toBe("no_visible_activity");
    expect(byActor.get(actorId("actor:noah"))).toBe("source_unavailable");
  });

  test("detail view returns facts and signals behind a selected cell", async () => {
    const detail = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayDetail({
          actorId: actorId("actor:ivan"),
          date: "2026-05-12",
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(detail.actor.displayName).toBe("Ivan");
    expect(detail.facts.map((fact) => fact.factId)).toContain(factId("fact:check-43-failed"));
    expect(detail.signals.map((signal) => signal.signalType)).toContain("blocked_verification");
  });
});
