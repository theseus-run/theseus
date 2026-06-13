import { Schema } from "effect";

const OptionalNullable = <S extends Schema.Top>(schema: S) =>
  Schema.optional(Schema.NullOr(schema));

const NonEmptyStringArraySchema = Schema.Array(Schema.String).check(Schema.isNonEmpty());

export const NarratorSourceTypeSchema = Schema.Literals([
  "github",
  "jira",
  "linear",
  "slack",
  "ci",
  "docs",
  "theseus",
]);

export const NarratorCoverageStateSchema = Schema.Literals([
  "observed",
  "no_visible_activity",
  "source_unavailable",
  "not_configured",
  "permission_limited",
  "actor_unlinked",
]);

export const NarratorActorIdSchema = Schema.String.pipe(Schema.brand("NarratorActorId"));
export const NarratorArtifactIdSchema = Schema.String.pipe(Schema.brand("NarratorArtifactId"));
export const NarratorFactIdSchema = Schema.String.pipe(Schema.brand("NarratorFactId"));
export const NarratorRelationIdSchema = Schema.String.pipe(Schema.brand("NarratorRelationId"));
export const NarratorSignalIdSchema = Schema.String.pipe(Schema.brand("NarratorSignalId"));
export const NarratorHypothesisIdSchema = Schema.String.pipe(Schema.brand("NarratorHypothesisId"));

export const SourceRefSchema = Schema.Struct({
  sourceId: Schema.String,
  sourceType: NarratorSourceTypeSchema,
});

export const SourceAliasSchema = Schema.Struct({
  source: SourceRefSchema,
  sourceActorId: Schema.String,
  displayName: OptionalNullable(Schema.String),
});

export const ActorRefSchema = Schema.Struct({
  actorId: NarratorActorIdSchema,
  actorType: Schema.Literals(["human", "bot", "agent", "team", "service"]),
  displayName: Schema.String,
  sourceAliases: Schema.Array(SourceAliasSchema),
  identityStrength: OptionalNullable(Schema.Number),
});

export const ArtifactRefSchema = Schema.Struct({
  artifactId: NarratorArtifactIdSchema,
  artifactType: Schema.Literals([
    "change_request",
    "change",
    "work_item",
    "message",
    "verification",
    "branch",
    "document",
    "capsule",
  ]),
  source: SourceRefSchema,
  sourceObjectId: Schema.String,
  title: OptionalNullable(Schema.String),
  url: OptionalNullable(Schema.String),
});

export const FactEventTypeSchema = Schema.Literals([
  "created",
  "updated",
  "state_changed",
  "commented",
  "reviewed",
  "assigned",
  "linked",
  "verified",
  "failed_verification",
]);

export const RawSourceRefSchema = Schema.Struct({
  source: SourceRefSchema,
  sourceObjectId: Schema.String,
  sourceObjectType: Schema.String,
  url: OptionalNullable(Schema.String),
});

export const FactStatsSchema = Schema.Struct({
  filesChanged: Schema.Number,
  linesAdded: Schema.Number,
  linesDeleted: Schema.Number,
});

export const FactSchema = Schema.Struct({
  kind: Schema.Literal("fact"),
  factId: NarratorFactIdSchema,
  source: SourceRefSchema,
  eventType: FactEventTypeSchema,
  occurredAt: Schema.String,
  observedAt: Schema.String,
  actorId: OptionalNullable(NarratorActorIdSchema),
  artifactId: NarratorArtifactIdSchema,
  rawRef: RawSourceRefSchema,
  stats: OptionalNullable(FactStatsSchema),
});

export const FactTableSortSchema = Schema.Struct({
  field: Schema.Literals(["occurredAt", "observedAt", "actor", "eventType", "artifact", "source"]),
  direction: Schema.Literals(["asc", "desc"]),
});

export const FactTableQuerySchema = Schema.Struct({
  search: OptionalNullable(Schema.String),
  actorIds: OptionalNullable(Schema.Array(NarratorActorIdSchema)),
  startDate: OptionalNullable(Schema.String),
  endDate: OptionalNullable(Schema.String),
  eventTypes: OptionalNullable(Schema.Array(FactEventTypeSchema)),
  sourceIds: OptionalNullable(Schema.Array(Schema.String)),
  pageIndex: OptionalNullable(Schema.Number),
  pageSize: OptionalNullable(Schema.Number),
  sort: OptionalNullable(FactTableSortSchema),
});

export const FactTableRowSchema = Schema.Struct({
  factId: NarratorFactIdSchema,
  eventType: FactEventTypeSchema,
  occurredAt: Schema.String,
  observedAt: Schema.String,
  actorId: OptionalNullable(NarratorActorIdSchema),
  actorName: OptionalNullable(Schema.String),
  artifactId: NarratorArtifactIdSchema,
  artifactType: ArtifactRefSchema.fields.artifactType,
  artifactTitle: OptionalNullable(Schema.String),
  artifactUrl: OptionalNullable(Schema.String),
  sourceId: Schema.String,
  sourceType: NarratorSourceTypeSchema,
  sourceObjectType: Schema.String,
  sourceObjectId: Schema.String,
  sourceUrl: OptionalNullable(Schema.String),
  filesChanged: OptionalNullable(Schema.Number),
  linesAdded: OptionalNullable(Schema.Number),
  linesDeleted: OptionalNullable(Schema.Number),
});

export const FactTableFilterOptionsSchema = Schema.Struct({
  actors: Schema.Array(ActorRefSchema),
  eventTypes: Schema.Array(FactEventTypeSchema),
  sources: Schema.Array(SourceRefSchema),
});

export const FactTablePageSchema = Schema.Struct({
  rows: Schema.Array(FactTableRowSchema),
  totalRowCount: Schema.Number,
  pageIndex: Schema.Number,
  pageSize: Schema.Number,
  filterOptions: FactTableFilterOptionsSchema,
});

export const RelationSchema = Schema.Struct({
  kind: Schema.Literal("relation"),
  relationId: NarratorRelationIdSchema,
  relationType: Schema.Literals([
    "implements",
    "belongs_to",
    "mentions",
    "verifies",
    "requests_review",
    "same_thread",
  ]),
  fromId: Schema.String,
  toId: Schema.String,
  strength: Schema.Number,
  basedOn: NonEmptyStringArraySchema,
});

export const SignalSchema = Schema.Struct({
  kind: Schema.Literal("signal"),
  signalId: NarratorSignalIdSchema,
  signalType: Schema.Literals([
    "visible_activity",
    "review_wait",
    "blocked_verification",
    "branch_without_request",
    "large_change",
    "high_churn",
    "stale_thread",
    "unlinked_work",
    "ownership_gap",
  ]),
  label: Schema.String,
  strength: Schema.Number,
  basedOn: NonEmptyStringArraySchema,
  actorRefs: Schema.Array(NarratorActorIdSchema),
  artifactRefs: Schema.Array(NarratorArtifactIdSchema),
});

export const SignalSummarySchema = Schema.Struct({
  signalId: NarratorSignalIdSchema,
  signalType: SignalSchema.fields.signalType,
  label: Schema.String,
  strength: Schema.Number,
});

export const HypothesisSchema = Schema.Struct({
  kind: Schema.Literal("hypothesis"),
  hypothesisId: NarratorHypothesisIdSchema,
  claim: Schema.String,
  strength: Schema.Number,
  basedOn: NonEmptyStringArraySchema,
});

export const ActorDayCountsSchema = Schema.Struct({
  factsObserved: Schema.Number,
  changeRequestsTouched: Schema.Number,
  changesPushed: Schema.Number,
  reviewsSubmitted: Schema.Number,
  messagesAdded: Schema.Number,
  filesChanged: Schema.Number,
  linesAdded: Schema.Number,
  linesDeleted: Schema.Number,
});

export const ActorDayCellSchema = Schema.Struct({
  actorId: NarratorActorIdSchema,
  date: Schema.String,
  coverage: NarratorCoverageStateSchema,
  counts: ActorDayCountsSchema,
  signals: Schema.Array(SignalSummarySchema),
  sourceCoverage: Schema.Array(SourceRefSchema),
});

export const ActorDayMatrixSchema = Schema.Struct({
  actors: Schema.Array(ActorRefSchema),
  dates: Schema.Array(Schema.String),
  cells: Schema.Array(ActorDayCellSchema),
  sourceCoverage: Schema.Array(SourceRefSchema),
});

export const ActorDayDetailSchema = Schema.Struct({
  actor: ActorRefSchema,
  date: Schema.String,
  cell: ActorDayCellSchema,
  facts: Schema.Array(FactSchema),
  relations: Schema.Array(RelationSchema),
  signals: Schema.Array(SignalSchema),
  hypotheses: Schema.Array(HypothesisSchema),
});

export const ArtifactDetailSchema = Schema.Struct({
  artifact: ArtifactRefSchema,
  facts: Schema.Array(FactSchema),
  relations: Schema.Array(RelationSchema),
  signals: Schema.Array(SignalSchema),
  hypotheses: Schema.Array(HypothesisSchema),
});

export type NarratorSourceType = Schema.Schema.Type<typeof NarratorSourceTypeSchema>;
export type NarratorCoverageState = Schema.Schema.Type<typeof NarratorCoverageStateSchema>;
export type NarratorActorId = Schema.Schema.Type<typeof NarratorActorIdSchema>;
export type NarratorArtifactId = Schema.Schema.Type<typeof NarratorArtifactIdSchema>;
export type NarratorFactId = Schema.Schema.Type<typeof NarratorFactIdSchema>;
export type NarratorRelationId = Schema.Schema.Type<typeof NarratorRelationIdSchema>;
export type NarratorSignalId = Schema.Schema.Type<typeof NarratorSignalIdSchema>;
export type NarratorHypothesisId = Schema.Schema.Type<typeof NarratorHypothesisIdSchema>;
export type SourceRef = Schema.Schema.Type<typeof SourceRefSchema>;
export type SourceAlias = Schema.Schema.Type<typeof SourceAliasSchema>;
export type ActorRef = Schema.Schema.Type<typeof ActorRefSchema>;
export type ArtifactRef = Schema.Schema.Type<typeof ArtifactRefSchema>;
export type FactEventType = Schema.Schema.Type<typeof FactEventTypeSchema>;
export type RawSourceRef = Schema.Schema.Type<typeof RawSourceRefSchema>;
export type FactStats = Schema.Schema.Type<typeof FactStatsSchema>;
export type Fact = Schema.Schema.Type<typeof FactSchema>;
export type FactTableFilterOptions = Schema.Schema.Type<typeof FactTableFilterOptionsSchema>;
export type FactTablePage = Schema.Schema.Type<typeof FactTablePageSchema>;
export type FactTableQuery = Schema.Schema.Type<typeof FactTableQuerySchema>;
export type FactTableRow = Schema.Schema.Type<typeof FactTableRowSchema>;
export type FactTableSort = Schema.Schema.Type<typeof FactTableSortSchema>;
export type Relation = Schema.Schema.Type<typeof RelationSchema>;
export type Signal = Schema.Schema.Type<typeof SignalSchema>;
export type SignalSummary = Schema.Schema.Type<typeof SignalSummarySchema>;
export type Hypothesis = Schema.Schema.Type<typeof HypothesisSchema>;
export type ActorDayCounts = Schema.Schema.Type<typeof ActorDayCountsSchema>;
export type ActorDayCell = Schema.Schema.Type<typeof ActorDayCellSchema>;
export type ActorDayMatrix = Schema.Schema.Type<typeof ActorDayMatrixSchema>;
export type ActorDayDetail = Schema.Schema.Type<typeof ActorDayDetailSchema>;
export type ArtifactDetail = Schema.Schema.Type<typeof ArtifactDetailSchema>;
