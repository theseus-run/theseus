import { describe, expect, test } from "bun:test";
import { Effect, Schema } from "effect";
import {
  ActorDayDetailSchema,
  ActorDayMatrixSchema,
  FactTablePageSchema,
  FactTableQuerySchema,
  SignalSchema,
} from "./schemas.ts";

const github = {
  sourceId: "github-theseus",
  sourceType: "github",
} as const;

const actor = {
  actorId: "actor:mara",
  actorType: "human",
  displayName: "Mara",
  sourceAliases: [{ source: github, sourceActorId: "mara-ui", displayName: "mara-ui" }],
  identityStrength: 1,
} as const;

const artifact = {
  artifactId: "artifact:pr-42",
  artifactType: "change_request",
  source: github,
  sourceObjectId: "42",
  title: "Tighten matrix density",
  url: "https://github.example/theseus/pull/42",
} as const;

const fact = {
  kind: "fact",
  factId: "fact:pr-42-updated",
  source: github,
  eventType: "updated",
  occurredAt: "2026-05-12T10:00:00.000Z",
  observedAt: "2026-05-12T10:05:00.000Z",
  actorId: actor.actorId,
  artifactId: artifact.artifactId,
  rawRef: {
    source: github,
    sourceObjectId: "42",
    sourceObjectType: "pull_request",
    url: artifact.url,
  },
  stats: {
    filesChanged: 4,
    linesAdded: 120,
    linesDeleted: 28,
  },
} as const;

const signal = {
  kind: "signal",
  signalId: "signal:large-change",
  signalType: "large_change",
  label: "Large change",
  strength: 0.82,
  basedOn: [fact.factId],
  actorRefs: [actor.actorId],
  artifactRefs: [artifact.artifactId],
} as const;

const cell = {
  actorId: actor.actorId,
  date: "2026-05-12",
  coverage: "observed",
  counts: {
    factsObserved: 1,
    changeRequestsTouched: 1,
    changesPushed: 1,
    reviewsSubmitted: 0,
    messagesAdded: 0,
    filesChanged: 4,
    linesAdded: 120,
    linesDeleted: 28,
  },
  signals: [
    {
      signalId: signal.signalId,
      signalType: signal.signalType,
      label: signal.label,
      strength: signal.strength,
    },
  ],
  sourceCoverage: [github],
} as const;

describe("Narrator schemas", () => {
  test("decode actor day matrix payloads", async () => {
    const matrix = {
      actors: [actor],
      dates: ["2026-05-12"],
      cells: [cell],
      sourceCoverage: [github],
    };

    const decoded = await Effect.runPromise(
      Schema.decodeUnknownEffect(ActorDayMatrixSchema)(matrix),
    );

    expect(decoded.actors[0]?.displayName).toBe("Mara");
    expect(decoded.cells[0]?.coverage).toBe("observed");
  });

  test("decode actor day detail payloads", async () => {
    const detail = {
      actor,
      date: "2026-05-12",
      cell,
      facts: [fact],
      relations: [],
      signals: [signal],
      hypotheses: [],
    };

    const decoded = await Effect.runPromise(
      Schema.decodeUnknownEffect(ActorDayDetailSchema)(detail),
    );

    expect(decoded.actor.displayName).toBe("Mara");
    expect(decoded.signals[0]?.signalType).toBe("large_change");
  });

  test("reject signals without evidence", async () => {
    const orphan = {
      ...signal,
      basedOn: [],
    };

    await expect(
      Effect.runPromise(Schema.decodeUnknownEffect(SignalSchema)(orphan)),
    ).rejects.toBeDefined();
  });

  test("decode fact table query and page payloads", async () => {
    const query = {
      search: "matrix",
      actorIds: [actor.actorId],
      startDate: "2026-05-12",
      endDate: "2026-05-12",
      eventTypes: ["updated"],
      sourceIds: [github.sourceId],
      pageIndex: 0,
      pageSize: 50,
      sort: { field: "occurredAt", direction: "desc" },
    };
    const page = {
      rows: [
        {
          factId: fact.factId,
          eventType: fact.eventType,
          occurredAt: fact.occurredAt,
          observedAt: fact.observedAt,
          actorId: actor.actorId,
          actorName: actor.displayName,
          artifactId: artifact.artifactId,
          artifactType: artifact.artifactType,
          artifactTitle: artifact.title,
          artifactUrl: artifact.url,
          sourceId: github.sourceId,
          sourceType: github.sourceType,
          sourceObjectType: fact.rawRef.sourceObjectType,
          sourceObjectId: fact.rawRef.sourceObjectId,
          sourceUrl: fact.rawRef.url,
          filesChanged: fact.stats.filesChanged,
          linesAdded: fact.stats.linesAdded,
          linesDeleted: fact.stats.linesDeleted,
        },
      ],
      totalRowCount: 1,
      pageIndex: 0,
      pageSize: 50,
      filterOptions: {
        actors: [actor],
        eventTypes: ["updated"],
        sources: [github],
      },
    };

    const decodedQuery = await Effect.runPromise(
      Schema.decodeUnknownEffect(FactTableQuerySchema)(query),
    );
    const decodedPage = await Effect.runPromise(
      Schema.decodeUnknownEffect(FactTablePageSchema)(page),
    );

    expect(decodedQuery.sort?.field).toBe("occurredAt");
    expect(decodedPage.rows[0]?.artifactTitle).toBe("Tighten matrix density");
  });

  test("reject invalid fact table query and row payloads", async () => {
    await expect(
      Effect.runPromise(
        Schema.decodeUnknownEffect(FactTableQuerySchema)({
          sort: { field: "invalid", direction: "desc" },
        }),
      ),
    ).rejects.toBeDefined();

    await expect(
      Effect.runPromise(
        Schema.decodeUnknownEffect(FactTablePageSchema)({
          rows: [
            {
              factId: fact.factId,
              eventType: fact.eventType,
              occurredAt: fact.occurredAt,
              observedAt: fact.observedAt,
              actorId: actor.actorId,
              actorName: actor.displayName,
              artifactId: artifact.artifactId,
              artifactTitle: artifact.title,
              artifactUrl: artifact.url,
              sourceId: github.sourceId,
              sourceType: github.sourceType,
              sourceObjectType: fact.rawRef.sourceObjectType,
              sourceObjectId: fact.rawRef.sourceObjectId,
              sourceUrl: fact.rawRef.url,
              filesChanged: fact.stats.filesChanged,
              linesAdded: fact.stats.linesAdded,
              linesDeleted: fact.stats.linesDeleted,
            },
          ],
          totalRowCount: 1,
          pageIndex: 0,
          pageSize: 50,
          filterOptions: {
            actors: [actor],
            eventTypes: ["updated"],
            sources: [github],
          },
        }),
      ),
    ).rejects.toBeDefined();
  });
});
