import type {
  ActorRef,
  ArtifactRef,
  Fact,
  Hypothesis,
  NarratorActorId,
  NarratorCoverageState,
  Relation,
  Signal,
  SourceRef,
} from "@theseus.run/core/Narrator";
import { Context, type Effect } from "effect";
import type { NarratorProviderFailed } from "./errors.ts";

export interface ActorDayCoverage {
  readonly actorId: NarratorActorId;
  readonly date: string;
  readonly coverage: NarratorCoverageState;
  readonly sourceCoverage: ReadonlyArray<SourceRef>;
}

export interface NarratorSourceSnapshot {
  readonly actors: ReadonlyArray<ActorRef>;
  readonly artifacts: ReadonlyArray<ArtifactRef>;
  readonly facts: ReadonlyArray<Fact>;
  readonly relations: ReadonlyArray<Relation>;
  readonly signals: ReadonlyArray<Signal>;
  readonly hypotheses: ReadonlyArray<Hypothesis>;
  readonly dates: ReadonlyArray<string>;
  readonly sourceCoverage: ReadonlyArray<SourceRef>;
  readonly coverage: ReadonlyArray<ActorDayCoverage>;
}

export interface NarratorSourceProviderService {
  readonly getSnapshot: Effect.Effect<NarratorSourceSnapshot, NarratorProviderFailed>;
}

export class NarratorSourceProvider extends Context.Service<
  NarratorSourceProvider,
  NarratorSourceProviderService
>()("NarratorSourceProvider") {}
