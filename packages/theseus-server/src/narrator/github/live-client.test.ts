import { describe, expect, test } from "bun:test";
import { Effect, Layer, Option, Redacted } from "effect";
import * as Headers from "effect/unstable/http/Headers";
import * as HttpClient from "effect/unstable/http/HttpClient";
import type * as HttpClientRequest from "effect/unstable/http/HttpClientRequest";
import * as HttpClientResponse from "effect/unstable/http/HttpClientResponse";
import { NarratorService, NarratorServiceLive } from "../service.ts";
import { GitHubClient } from "./client.ts";
import { GitHubLiveConfig } from "./config.ts";
import { LiveGitHubClientLayer } from "./live-client.ts";
import { GitHubNarratorSourceProviderLive } from "./provider.ts";

const user = {
  login: "mara-ui",
  html_url: "https://github.test/mara-ui",
};

const prDetail = {
  number: 12,
  title: "Tighten matrix density",
  html_url: "https://github.test/acme/dashboard/pull/12",
  state: "open",
  user,
  created_at: "2026-05-12T09:00:00.000Z",
  updated_at: "2026-05-12T10:30:00.000Z",
  merged_at: null,
  merged_by: null,
  additions: 180,
  deletions: 20,
  changed_files: 4,
  head: { sha: "head-sha" },
};

const commit = {
  sha: "commit-sha",
  html_url: "https://github.test/acme/dashboard/commit/commit-sha",
  commit: {
    message: "tighten matrix density",
    author: { date: "2026-05-12T10:00:00.000Z" },
  },
  author: user,
};

const checkRuns = {
  check_runs: [
    {
      id: 91,
      name: "ci",
      html_url: "https://github.test/acme/dashboard/actions/runs/91",
      head_sha: "head-sha",
      status: "completed",
      conclusion: "failure",
      completed_at: "2026-05-12T10:15:00.000Z",
    },
  ],
};

const baseConfig = GitHubLiveConfig.of({
  token: Redacted.make("secret-token"),
  apiUrl: "https://api.github.test",
  webUrl: "https://github.test",
  apiVersion: "2026-03-10",
  windowDays: 900,
  maxPrsPerRepo: 10,
  requestConcurrency: 2,
  repos: [{ sourceId: "github:acme/dashboard", owner: "acme", repo: "dashboard" }],
  actors: [
    {
      actorId: "actor:mara",
      displayName: "Mara",
      githubLogin: "mara-ui",
      identityStrength: "explicit",
    },
  ],
});

const bodyFor = (
  url: string,
): { readonly body: unknown; readonly headers?: Readonly<Record<string, string>> } => {
  const parsed = new URL(url);
  if (
    parsed.pathname === "/repos/acme/dashboard/pulls" &&
    parsed.searchParams.get("page") === "2"
  ) {
    return { body: [{ number: 99, updated_at: "2020-01-01T00:00:00.000Z" }] };
  }
  if (parsed.pathname === "/repos/acme/dashboard/pulls") {
    return {
      body: [{ number: 12, updated_at: "2026-05-12T10:30:00.000Z" }],
      headers: {
        link: '<https://api.github.test/repos/acme/dashboard/pulls?state=all&sort=updated&direction=desc&per_page=100&page=2>; rel="next"',
      },
    };
  }
  if (parsed.pathname === "/repos/acme/dashboard/pulls/12") return { body: prDetail };
  if (parsed.pathname === "/repos/acme/dashboard/pulls/12/commits") return { body: [commit] };
  if (parsed.pathname === "/repos/acme/dashboard/pulls/12/reviews") return { body: [] };
  if (parsed.pathname === "/repos/acme/dashboard/issues/12/comments") return { body: [] };
  if (parsed.pathname === "/repos/acme/dashboard/pulls/12/comments") return { body: [] };
  if (parsed.pathname === "/repos/acme/dashboard/commits/head-sha/check-runs") {
    return { body: checkRuns };
  }
  throw new Error(`Unexpected GitHub URL ${url}`);
};

const makeHttpLayer = (requests: Array<HttpClientRequest.HttpClientRequest>, status = 200) =>
  Layer.succeed(HttpClient.HttpClient)(
    HttpClient.make((request) => {
      requests.push(request);
      const response = bodyFor(request.url);
      return Effect.succeed(
        HttpClientResponse.fromWeb(
          request,
          new Response(
            JSON.stringify(response.body),
            response.headers === undefined
              ? { status }
              : {
                  status,
                  headers: response.headers,
                },
          ),
        ),
      );
    }),
  );

const getHeader = (request: HttpClientRequest.HttpClientRequest, key: string): string | undefined =>
  Option.getOrUndefined(Headers.get(request.headers, key));

describe("LiveGitHubClientLayer", () => {
  test("fetches paginated PR evidence with required GitHub headers", async () => {
    const requests: Array<HttpClientRequest.HttpClientRequest> = [];
    const snapshots = await Effect.runPromise(
      Effect.gen(function* () {
        const client = yield* GitHubClient;
        return yield* client.getSnapshots;
      }).pipe(
        Effect.provide(
          Layer.provide(
            LiveGitHubClientLayer,
            Layer.mergeAll(Layer.succeed(GitHubLiveConfig)(baseConfig), makeHttpLayer(requests)),
          ),
        ),
      ),
    );

    expect(requests.length).toBe(8);
    expect(requests.some((request) => request.url.includes("page=2"))).toBe(true);
    const firstRequest = requests[0];
    if (firstRequest === undefined) {
      throw new Error("Expected at least one GitHub request");
    }
    expect(getHeader(firstRequest, "authorization")).toBe("Bearer secret-token");
    expect(getHeader(firstRequest, "x-github-api-version")).toBe("2026-03-10");
    expect(getHeader(firstRequest, "user-agent")).toBe("theseus-narrator");
    expect(snapshots[0]?.source.sourceId).toBe("github:acme/dashboard");
    expect(snapshots[0]?.pullRequests).toHaveLength(1);
    expect(snapshots[0]?.pullRequests[0]?.checkRuns[0]?.conclusion).toBe("failure");
  });

  test("drives NarratorService without exposing GitHub payloads to the projection", async () => {
    const requests: Array<HttpClientRequest.HttpClientRequest> = [];
    const ProviderLive = Layer.provide(
      GitHubNarratorSourceProviderLive,
      Layer.provide(
        LiveGitHubClientLayer,
        Layer.mergeAll(Layer.succeed(GitHubLiveConfig)(baseConfig), makeHttpLayer(requests)),
      ),
    );

    const matrix = await Effect.runPromise(
      Effect.gen(function* () {
        const narrator = yield* NarratorService;
        return yield* narrator.getActorDayMatrix({});
      }).pipe(Effect.provide(Layer.provide(NarratorServiceLive, ProviderLive))),
    );

    expect(matrix.sourceCoverage).toEqual([
      { sourceId: "github:acme/dashboard", sourceType: "github" },
    ]);
    expect(matrix.actors.map((actor) => actor.displayName)).toEqual(["Mara"]);
    expect(matrix.cells.some((cell) => cell.counts.changeRequestsTouched === 1)).toBe(true);
    expect(
      matrix.cells.some((cell) =>
        cell.signals.some((signal) => signal.signalType === "large_change"),
      ),
    ).toBe(true);
  });

  test("maps GitHub HTTP failures to provider failures", async () => {
    const requests: Array<HttpClientRequest.HttpClientRequest> = [];
    const http = Layer.succeed(HttpClient.HttpClient)(
      HttpClient.make((request) => {
        requests.push(request);
        return Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response("rate limited", {
              status: 429,
              headers: { "retry-after": "60" },
            }),
          ),
        );
      }),
    );

    const failure = await Effect.runPromise(
      Effect.gen(function* () {
        const client = yield* GitHubClient;
        return yield* client.getSnapshots.pipe(Effect.flip);
      }).pipe(
        Effect.provide(
          Layer.provide(
            LiveGitHubClientLayer,
            Layer.mergeAll(Layer.succeed(GitHubLiveConfig)(baseConfig), http),
          ),
        ),
      ),
    );

    expect(requests).toHaveLength(1);
    expect(failure).toMatchObject({ _tag: "NarratorProviderFailed" });
    expect(failure.reason).toContain("HTTP 429");
    expect(failure.reason).toContain("retry-after=60");
  });

  test("marks a forbidden configured repo as source unavailable", async () => {
    const http = Layer.succeed(HttpClient.HttpClient)(
      HttpClient.make((request) =>
        Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response("not found", {
              status: 404,
            }),
          ),
        ),
      ),
    );

    const snapshots = await Effect.runPromise(
      Effect.gen(function* () {
        const client = yield* GitHubClient;
        return yield* client.getSnapshots;
      }).pipe(
        Effect.provide(
          Layer.provide(
            LiveGitHubClientLayer,
            Layer.mergeAll(Layer.succeed(GitHubLiveConfig)(baseConfig), http),
          ),
        ),
      ),
    );

    expect(snapshots[0]?.pullRequests).toEqual([]);
    expect(snapshots[0]?.coverage.every((entry) => entry.coverage === "source_unavailable")).toBe(
      true,
    );
  });
});
