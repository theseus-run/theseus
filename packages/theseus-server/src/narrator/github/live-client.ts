import { Clock, Effect, Layer, Option, Redacted, Schema } from "effect";
import * as Headers from "effect/unstable/http/Headers";
import * as HttpClient from "effect/unstable/http/HttpClient";
import * as HttpClientRequest from "effect/unstable/http/HttpClientRequest";
import { NarratorProviderFailed } from "../errors.ts";
import { GitHubClient } from "./client.ts";
import { GitHubLiveConfig, GitHubLiveConfigLive, type GitHubRepoConfig } from "./config.ts";
import { isGitHubRepoUnavailable, mapGitHubHttpFailure } from "./http-errors.ts";
import { nextLink } from "./pagination.ts";
import {
  type GitHubRestCheckRun,
  type GitHubRestCheckRunsResponse,
  GitHubRestCheckRunsResponseSchema,
  type GitHubRestComment,
  GitHubRestCommentsSchema,
  type GitHubRestCommit,
  GitHubRestCommitsSchema,
  type GitHubRestPullRequest,
  type GitHubRestPullRequestListItem,
  GitHubRestPullRequestListSchema,
  GitHubRestPullRequestSchema,
  type GitHubRestReview,
  GitHubRestReviewsSchema,
  type GitHubRestUser,
} from "./rest-schemas.ts";
import type {
  GitHubCheckRun,
  GitHubClientSnapshot,
  GitHubPullRequest,
  GitHubPullRequestComment,
  GitHubPullRequestCommit,
  GitHubPullRequestReview,
  GitHubUser,
} from "./types.ts";

const dayMs = 24 * 60 * 60 * 1000;

type HttpClientService = (typeof HttpClient.HttpClient)["Service"];
type GitHubConfigService = (typeof GitHubLiveConfig)["Service"];
type JsonSchema<A> = Schema.Decoder<A>;

const header = (headers: Headers.Headers, key: string): string | undefined =>
  Option.getOrUndefined(Headers.get(headers, key));

const pathSegment = (value: string): string => encodeURIComponent(value);

const buildUrl = (
  baseUrl: string,
  path: string,
  query: Readonly<Record<string, string | number>>,
): string => {
  const url = new URL(path, `${baseUrl.replace(/\/$/, "")}/`);
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value));
  }
  return url.toString();
};

const githubUser = (user: GitHubRestUser | null): GitHubUser | null =>
  user === null
    ? null
    : {
        login: user.login,
        htmlUrl: user.html_url,
      };

const executeJson = <A>(
  http: HttpClientService,
  config: GitHubConfigService,
  url: string,
  schema: JsonSchema<A>,
): Effect.Effect<
  { readonly data: A; readonly nextUrl: string | undefined },
  NarratorProviderFailed
> =>
  Effect.gen(function* () {
    const req = HttpClientRequest.get(url).pipe(
      HttpClientRequest.setHeaders({
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${Redacted.value(config.token)}`,
        "X-GitHub-Api-Version": config.apiVersion,
        "User-Agent": "theseus-narrator",
      }),
    );

    const response = yield* http.execute(req).pipe(
      Effect.mapError(
        (cause) =>
          new NarratorProviderFailed({
            reason: `GitHub REST request failed before response: ${String(cause)}`,
          }),
      ),
    );

    if (response.status < 200 || response.status >= 300) {
      const body = yield* response.text.pipe(
        Effect.mapError(
          (cause) =>
            new NarratorProviderFailed({
              reason: `Cannot read GitHub REST error response: ${String(cause)}`,
            }),
        ),
      );
      return yield* mapGitHubHttpFailure(response, body);
    }

    const raw = yield* response.json.pipe(
      Effect.mapError(
        (cause) =>
          new NarratorProviderFailed({
            reason: `Cannot parse GitHub REST JSON response: ${String(cause)}`,
          }),
      ),
    );
    const data = yield* Effect.try({
      try: () => Schema.decodeUnknownSync(schema)(raw),
      catch: (cause) =>
        new NarratorProviderFailed({
          reason: `Invalid GitHub REST response shape: ${String(cause)}`,
        }),
    });

    return {
      data,
      nextUrl: nextLink(header(response.headers, "link")),
    };
  });

const fetchPages = <A>(
  http: HttpClientService,
  config: GitHubConfigService,
  firstUrl: string,
  schema: JsonSchema<ReadonlyArray<A>>,
): Effect.Effect<ReadonlyArray<A>, NarratorProviderFailed> =>
  Effect.gen(function* () {
    const results: Array<A> = [];
    let nextUrl: string | undefined = firstUrl;
    while (nextUrl !== undefined) {
      const page: { readonly data: ReadonlyArray<A>; readonly nextUrl: string | undefined } =
        yield* executeJson(http, config, nextUrl, schema);
      results.push(...page.data);
      nextUrl = page.nextUrl;
    }
    return results;
  });

const fetchPrNumbers = (
  http: HttpClientService,
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  cutoffIso: string,
): Effect.Effect<ReadonlyArray<number>, NarratorProviderFailed> =>
  Effect.gen(function* () {
    const selected: Array<number> = [];
    let nextUrl: string | undefined = buildUrl(
      config.apiUrl,
      `/repos/${pathSegment(repo.owner)}/${pathSegment(repo.repo)}/pulls`,
      {
        state: "all",
        sort: "updated",
        direction: "desc",
        per_page: 100,
      },
    );
    let shouldStop = false;

    while (nextUrl !== undefined && selected.length < config.maxPrsPerRepo && !shouldStop) {
      const page: {
        readonly data: ReadonlyArray<GitHubRestPullRequestListItem>;
        readonly nextUrl: string | undefined;
      } = yield* executeJson(http, config, nextUrl, GitHubRestPullRequestListSchema);

      for (const pullRequest of page.data) {
        if (pullRequest.updated_at < cutoffIso) {
          shouldStop = true;
          break;
        }
        selected.push(pullRequest.number);
        if (selected.length >= config.maxPrsPerRepo) break;
      }
      nextUrl = page.nextUrl;
    }

    return selected;
  });

const fetchPullRequest = (
  http: HttpClientService,
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  number: number,
): Effect.Effect<GitHubRestPullRequest, NarratorProviderFailed> =>
  executeJson(
    http,
    config,
    buildUrl(
      config.apiUrl,
      `/repos/${pathSegment(repo.owner)}/${pathSegment(repo.repo)}/pulls/${number}`,
      {},
    ),
    GitHubRestPullRequestSchema,
  ).pipe(Effect.map((response) => response.data));

const prCollectionUrl = (
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  number: number,
  collection: string,
): string =>
  buildUrl(
    config.apiUrl,
    `/repos/${pathSegment(repo.owner)}/${pathSegment(repo.repo)}/pulls/${number}/${collection}`,
    { per_page: 100 },
  );

const issueCommentsUrl = (
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  number: number,
): string =>
  buildUrl(
    config.apiUrl,
    `/repos/${pathSegment(repo.owner)}/${pathSegment(repo.repo)}/issues/${number}/comments`,
    { per_page: 100 },
  );

const checkRunsUrl = (
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  headSha: string,
): string =>
  buildUrl(
    config.apiUrl,
    `/repos/${pathSegment(repo.owner)}/${pathSegment(repo.repo)}/commits/${headSha}/check-runs`,
    { per_page: 100 },
  );

const fetchCheckRuns = (
  http: HttpClientService,
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  headSha: string,
): Effect.Effect<ReadonlyArray<GitHubRestCheckRun>, NarratorProviderFailed> =>
  Effect.gen(function* () {
    const checkRuns: Array<GitHubRestCheckRun> = [];
    let nextUrl: string | undefined = checkRunsUrl(config, repo, headSha);
    while (nextUrl !== undefined) {
      const page: {
        readonly data: GitHubRestCheckRunsResponse;
        readonly nextUrl: string | undefined;
      } = yield* executeJson(http, config, nextUrl, GitHubRestCheckRunsResponseSchema);
      checkRuns.push(...page.data.check_runs);
      nextUrl = page.nextUrl;
    }
    return checkRuns;
  });

const commitFromRest = (commit: GitHubRestCommit): GitHubPullRequestCommit => ({
  sha: commit.sha,
  message: commit.commit.message,
  htmlUrl: commit.html_url,
  author: githubUser(commit.author),
  committedAt: commit.commit.author?.date ?? new Date(0).toISOString(),
  additions: 0,
  deletions: 0,
  changedFiles: 0,
});

const reviewFromRest = (review: GitHubRestReview): GitHubPullRequestReview => ({
  id: review.id,
  user: githubUser(review.user),
  state: review.state.toLowerCase() as GitHubPullRequestReview["state"],
  submittedAt: review.submitted_at,
  htmlUrl: review.html_url,
});

const commentFromRest = (comment: GitHubRestComment): GitHubPullRequestComment => ({
  id: comment.id,
  user: githubUser(comment.user),
  body: comment.body,
  createdAt: comment.created_at,
  htmlUrl: comment.html_url,
});

const checkRunFromRest = (checkRun: GitHubRestCheckRun): GitHubCheckRun => ({
  id: checkRun.id,
  name: checkRun.name,
  htmlUrl: checkRun.html_url,
  headSha: checkRun.head_sha,
  status: checkRun.status,
  conclusion: checkRun.conclusion,
  completedAt: checkRun.completed_at,
});

const fetchPrEvidence = (
  http: HttpClientService,
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  number: number,
): Effect.Effect<GitHubPullRequest, NarratorProviderFailed> =>
  Effect.gen(function* () {
    const pullRequest = yield* fetchPullRequest(http, config, repo, number);
    const [commits, reviews, issueComments, reviewComments, checkRuns] = yield* Effect.all(
      [
        fetchPages(
          http,
          config,
          prCollectionUrl(config, repo, number, "commits"),
          GitHubRestCommitsSchema,
        ),
        fetchPages(
          http,
          config,
          prCollectionUrl(config, repo, number, "reviews"),
          GitHubRestReviewsSchema,
        ),
        fetchPages(http, config, issueCommentsUrl(config, repo, number), GitHubRestCommentsSchema),
        fetchPages(
          http,
          config,
          prCollectionUrl(config, repo, number, "comments"),
          GitHubRestCommentsSchema,
        ),
        fetchCheckRuns(http, config, repo, pullRequest.head.sha),
      ],
      { concurrency: config.requestConcurrency },
    );

    return {
      number: pullRequest.number,
      title: pullRequest.title,
      htmlUrl: pullRequest.html_url,
      state: pullRequest.state,
      user: githubUser(pullRequest.user),
      createdAt: pullRequest.created_at,
      updatedAt: pullRequest.updated_at,
      mergedAt: pullRequest.merged_at,
      mergedBy: githubUser(pullRequest.merged_by ?? null),
      additions: pullRequest.additions,
      deletions: pullRequest.deletions,
      changedFiles: pullRequest.changed_files,
      commits: commits.map(commitFromRest),
      reviews: reviews.map(reviewFromRest),
      issueComments: issueComments.map(commentFromRest),
      reviewComments: reviewComments.map(commentFromRest),
      checkRuns: checkRuns.map(checkRunFromRest),
    };
  });

const isoDate = (date: Date): string => date.toISOString().slice(0, 10);

const dateWindow = (observedAtMs: number, windowDays: number): ReadonlyArray<string> => {
  const dates: Array<string> = [];
  const today = new Date(observedAtMs);
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  for (let index = windowDays - 1; index >= 0; index -= 1) {
    dates.push(isoDate(new Date(start.getTime() - index * dayMs)));
  }
  return dates;
};

const coverageFor = (
  actors: GitHubConfigService["actors"],
  dates: ReadonlyArray<string>,
  coverage: GitHubClientSnapshot["coverage"][number]["coverage"] = "no_visible_activity",
): GitHubClientSnapshot["coverage"] =>
  actors.flatMap((actor) =>
    dates.map((date) => ({
      login: actor.githubLogin,
      date,
      coverage,
    })),
  );

const actorMappings = (config: GitHubConfigService): GitHubClientSnapshot["actors"] =>
  config.actors.map((actor) =>
    actor.identityStrength === "explicit"
      ? {
          actorId: actor.actorId,
          displayName: actor.displayName,
          login: actor.githubLogin,
          identityStrength: 1,
        }
      : {
          actorId: actor.actorId,
          displayName: actor.displayName,
          login: actor.githubLogin,
        },
  );

const sourceFor = (
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
): GitHubClientSnapshot["source"] => ({
  sourceId: repo.sourceId,
  owner: repo.owner,
  repo: repo.repo,
  htmlUrl: `${config.webUrl.replace(/\/$/, "")}/${repo.owner}/${repo.repo}`,
});

const unavailableRepoSnapshot = (
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  observedAtMs: number,
): GitHubClientSnapshot => {
  const dates = dateWindow(observedAtMs, config.windowDays);
  return {
    observedAt: new Date(observedAtMs).toISOString(),
    source: sourceFor(config, repo),
    dates,
    actors: actorMappings(config),
    pullRequests: [],
    coverage: coverageFor(config.actors, dates, "source_unavailable"),
  };
};

const fetchRepoSnapshot = (
  http: HttpClientService,
  config: GitHubConfigService,
  repo: GitHubRepoConfig,
  observedAtMs: number,
): Effect.Effect<GitHubClientSnapshot, NarratorProviderFailed> =>
  Effect.gen(function* () {
    const observedAt = new Date(observedAtMs).toISOString();
    const dates = dateWindow(observedAtMs, config.windowDays);
    const cutoffIso = `${dates[0] ?? isoDate(new Date(observedAtMs))}T00:00:00.000Z`;
    const prNumbers = yield* fetchPrNumbers(http, config, repo, cutoffIso);
    const pullRequests = yield* Effect.forEach(
      prNumbers,
      (number) => fetchPrEvidence(http, config, repo, number),
      { concurrency: config.requestConcurrency },
    );

    return {
      observedAt,
      source: sourceFor(config, repo),
      dates,
      actors: actorMappings(config),
      pullRequests,
      coverage: coverageFor(config.actors, dates),
    };
  }).pipe(
    Effect.catchIf(isGitHubRepoUnavailable, () =>
      Effect.succeed(unavailableRepoSnapshot(config, repo, observedAtMs)),
    ),
  );

export const LiveGitHubClientLayer = Layer.effect(GitHubClient)(
  Effect.gen(function* () {
    const config = yield* GitHubLiveConfig;
    const http = yield* HttpClient.HttpClient;
    const clock = yield* Clock.Clock;
    return GitHubClient.of({
      getSnapshots: Effect.gen(function* () {
        const observedAtMs = yield* clock.currentTimeMillis;
        return yield* Effect.forEach(
          config.repos,
          (repo) => fetchRepoSnapshot(http, config, repo, observedAtMs),
          { concurrency: config.requestConcurrency },
        );
      }),
    });
  }),
);

export const LiveGitHubClientLive = LiveGitHubClientLayer.pipe(Layer.provide(GitHubLiveConfigLive));
