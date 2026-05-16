import type {
  ActorDayCell,
  ActorDayCounts,
  ActorDayDetail,
  ActorDayMatrix,
  ActorRef,
  ArtifactDetail,
  ArtifactRef,
  Fact,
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
