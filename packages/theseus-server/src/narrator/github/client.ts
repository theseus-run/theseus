import { Context, type Effect } from "effect";
import type { NarratorProviderFailed } from "../errors.ts";
import type { GitHubClientSnapshot } from "./types.ts";

export interface GitHubClientService {
  readonly getSnapshots: Effect.Effect<ReadonlyArray<GitHubClientSnapshot>, NarratorProviderFailed>;
}

export class GitHubClient extends Context.Service<GitHubClient, GitHubClientService>()(
  "GitHubClient",
) {}
