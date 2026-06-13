import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/unstable/rpc";
import {
  ActorDayDetailSchema,
  ActorDayMatrixSchema,
  ActorRefSchema,
  ArtifactDetailSchema,
  FactTablePageSchema,
  FactTableQuerySchema,
  NarratorActorIdSchema,
  NarratorArtifactIdSchema,
} from "./schemas.ts";

const OptionalNullable = <S extends Schema.Top>(schema: S) =>
  Schema.optional(Schema.NullOr(schema));

export class NarratorRpcError extends Schema.TaggedErrorClass<NarratorRpcError>()(
  "NarratorRpcError",
  {
    code: Schema.String,
    message: Schema.String,
  },
) {}

export const ListNarratorActors = Rpc.make("listNarratorActors", {
  payload: Schema.Void,
  success: Schema.Array(ActorRefSchema),
  error: NarratorRpcError,
});

export const GetNarratorActorDayMatrix = Rpc.make("getNarratorActorDayMatrix", {
  payload: Schema.Struct({
    actorIds: OptionalNullable(Schema.Array(NarratorActorIdSchema)),
    startDate: OptionalNullable(Schema.String),
    endDate: OptionalNullable(Schema.String),
  }),
  success: ActorDayMatrixSchema,
  error: NarratorRpcError,
});

export const GetNarratorActorDayDetail = Rpc.make("getNarratorActorDayDetail", {
  payload: Schema.Struct({
    actorId: NarratorActorIdSchema,
    date: Schema.String,
  }),
  success: ActorDayDetailSchema,
  error: NarratorRpcError,
});

export const GetNarratorArtifactDetail = Rpc.make("getNarratorArtifactDetail", {
  payload: Schema.Struct({
    artifactId: NarratorArtifactIdSchema,
  }),
  success: ArtifactDetailSchema,
  error: NarratorRpcError,
});

export const ListNarratorFacts = Rpc.make("listNarratorFacts", {
  payload: FactTableQuerySchema,
  success: FactTablePageSchema,
  error: NarratorRpcError,
});

export const NarratorRpc = RpcGroup.make(
  ListNarratorActors,
  GetNarratorActorDayMatrix,
  GetNarratorActorDayDetail,
  GetNarratorArtifactDetail,
  ListNarratorFacts,
);
