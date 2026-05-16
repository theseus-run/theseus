import { Data } from "effect";

export class NarratorProviderFailed extends Data.TaggedError("NarratorProviderFailed")<{
  readonly reason: string;
}> {}

export class NarratorNotFound extends Data.TaggedError("NarratorNotFound")<{
  readonly kind: "actor" | "artifact" | "cell";
  readonly id: string;
}> {}

export type NarratorError = NarratorProviderFailed | NarratorNotFound;
