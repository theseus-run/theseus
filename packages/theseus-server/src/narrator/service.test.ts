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

  test("facts table defaults to occurred time descending with pagination metadata", async () => {
    const page = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({ pageIndex: 0, pageSize: 2 });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(page.rows).toHaveLength(2);
    expect(page.totalRowCount).toBeGreaterThan(2);
    expect(page.pageIndex).toBe(0);
    expect(page.pageSize).toBe(2);
    expect(page.rows[0]?.occurredAt.localeCompare(page.rows[1]?.occurredAt ?? "")).toBeGreaterThan(
      0,
    );
  });

  test("facts table normalizes out-of-range pagination", async () => {
    const page = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({ pageIndex: 99, pageSize: 2 });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(page.pageIndex).toBe(Math.ceil(page.totalRowCount / page.pageSize) - 1);
    expect(page.rows.length).toBeGreaterThan(0);
  });

  test("facts table search matches artifact titles and raw source object ids", async () => {
    const titlePage = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({ search: "coverage panel", pageIndex: 0, pageSize: 50 });
      }).pipe(Effect.provide(TestLayer)),
    );
    const rawObjectPage = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({ search: "check-43", pageIndex: 0, pageSize: 50 });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(titlePage.rows.map((row) => row.artifactTitle)).toContain("Wire source coverage panel");
    expect(rawObjectPage.rows.map((row) => row.factId)).toContain(factId("fact:check-43-failed"));
  });

  test("facts table composes actor, date, event type, and source filters", async () => {
    const page = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({
          actorIds: [actorId("actor:ivan")],
          startDate: "2026-05-12",
          endDate: "2026-05-12",
          eventTypes: ["failed_verification"],
          sourceIds: ["github-theseus"],
          pageIndex: 0,
          pageSize: 50,
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(page.rows.map((row) => row.factId)).toEqual([factId("fact:check-43-failed")]);
  });

  test("facts table sorting tie-breaks by fact id", async () => {
    const page = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.listFacts({
          sort: { field: "eventType", direction: "asc" },
          pageIndex: 0,
          pageSize: 50,
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    const grouped = page.rows.filter((row) => row.eventType === "updated");
    expect(grouped.map((row) => row.factId)).toEqual([...grouped.map((row) => row.factId)].sort());
  });
});
