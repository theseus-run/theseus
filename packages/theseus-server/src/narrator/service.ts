import type {
  ActorDayDetail,
  ActorDayMatrix,
  ActorRef,
  ArtifactDetail,
  FactTablePage,
  FactTableQuery,
  NarratorActorId,
  NarratorArtifactId,
} from "@theseus.run/core/Narrator";
import { Context, Effect, Layer } from "effect";
import { type NarratorError, NarratorNotFound } from "./errors.ts";
import {
  type ActorDayMatrixQuery,
  findActor,
  findArtifact,
  projectActorDayDetail,
  projectActorDayMatrix,
  projectArtifactDetail,
  projectFactTablePage,
} from "./projection.ts";
import { NarratorSourceProvider } from "./provider.ts";

export interface NarratorServiceShape {
  readonly listActors: Effect.Effect<ReadonlyArray<ActorRef>, NarratorError>;
  readonly getActorDayMatrix: (
    query: ActorDayMatrixQuery,
  ) => Effect.Effect<ActorDayMatrix, NarratorError>;
  readonly getActorDayDetail: (input: {
    readonly actorId: NarratorActorId;
    readonly date: string;
  }) => Effect.Effect<ActorDayDetail, NarratorError>;
  readonly getArtifactDetail: (input: {
    readonly artifactId: NarratorArtifactId;
  }) => Effect.Effect<ArtifactDetail, NarratorError>;
  readonly listFacts: (query: FactTableQuery) => Effect.Effect<FactTablePage, NarratorError>;
}

export class NarratorService extends Context.Service<NarratorService, NarratorServiceShape>()(
  "NarratorService",
) {}

export const NarratorServiceLive = Layer.effect(NarratorService)(
  Effect.gen(function* () {
    const provider = yield* NarratorSourceProvider;

    return NarratorService.of({
      listActors: provider.getSnapshot.pipe(Effect.map((snapshot) => snapshot.actors)),

      getActorDayMatrix: (query) =>
        provider.getSnapshot.pipe(Effect.map((snapshot) => projectActorDayMatrix(snapshot, query))),

      listFacts: (query) =>
        provider.getSnapshot.pipe(Effect.map((snapshot) => projectFactTablePage(snapshot, query))),

      getActorDayDetail: ({ actorId, date }) =>
        provider.getSnapshot.pipe(
          Effect.flatMap((snapshot) => {
            const actor = findActor(snapshot, actorId);
            if (actor === undefined) {
              return Effect.fail(new NarratorNotFound({ kind: "actor", id: actorId }));
            }
            return Effect.succeed(projectActorDayDetail(snapshot, actor, date));
          }),
        ),

      getArtifactDetail: ({ artifactId }) =>
        provider.getSnapshot.pipe(
          Effect.flatMap((snapshot) => {
            const artifact = findArtifact(snapshot, artifactId);
            if (artifact === undefined) {
              return Effect.fail(new NarratorNotFound({ kind: "artifact", id: artifactId }));
            }
            return Effect.succeed(projectArtifactDetail(snapshot, artifact));
          }),
        ),
    });
  }),
);
