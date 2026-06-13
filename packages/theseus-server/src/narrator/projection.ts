import type {
  ActorDayCell,
  ActorDayCounts,
  ActorDayDetail,
  ActorDayMatrix,
  ActorRef,
  ArtifactDetail,
  ArtifactRef,
  Fact,
  FactEventType,
  FactTablePage,
  FactTableQuery,
  FactTableRow,
  FactTableSort,
  NarratorActorId,
  NarratorArtifactId,
  NarratorCoverageState,
  Signal,
  SignalSummary,
  SourceRef,
} from "@theseus.run/core/Narrator";
import type { NarratorSourceSnapshot } from "./provider.ts";

export interface ActorDayMatrixQuery {
  readonly actorIds?: ReadonlyArray<NarratorActorId> | null | undefined;
  readonly startDate?: string | null | undefined;
  readonly endDate?: string | null | undefined;
}

interface NormalizedFactTableQuery {
  readonly search: string | null;
  readonly actorIds: ReadonlySet<NarratorActorId> | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly eventTypes: ReadonlySet<FactEventType> | null;
  readonly sourceIds: ReadonlySet<string> | null;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly sort: FactTableSort;
}

const defaultFactTableSort = {
  field: "occurredAt",
  direction: "desc",
} satisfies FactTableSort;

const maxFactTablePageSize = 100;
const defaultFactTablePageSize = 50;

const factDate = (fact: Fact): string => fact.occurredAt.slice(0, 10);

const sourceKey = (source: SourceRef): string => `${source.sourceType}:${source.sourceId}`;

const uniqueSources = (sources: ReadonlyArray<SourceRef>): ReadonlyArray<SourceRef> => {
  const seen = new Set<string>();
  const unique: Array<SourceRef> = [];
  for (const source of sources) {
    const key = sourceKey(source);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(source);
  }
  return unique;
};

const normalizedPositiveInteger = (value: number | null | undefined, fallback: number): number => {
  if (value === undefined || value === null || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
};

const normalizedPageSize = (value: number | null | undefined): number => {
  const pageSize = normalizedPositiveInteger(value, defaultFactTablePageSize);
  if (pageSize === 0) return defaultFactTablePageSize;
  return Math.min(pageSize, maxFactTablePageSize);
};

const normalizedPageIndexForTotal = (
  totalRowCount: number,
  pageSize: number,
  requestedPageIndex: number,
): number => {
  if (totalRowCount === 0) return 0;
  return Math.min(requestedPageIndex, Math.ceil(totalRowCount / pageSize) - 1);
};

const normalizedSearch = (value: string | null | undefined): string | null => {
  if (value === undefined || value === null) return null;
  const search = value.trim().toLocaleLowerCase();
  return search.length === 0 ? null : search;
};

const normalizedSet = <A>(values: ReadonlyArray<A> | null | undefined): ReadonlySet<A> | null => {
  if (values === undefined || values === null || values.length === 0) return null;
  return new Set(values);
};

const normalizeFactTableQuery = (query: FactTableQuery): NormalizedFactTableQuery => ({
  search: normalizedSearch(query.search),
  actorIds: normalizedSet(query.actorIds),
  startDate: query.startDate ?? null,
  endDate: query.endDate ?? null,
  eventTypes: normalizedSet(query.eventTypes),
  sourceIds: normalizedSet(query.sourceIds),
  pageIndex: normalizedPositiveInteger(query.pageIndex, 0),
  pageSize: normalizedPageSize(query.pageSize),
  sort: query.sort ?? defaultFactTableSort,
});

const textMatches = (search: string, values: ReadonlyArray<string | null | undefined>): boolean =>
  values.some((value) => value?.toLocaleLowerCase().includes(search) ?? false);

const selectedDates = (
  dates: ReadonlyArray<string>,
  query: ActorDayMatrixQuery,
): ReadonlyArray<string> =>
  dates.filter((date) => {
    if (query.startDate !== undefined && query.startDate !== null && date < query.startDate) {
      return false;
    }
    if (query.endDate !== undefined && query.endDate !== null && date > query.endDate) {
      return false;
    }
    return true;
  });

const selectedActors = (
  actors: ReadonlyArray<ActorRef>,
  query: ActorDayMatrixQuery,
): ReadonlyArray<ActorRef> => {
  if (query.actorIds === undefined || query.actorIds === null) return actors;
  const selected = new Set<NarratorActorId>(query.actorIds);
  return actors.filter((actor) => selected.has(actor.actorId));
};

const artifactById = (
  artifacts: ReadonlyArray<ArtifactRef>,
): ReadonlyMap<NarratorArtifactId, ArtifactRef> =>
  new Map(artifacts.map((artifact) => [artifact.artifactId, artifact]));

const actorById = (actors: ReadonlyArray<ActorRef>): ReadonlyMap<NarratorActorId, ActorRef> =>
  new Map(actors.map((actor) => [actor.actorId, actor]));

const eventTypeOptions = (facts: ReadonlyArray<Fact>): ReadonlyArray<FactEventType> =>
  [...new Set(facts.map((fact) => fact.eventType))].sort();

const sourceOptions = (snapshot: NarratorSourceSnapshot): ReadonlyArray<SourceRef> => {
  const sources = uniqueSources(snapshot.facts.map((fact) => fact.source));
  if (sources.length === 0) return snapshot.sourceCoverage;
  return [...sources].sort((left, right) => sourceKey(left).localeCompare(sourceKey(right)));
};

const toFactTableRow = (
  fact: Fact,
  actors: ReadonlyMap<NarratorActorId, ActorRef>,
  artifacts: ReadonlyMap<NarratorArtifactId, ArtifactRef>,
): FactTableRow => {
  const artifact = artifacts.get(fact.artifactId);
  if (artifact === undefined) {
    throw new Error(`Narrator fact ${fact.factId} references missing artifact ${fact.artifactId}`);
  }
  const actor =
    fact.actorId === null || fact.actorId === undefined ? undefined : actors.get(fact.actorId);
  return {
    factId: fact.factId,
    eventType: fact.eventType,
    occurredAt: fact.occurredAt,
    observedAt: fact.observedAt,
    actorId: fact.actorId ?? null,
    actorName: actor?.displayName ?? null,
    artifactId: fact.artifactId,
    artifactType: artifact.artifactType,
    artifactTitle: artifact.title ?? null,
    artifactUrl: artifact.url ?? null,
    sourceId: fact.source.sourceId,
    sourceType: fact.source.sourceType,
    sourceObjectType: fact.rawRef.sourceObjectType,
    sourceObjectId: fact.rawRef.sourceObjectId,
    sourceUrl: fact.rawRef.url ?? null,
    filesChanged: fact.stats?.filesChanged ?? null,
    linesAdded: fact.stats?.linesAdded ?? null,
    linesDeleted: fact.stats?.linesDeleted ?? null,
  };
};

const rowMatchesQuery = (row: FactTableRow, query: NormalizedFactTableQuery): boolean => {
  if (query.actorIds !== null) {
    if (row.actorId == null || !query.actorIds.has(row.actorId)) return false;
  }
  const occurredDate = row.occurredAt.slice(0, 10);
  if (query.startDate !== null && occurredDate < query.startDate) return false;
  if (query.endDate !== null && occurredDate > query.endDate) return false;
  if (query.eventTypes !== null && !query.eventTypes.has(row.eventType)) return false;
  if (query.sourceIds !== null && !query.sourceIds.has(row.sourceId)) return false;
  if (query.search !== null) {
    return textMatches(query.search, [
      row.actorName,
      row.artifactTitle,
      row.artifactId,
      row.eventType,
      row.factId,
      row.sourceId,
      row.sourceObjectType,
      row.sourceObjectId,
    ]);
  }
  return true;
};

const comparableRowValue = (row: FactTableRow, sort: FactTableSort): string => {
  switch (sort.field) {
    case "occurredAt":
      return row.occurredAt;
    case "observedAt":
      return row.observedAt;
    case "actor":
      return row.actorName ?? "";
    case "eventType":
      return row.eventType;
    case "artifact":
      return row.artifactTitle ?? row.artifactId;
    case "source":
      return `${row.sourceType}:${row.sourceId}`;
    default: {
      const exhaustive: never = sort.field;
      return exhaustive;
    }
  }
};

const compareRows =
  (sort: FactTableSort) =>
  (left: FactTableRow, right: FactTableRow): number => {
    const direction = sort.direction === "asc" ? 1 : -1;
    const primary = comparableRowValue(left, sort).localeCompare(comparableRowValue(right, sort));
    if (primary !== 0) return primary * direction;
    return left.factId.localeCompare(right.factId);
  };

const factsForActorDay = (
  facts: ReadonlyArray<Fact>,
  actorId: NarratorActorId,
  date: string,
): ReadonlyArray<Fact> =>
  facts.filter((fact) => fact.actorId === actorId && factDate(fact) === date);

const countFacts = (
  facts: ReadonlyArray<Fact>,
  artifacts: ReadonlyMap<NarratorArtifactId, ArtifactRef>,
): ActorDayCounts => {
  let changesPushed = 0;
  let reviewsSubmitted = 0;
  let messagesAdded = 0;
  let filesChanged = 0;
  let linesAdded = 0;
  let linesDeleted = 0;
  const touchedChangeRequests = new Set<NarratorArtifactId>();

  for (const fact of facts) {
    const artifact = artifacts.get(fact.artifactId);
    if (artifact?.artifactType === "change_request") touchedChangeRequests.add(artifact.artifactId);
    if (artifact?.artifactType === "change") changesPushed += 1;
    if (fact.eventType === "reviewed") reviewsSubmitted += 1;
    if (fact.eventType === "commented") messagesAdded += 1;
    if (fact.stats !== undefined && fact.stats !== null) {
      filesChanged += fact.stats.filesChanged;
      linesAdded += fact.stats.linesAdded;
      linesDeleted += fact.stats.linesDeleted;
    }
  }

  return {
    factsObserved: facts.length,
    changeRequestsTouched: touchedChangeRequests.size,
    changesPushed,
    reviewsSubmitted,
    messagesAdded,
    filesChanged,
    linesAdded,
    linesDeleted,
  };
};

const signalsForActorDay = (
  signals: ReadonlyArray<Signal>,
  allFacts: ReadonlyArray<Fact>,
  actorFacts: ReadonlyArray<Fact>,
  actorId: NarratorActorId,
  date: string,
): ReadonlyArray<Signal> => {
  const actorFactIds = new Set<string>(actorFacts.map((fact) => fact.factId));
  const dayFactIds = new Set<string>(
    allFacts.filter((fact) => factDate(fact) === date).map((fact) => fact.factId),
  );
  return signals.filter(
    (signal) =>
      signal.basedOn.some((evidenceId) => actorFactIds.has(evidenceId)) ||
      (signal.actorRefs.includes(actorId) &&
        signal.basedOn.some((evidenceId) => dayFactIds.has(evidenceId))),
  );
};

const summarizeSignal = (signal: Signal): SignalSummary => ({
  signalId: signal.signalId,
  signalType: signal.signalType,
  label: signal.label,
  strength: signal.strength,
});

const coverageForCell = (
  snapshot: NarratorSourceSnapshot,
  actorId: NarratorActorId,
  date: string,
  facts: ReadonlyArray<Fact>,
): Pick<ActorDayCell, "coverage" | "sourceCoverage"> => {
  const configured = snapshot.coverage.find(
    (coverage) => coverage.actorId === actorId && coverage.date === date,
  );
  if (configured !== undefined) {
    return {
      coverage: configured.coverage,
      sourceCoverage: configured.sourceCoverage,
    };
  }

  const factSources = uniqueSources(facts.map((fact) => fact.source));
  if (factSources.length > 0) {
    return {
      coverage: "observed",
      sourceCoverage: factSources,
    };
  }

  return {
    coverage: "no_visible_activity" satisfies NarratorCoverageState,
    sourceCoverage: snapshot.sourceCoverage,
  };
};

export const projectActorDayCell = (
  snapshot: NarratorSourceSnapshot,
  actorId: NarratorActorId,
  date: string,
): ActorDayCell => {
  const artifacts = artifactById(snapshot.artifacts);
  const facts = factsForActorDay(snapshot.facts, actorId, date);
  const signals = signalsForActorDay(snapshot.signals, snapshot.facts, facts, actorId, date).map(
    summarizeSignal,
  );
  const coverage = coverageForCell(snapshot, actorId, date, facts);
  return {
    actorId,
    date,
    coverage: coverage.coverage,
    counts: countFacts(facts, artifacts),
    signals,
    sourceCoverage: coverage.sourceCoverage,
  };
};

export const projectActorDayMatrix = (
  snapshot: NarratorSourceSnapshot,
  query: ActorDayMatrixQuery,
): ActorDayMatrix => {
  const actors = selectedActors(snapshot.actors, query);
  const dates = selectedDates(snapshot.dates, query);
  const cells = actors.flatMap((actor) =>
    dates.map((date) => projectActorDayCell(snapshot, actor.actorId, date)),
  );

  return {
    actors,
    dates,
    cells,
    sourceCoverage: snapshot.sourceCoverage,
  };
};

export const projectFactTablePage = (
  snapshot: NarratorSourceSnapshot,
  query: FactTableQuery,
): FactTablePage => {
  const normalized = normalizeFactTableQuery(query);
  const actors = actorById(snapshot.actors);
  const artifacts = artifactById(snapshot.artifacts);
  const filteredRows = snapshot.facts
    .map((fact) => toFactTableRow(fact, actors, artifacts))
    .filter((row) => rowMatchesQuery(row, normalized))
    .sort(compareRows(normalized.sort));
  const pageIndex = normalizedPageIndexForTotal(
    filteredRows.length,
    normalized.pageSize,
    normalized.pageIndex,
  );
  const start = pageIndex * normalized.pageSize;
  const rows = filteredRows.slice(start, start + normalized.pageSize);

  return {
    rows,
    totalRowCount: filteredRows.length,
    pageIndex,
    pageSize: normalized.pageSize,
    filterOptions: {
      actors: snapshot.actors,
      eventTypes: eventTypeOptions(snapshot.facts),
      sources: sourceOptions(snapshot),
    },
  };
};

export const findActor = (
  snapshot: NarratorSourceSnapshot,
  actorId: NarratorActorId,
): ActorRef | undefined => snapshot.actors.find((actor) => actor.actorId === actorId);

export const findArtifact = (
  snapshot: NarratorSourceSnapshot,
  artifactId: NarratorArtifactId,
): ArtifactRef | undefined =>
  snapshot.artifacts.find((artifact) => artifact.artifactId === artifactId);

export const projectActorDayDetail = (
  snapshot: NarratorSourceSnapshot,
  actor: ActorRef,
  date: string,
): ActorDayDetail => {
  const cell = projectActorDayCell(snapshot, actor.actorId, date);
  const actorFacts = factsForActorDay(snapshot.facts, actor.actorId, date);
  const signals = signalsForActorDay(
    snapshot.signals,
    snapshot.facts,
    actorFacts,
    actor.actorId,
    date,
  );
  const signalIds = new Set<string>(signals.map((signal) => signal.signalId));
  const signalEvidenceIds = new Set(signals.flatMap((signal) => signal.basedOn));
  const facts = snapshot.facts.filter(
    (fact) => actorFacts.includes(fact) || signalEvidenceIds.has(fact.factId),
  );
  const factIds = new Set<string>(facts.map((fact) => fact.factId));
  const relations = snapshot.relations.filter((relation) =>
    relation.basedOn.some((evidenceId) => factIds.has(evidenceId)),
  );
  const hypotheses = snapshot.hypotheses.filter((hypothesis) =>
    hypothesis.basedOn.some((evidenceId) => factIds.has(evidenceId) || signalIds.has(evidenceId)),
  );

  return {
    actor,
    date,
    cell,
    facts,
    relations,
    signals,
    hypotheses,
  };
};

export const projectArtifactDetail = (
  snapshot: NarratorSourceSnapshot,
  artifact: ArtifactRef,
): ArtifactDetail => {
  const facts = snapshot.facts.filter((fact) => fact.artifactId === artifact.artifactId);
  const factIds = new Set<string>(facts.map((fact) => fact.factId));
  const relations = snapshot.relations.filter(
    (relation) =>
      relation.fromId === artifact.artifactId ||
      relation.toId === artifact.artifactId ||
      relation.basedOn.some((evidenceId) => factIds.has(evidenceId)),
  );
  const signals = snapshot.signals.filter((signal) =>
    signal.artifactRefs.includes(artifact.artifactId),
  );
  const signalIds = new Set<string>(signals.map((signal) => signal.signalId));
  const hypotheses = snapshot.hypotheses.filter((hypothesis) =>
    hypothesis.basedOn.some((evidenceId) => factIds.has(evidenceId) || signalIds.has(evidenceId)),
  );

  return {
    artifact,
    facts,
    relations,
    signals,
    hypotheses,
  };
};
