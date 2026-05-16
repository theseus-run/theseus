import {
  type ActorRef,
  type ArtifactRef,
  type Fact,
  type Hypothesis,
  NarratorActorIdSchema,
  NarratorArtifactIdSchema,
  NarratorFactIdSchema,
  NarratorRelationIdSchema,
  NarratorSignalIdSchema,
  type Relation,
  type Signal,
  type SourceRef,
} from "@theseus.run/core/Narrator";
import { Effect, Layer, Schema } from "effect";
import { NarratorSourceProvider, type NarratorSourceSnapshot } from "./provider.ts";

const actorId = Schema.decodeSync(NarratorActorIdSchema);
const artifactId = Schema.decodeSync(NarratorArtifactIdSchema);
const factId = Schema.decodeSync(NarratorFactIdSchema);
const relationId = Schema.decodeSync(NarratorRelationIdSchema);
const signalId = Schema.decodeSync(NarratorSignalIdSchema);

const github: SourceRef = {
  sourceId: "github-theseus",
  sourceType: "github",
};

const dates = ["2026-05-08", "2026-05-09", "2026-05-10", "2026-05-11", "2026-05-12"];

const actors: ReadonlyArray<ActorRef> = [
  {
    actorId: actorId("actor:mara"),
    actorType: "human",
    displayName: "Mara",
    sourceAliases: [{ source: github, sourceActorId: "mara-ui", displayName: "mara-ui" }],
    identityStrength: 1,
  },
  {
    actorId: actorId("actor:ivan"),
    actorType: "human",
    displayName: "Ivan",
    sourceAliases: [{ source: github, sourceActorId: "ivan-fe", displayName: "ivan-fe" }],
    identityStrength: 1,
  },
  {
    actorId: actorId("actor:lea"),
    actorType: "human",
    displayName: "Lea",
    sourceAliases: [{ source: github, sourceActorId: "lea-product", displayName: "lea-product" }],
    identityStrength: 0.94,
  },
  {
    actorId: actorId("actor:noah"),
    actorType: "human",
    displayName: "Noah",
    sourceAliases: [{ source: github, sourceActorId: "noah-ui", displayName: "noah-ui" }],
    identityStrength: 0.86,
  },
];

const artifacts: ReadonlyArray<ArtifactRef> = [
  {
    artifactId: artifactId("artifact:github-pr-42"),
    artifactType: "change_request",
    source: github,
    sourceObjectId: "42",
    title: "Tighten actor day matrix density",
    url: "https://github.com/theseus-run/theseus/pull/42",
  },
  {
    artifactId: artifactId("artifact:github-pr-43"),
    artifactType: "change_request",
    source: github,
    sourceObjectId: "43",
    title: "Wire source coverage panel",
    url: "https://github.com/theseus-run/theseus/pull/43",
  },
  {
    artifactId: artifactId("artifact:github-commit-a1"),
    artifactType: "change",
    source: github,
    sourceObjectId: "a1b2c3",
    title: "matrix table refactor",
    url: "https://github.com/theseus-run/theseus/commit/a1b2c3",
  },
  {
    artifactId: artifactId("artifact:github-check-43"),
    artifactType: "verification",
    source: github,
    sourceObjectId: "check-43",
    title: "frontend typecheck",
    url: "https://github.com/theseus-run/theseus/actions/runs/43",
  },
];

const facts: ReadonlyArray<Fact> = [
  {
    kind: "fact",
    factId: factId("fact:pr-42-updated"),
    source: github,
    eventType: "updated",
    occurredAt: "2026-05-12T10:14:00.000Z",
    observedAt: "2026-05-12T10:16:00.000Z",
    actorId: actorId("actor:mara"),
    artifactId: artifactId("artifact:github-pr-42"),
    rawRef: {
      source: github,
      sourceObjectId: "42",
      sourceObjectType: "pull_request",
      url: "https://github.com/theseus-run/theseus/pull/42",
    },
    stats: { filesChanged: 6, linesAdded: 184, linesDeleted: 41 },
  },
  {
    kind: "fact",
    factId: factId("fact:pr-42-reviewed"),
    source: github,
    eventType: "reviewed",
    occurredAt: "2026-05-12T12:08:00.000Z",
    observedAt: "2026-05-12T12:10:00.000Z",
    actorId: actorId("actor:mara"),
    artifactId: artifactId("artifact:github-pr-42"),
    rawRef: {
      source: github,
      sourceObjectId: "42#review-1",
      sourceObjectType: "pull_request_review",
      url: "https://github.com/theseus-run/theseus/pull/42#pullrequestreview-1",
    },
    stats: null,
  },
  {
    kind: "fact",
    factId: factId("fact:commit-a1-pushed"),
    source: github,
    eventType: "updated",
    occurredAt: "2026-05-11T15:20:00.000Z",
    observedAt: "2026-05-11T15:22:00.000Z",
    actorId: actorId("actor:mara"),
    artifactId: artifactId("artifact:github-commit-a1"),
    rawRef: {
      source: github,
      sourceObjectId: "a1b2c3",
      sourceObjectType: "commit",
      url: "https://github.com/theseus-run/theseus/commit/a1b2c3",
    },
    stats: { filesChanged: 3, linesAdded: 64, linesDeleted: 12 },
  },
  {
    kind: "fact",
    factId: factId("fact:pr-43-updated"),
    source: github,
    eventType: "updated",
    occurredAt: "2026-05-12T09:35:00.000Z",
    observedAt: "2026-05-12T09:38:00.000Z",
    actorId: actorId("actor:ivan"),
    artifactId: artifactId("artifact:github-pr-43"),
    rawRef: {
      source: github,
      sourceObjectId: "43",
      sourceObjectType: "pull_request",
      url: "https://github.com/theseus-run/theseus/pull/43",
    },
    stats: { filesChanged: 2, linesAdded: 38, linesDeleted: 5 },
  },
  {
    kind: "fact",
    factId: factId("fact:check-43-failed"),
    source: github,
    eventType: "failed_verification",
    occurredAt: "2026-05-12T09:42:00.000Z",
    observedAt: "2026-05-12T09:45:00.000Z",
    actorId: actorId("actor:ivan"),
    artifactId: artifactId("artifact:github-check-43"),
    rawRef: {
      source: github,
      sourceObjectId: "check-43",
      sourceObjectType: "check_run",
      url: "https://github.com/theseus-run/theseus/actions/runs/43",
    },
    stats: null,
  },
];

const relations: ReadonlyArray<Relation> = [
  {
    kind: "relation",
    relationId: relationId("relation:check-43-verifies-pr-43"),
    relationType: "verifies",
    fromId: "artifact:github-check-43",
    toId: "artifact:github-pr-43",
    strength: 1,
    basedOn: ["fact:check-43-failed"],
  },
  {
    kind: "relation",
    relationId: relationId("relation:commit-a1-belongs-pr-42"),
    relationType: "belongs_to",
    fromId: "artifact:github-commit-a1",
    toId: "artifact:github-pr-42",
    strength: 0.9,
    basedOn: ["fact:commit-a1-pushed"],
  },
];

const signals: ReadonlyArray<Signal> = [
  {
    kind: "signal",
    signalId: signalId("signal:pr-42-large-change"),
    signalType: "large_change",
    label: "large change",
    strength: 0.78,
    basedOn: ["fact:pr-42-updated"],
    actorRefs: [actorId("actor:mara")],
    artifactRefs: [artifactId("artifact:github-pr-42")],
  },
  {
    kind: "signal",
    signalId: signalId("signal:pr-43-blocked-verification"),
    signalType: "blocked_verification",
    label: "blocked verification",
    strength: 0.88,
    basedOn: ["fact:check-43-failed"],
    actorRefs: [actorId("actor:ivan")],
    artifactRefs: [artifactId("artifact:github-pr-43"), artifactId("artifact:github-check-43")],
  },
  {
    kind: "signal",
    signalId: signalId("signal:ivan-visible-activity"),
    signalType: "visible_activity",
    label: "visible GitHub activity",
    strength: 1,
    basedOn: ["fact:pr-43-updated"],
    actorRefs: [actorId("actor:ivan")],
    artifactRefs: [artifactId("artifact:github-pr-43")],
  },
];

const hypotheses: ReadonlyArray<Hypothesis> = [];

const snapshot: NarratorSourceSnapshot = {
  actors,
  artifacts,
  facts,
  relations,
  signals,
  hypotheses,
  dates,
  sourceCoverage: [github],
  coverage: [
    {
      actorId: actorId("actor:noah"),
      date: "2026-05-12",
      coverage: "source_unavailable",
      sourceCoverage: [github],
    },
    {
      actorId: actorId("actor:noah"),
      date: "2026-05-11",
      coverage: "permission_limited",
      sourceCoverage: [github],
    },
  ],
};

export const MockNarratorSourceProviderLive = Layer.succeed(NarratorSourceProvider)(
  NarratorSourceProvider.of({
    getSnapshot: Effect.succeed(snapshot),
  }),
);
