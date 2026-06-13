import { NarratorRpc, NarratorRpcError } from "@theseus.run/core/Narrator";
import { Effect, Match } from "effect";
import type { NarratorError } from "./errors.ts";
import { NarratorService } from "./service.ts";

const toRpcError = (error: NarratorError): NarratorRpcError =>
  Match.value(error).pipe(
    Match.tag(
      "NarratorProviderFailed",
      ({ reason }) => new NarratorRpcError({ code: "PROVIDER_FAILED", message: reason }),
    ),
    Match.tag(
      "NarratorNotFound",
      ({ id, kind }) =>
        new NarratorRpcError({ code: "NOT_FOUND", message: `Narrator ${kind} ${id} not found` }),
    ),
    Match.exhaustive,
  );

export const NarratorHandlersLive = NarratorRpc.toLayer({
  listNarratorActors: () =>
    Effect.gen(function* () {
      const narrator = yield* NarratorService;
      return yield* narrator.listActors.pipe(Effect.mapError(toRpcError));
    }),

  getNarratorActorDayMatrix: (query) =>
    Effect.gen(function* () {
      const narrator = yield* NarratorService;
      return yield* narrator.getActorDayMatrix(query).pipe(Effect.mapError(toRpcError));
    }),

  listNarratorFacts: (query) =>
    Effect.gen(function* () {
      const narrator = yield* NarratorService;
      return yield* narrator.listFacts(query).pipe(Effect.mapError(toRpcError));
    }),

  getNarratorActorDayDetail: ({ actorId, date }) =>
    Effect.gen(function* () {
      const narrator = yield* NarratorService;
      return yield* narrator.getActorDayDetail({ actorId, date }).pipe(Effect.mapError(toRpcError));
    }),

  getNarratorArtifactDetail: ({ artifactId }) =>
    Effect.gen(function* () {
      const narrator = yield* NarratorService;
      return yield* narrator.getArtifactDetail({ artifactId }).pipe(Effect.mapError(toRpcError));
    }),
});
