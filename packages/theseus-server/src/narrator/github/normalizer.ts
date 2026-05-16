import {
  type ActorRef,
  type ArtifactRef,
  type Fact,
  type NarratorActorId,
  NarratorActorIdSchema,
  NarratorArtifactIdSchema,
  type NarratorCoverageState,
  NarratorFactIdSchema,
  NarratorRelationIdSchema,
  NarratorSignalIdSchema,
  type Relation,
  type Signal,
  type SourceRef,
} from "@theseus.run/core/Narrator";
import { Schema } from "effect";
import type { NarratorSourceSnapshot } from "../provider.ts";
import type {
  GitHubActorMapping,
  GitHubCheckRun,
  GitHubClientSnapshot,
  GitHubPullRequest,
  GitHubPullRequestComment,
  GitHubPullRequestCommit,
  GitHubPullRequestReview,
  GitHubUser,
} from "./types.ts";

const actorId = Schema.decodeSync(NarratorActorIdSchema);
const artifactId = Schema.decodeSync(NarratorArtifactIdSchema);
const factId = Schema.decodeSync(NarratorFactIdSchema);
const relationId = Schema.decodeSync(NarratorRelationIdSchema);
const signalId = Schema.decodeSync(NarratorSignalIdSchema);

const failedCheckConclusions = new Set<GitHubCheckRun["conclusion"]>([
  "failure",
  "cancelled",
  "timed_out",
]);

interface ActorLookup {
  readonly actors: ReadonlyArray<ActorRef>;
  readonly byLogin: ReadonlyMap<string, ReturnType<typeof actorId>>;
}

const sourceRef = (snapshot: GitHubClientSnapshot): SourceRef => ({
  sourceId: snapshot.source.sourceId,
  sourceType: "github",
});

const actorLookup = (snapshot: GitHubClientSnapshot, source: SourceRef): ActorLookup => {
  const byLogin = new Map<string, ReturnType<typeof actorId>>();
  const actors = snapshot.actors.map((mapping: GitHubActorMapping): ActorRef => {
    const id = actorId(mapping.actorId);
    byLogin.set(mapping.login.toLowerCase(), id);
    return {
      actorId: id,
      actorType: "human",
      displayName: mapping.displayName,
      sourceAliases: [
        {
          source,
          sourceActorId: mapping.login,
          displayName: mapping.login,
        },
      ],
      identityStrength: mapping.identityStrength ?? 1,
    };
  });
  return { actors, byLogin };
};

const actorForUser = (
  lookup: ActorLookup,
  user: GitHubUser | null,
): ReturnType<typeof actorId> | null => {
  if (user === null) return null;
  return lookup.byLogin.get(user.login.toLowerCase()) ?? null;
};

const artifact = (
  source: SourceRef,
  kind: "pr" | "commit" | "check",
  sourceObjectId: string,
  artifactType: ArtifactRef["artifactType"],
  title: string,
  url: string,
): ArtifactRef => ({
  artifactId: artifactId(`artifact:${source.sourceId}:${kind}:${sourceObjectId}`),
  artifactType,
  source,
  sourceObjectId,
  title,
  url,
});

const pullRequestArtifact = (source: SourceRef, pullRequest: GitHubPullRequest): ArtifactRef =>
  artifact(
    source,
    "pr",
    String(pullRequest.number),
    "change_request",
    pullRequest.title,
    pullRequest.htmlUrl,
  );

const commitArtifact = (source: SourceRef, commit: GitHubPullRequestCommit): ArtifactRef =>
  artifact(source, "commit", commit.sha, "change", commit.message, commit.htmlUrl);

const checkArtifact = (source: SourceRef, checkRun: GitHubCheckRun): ArtifactRef =>
  artifact(source, "check", String(checkRun.id), "verification", checkRun.name, checkRun.htmlUrl);

const pullRequestFact = (
  snapshot: GitHubClientSnapshot,
  source: SourceRef,
  lookup: ActorLookup,
  pullRequest: GitHubPullRequest,
  eventType: Fact["eventType"],
  factKey: string,
  occurredAt: string,
  actor: GitHubUser | null,
  stats: Fact["stats"],
): Fact => ({
  kind: "fact",
  factId: factId(`fact:${source.sourceId}:pr:${pullRequest.number}:${factKey}`),
  source,
  eventType,
  occurredAt,
  observedAt: snapshot.observedAt,
  actorId: actorForUser(lookup, actor),
  artifactId: artifactId(`artifact:${source.sourceId}:pr:${pullRequest.number}`),
  rawRef: {
    source,
    sourceObjectId: String(pullRequest.number),
    sourceObjectType: "pull_request",
    url: pullRequest.htmlUrl,
  },
  stats,
});

const commitFact = (
  snapshot: GitHubClientSnapshot,
  source: SourceRef,
  lookup: ActorLookup,
  commit: GitHubPullRequestCommit,
): Fact => ({
  kind: "fact",
  factId: factId(`fact:${source.sourceId}:commit:${commit.sha}:pushed`),
  source,
  eventType: "updated",
  occurredAt: commit.committedAt,
  observedAt: snapshot.observedAt,
  actorId: actorForUser(lookup, commit.author),
  artifactId: artifactId(`artifact:${source.sourceId}:commit:${commit.sha}`),
  rawRef: {
    source,
    sourceObjectId: commit.sha,
    sourceObjectType: "commit",
    url: commit.htmlUrl,
  },
  stats: {
    filesChanged: commit.changedFiles,
    linesAdded: commit.additions,
    linesDeleted: commit.deletions,
  },
});

const reviewFact = (
  snapshot: GitHubClientSnapshot,
  source: SourceRef,
  lookup: ActorLookup,
  pullRequest: GitHubPullRequest,
  review: GitHubPullRequestReview,
): Fact => ({
  kind: "fact",
  factId: factId(`fact:${source.sourceId}:pr:${pullRequest.number}:review:${review.id}`),
  source,
  eventType: "reviewed",
  occurredAt: review.submittedAt,
  observedAt: snapshot.observedAt,
  actorId: actorForUser(lookup, review.user),
  artifactId: artifactId(`artifact:${source.sourceId}:pr:${pullRequest.number}`),
  rawRef: {
    source,
    sourceObjectId: `${pullRequest.number}#review-${review.id}`,
    sourceObjectType: "pull_request_review",
    url: review.htmlUrl,
  },
  stats: null,
});

const commentFact = (
  snapshot: GitHubClientSnapshot,
  source: SourceRef,
  lookup: ActorLookup,
  pullRequest: GitHubPullRequest,
  comment: GitHubPullRequestComment,
  sourceObjectType: "pull_request_comment" | "pull_request_review_comment",
): Fact => ({
  kind: "fact",
  factId: factId(`fact:${source.sourceId}:pr:${pullRequest.number}:comment:${comment.id}`),
  source,
  eventType: "commented",
  occurredAt: comment.createdAt,
  observedAt: snapshot.observedAt,
  actorId: actorForUser(lookup, comment.user),
  artifactId: artifactId(`artifact:${source.sourceId}:pr:${pullRequest.number}`),
  rawRef: {
    source,
    sourceObjectId: `${pullRequest.number}#comment-${comment.id}`,
    sourceObjectType,
    url: comment.htmlUrl,
  },
  stats: null,
});

const checkFact = (
  snapshot: GitHubClientSnapshot,
  source: SourceRef,
  checkRun: GitHubCheckRun,
): Fact => ({
  kind: "fact",
  factId: factId(`fact:${source.sourceId}:check:${checkRun.id}:completed`),
  source,
  eventType: failedCheckConclusions.has(checkRun.conclusion) ? "failed_verification" : "verified",
  occurredAt: checkRun.completedAt,
  observedAt: snapshot.observedAt,
  actorId: null,
  artifactId: artifactId(`artifact:${source.sourceId}:check:${checkRun.id}`),
  rawRef: {
    source,
    sourceObjectId: String(checkRun.id),
    sourceObjectType: "check_run",
    url: checkRun.htmlUrl,
  },
  stats: null,
});

const relation = (
  source: SourceRef,
  relationType: Relation["relationType"],
  fromId: string,
  toId: string,
  basedOn: string,
): Relation => ({
  kind: "relation",
  relationId: relationId(`relation:${source.sourceId}:${relationType}:${fromId}:${toId}`),
  relationType,
  fromId,
  toId,
  strength: 1,
  basedOn: [basedOn],
});

const largeChangeSignal = (
  source: SourceRef,
  pullRequest: GitHubPullRequest,
  updatedFact: Fact,
): Signal | null => {
  const lineChange = pullRequest.additions + pullRequest.deletions;
  if (lineChange < 150 || updatedFact.actorId === null || updatedFact.actorId === undefined) {
    return null;
  }
  return {
    kind: "signal",
    signalId: signalId(`signal:${source.sourceId}:pr:${pullRequest.number}:large-change`),
    signalType: "large_change",
    label: "large change",
    strength: Math.min(1, lineChange / 300),
    basedOn: [updatedFact.factId],
    actorRefs: [updatedFact.actorId],
    artifactRefs: [artifactId(`artifact:${source.sourceId}:pr:${pullRequest.number}`)],
  };
};

const blockedVerificationSignal = (
  source: SourceRef,
  pullRequest: GitHubPullRequest,
  checkRun: GitHubCheckRun,
  checkRunFact: Fact,
  actorRef: ReturnType<typeof actorId> | null,
): Signal | null => {
  if (!failedCheckConclusions.has(checkRun.conclusion)) return null;
  const artifactRef = artifactId(`artifact:${source.sourceId}:pr:${pullRequest.number}`);
  return {
    kind: "signal",
    signalId: signalId(`signal:${source.sourceId}:check:${checkRun.id}:blocked-verification`),
    signalType: "blocked_verification",
    label: "blocked verification",
    strength: 0.88,
    basedOn: [checkRunFact.factId],
    actorRefs: actorRef === null ? [] : [actorRef],
    artifactRefs: [artifactRef, artifactId(`artifact:${source.sourceId}:check:${checkRun.id}`)],
  };
};

export const normalizeGitHubSnapshot = (snapshot: GitHubClientSnapshot): NarratorSourceSnapshot => {
  const source = sourceRef(snapshot);
  const lookup = actorLookup(snapshot, source);
  const artifacts: Array<ArtifactRef> = [];
  const facts: Array<Fact> = [];
  const relations: Array<Relation> = [];
  const signals: Array<Signal> = [];

  for (const pullRequest of snapshot.pullRequests) {
    const prArtifact = pullRequestArtifact(source, pullRequest);
    artifacts.push(prArtifact);

    facts.push(
      pullRequestFact(
        snapshot,
        source,
        lookup,
        pullRequest,
        "created",
        "created",
        pullRequest.createdAt,
        pullRequest.user,
        null,
      ),
    );

    const updatedFact = pullRequestFact(
      snapshot,
      source,
      lookup,
      pullRequest,
      "updated",
      "updated",
      pullRequest.updatedAt,
      pullRequest.user,
      {
        filesChanged: pullRequest.changedFiles,
        linesAdded: pullRequest.additions,
        linesDeleted: pullRequest.deletions,
      },
    );
    facts.push(updatedFact);

    const largeChange = largeChangeSignal(source, pullRequest, updatedFact);
    if (largeChange !== null) signals.push(largeChange);

    if (pullRequest.mergedAt !== null) {
      facts.push(
        pullRequestFact(
          snapshot,
          source,
          lookup,
          pullRequest,
          "state_changed",
          "merged",
          pullRequest.mergedAt,
          pullRequest.mergedBy,
          null,
        ),
      );
    }

    for (const commit of pullRequest.commits) {
      const commitRef = commitArtifact(source, commit);
      const fact = commitFact(snapshot, source, lookup, commit);
      artifacts.push(commitRef);
      facts.push(fact);
      relations.push(
        relation(source, "belongs_to", commitRef.artifactId, prArtifact.artifactId, fact.factId),
      );
    }

    for (const review of pullRequest.reviews) {
      facts.push(reviewFact(snapshot, source, lookup, pullRequest, review));
    }

    for (const comment of pullRequest.issueComments) {
      facts.push(
        commentFact(snapshot, source, lookup, pullRequest, comment, "pull_request_comment"),
      );
    }

    for (const comment of pullRequest.reviewComments) {
      facts.push(
        commentFact(snapshot, source, lookup, pullRequest, comment, "pull_request_review_comment"),
      );
    }

    for (const checkRun of pullRequest.checkRuns) {
      const checkRef = checkArtifact(source, checkRun);
      const fact = checkFact(snapshot, source, checkRun);
      artifacts.push(checkRef);
      facts.push(fact);
      relations.push(
        relation(source, "verifies", checkRef.artifactId, prArtifact.artifactId, fact.factId),
      );
      const blocked = blockedVerificationSignal(
        source,
        pullRequest,
        checkRun,
        fact,
        actorForUser(lookup, pullRequest.user),
      );
      if (blocked !== null) signals.push(blocked);
    }
  }

  const coverage = snapshot.coverage.flatMap((entry) => {
    const configuredActorId = lookup.byLogin.get(entry.login.toLowerCase());
    if (configuredActorId === undefined) return [];
    return [
      {
        actorId: configuredActorId,
        date: entry.date,
        coverage: entry.coverage,
        sourceCoverage: [source],
      },
    ];
  });

  return {
    actors: lookup.actors,
    artifacts,
    facts,
    relations,
    signals,
    hypotheses: [],
    dates: snapshot.dates,
    sourceCoverage: [source],
    coverage,
  };
};

const mergeCoverage = (states: ReadonlyArray<NarratorCoverageState>): NarratorCoverageState => {
  if (states.includes("observed")) return "observed";
  if (states.includes("permission_limited")) return "permission_limited";
  if (states.includes("source_unavailable")) return "source_unavailable";
  if (states.includes("actor_unlinked")) return "actor_unlinked";
  if (states.includes("not_configured")) return "not_configured";
  return "no_visible_activity";
};

export const normalizeGitHubSnapshots = (
  snapshots: ReadonlyArray<GitHubClientSnapshot>,
): NarratorSourceSnapshot => {
  const normalized = snapshots.map(normalizeGitHubSnapshot);
  const actors = new Map<NarratorActorId, ActorRef>();
  const dates = new Set<string>();
  const coverage = new Map<
    string,
    {
      readonly actorId: NarratorActorId;
      readonly date: string;
      readonly states: Array<NarratorCoverageState>;
      readonly sourceCoverage: Array<SourceRef>;
    }
  >();

  for (const snapshot of normalized) {
    for (const actor of snapshot.actors) {
      const existing = actors.get(actor.actorId);
      if (existing === undefined) {
        actors.set(actor.actorId, actor);
      } else {
        actors.set(actor.actorId, {
          ...existing,
          sourceAliases: [...existing.sourceAliases, ...actor.sourceAliases],
          identityStrength: Math.max(existing.identityStrength ?? 0, actor.identityStrength ?? 0),
        });
      }
    }
    for (const date of snapshot.dates) dates.add(date);
    for (const entry of snapshot.coverage) {
      const key = `${entry.actorId}:${entry.date}`;
      const existing = coverage.get(key);
      if (existing === undefined) {
        coverage.set(key, {
          actorId: entry.actorId,
          date: entry.date,
          states: [entry.coverage],
          sourceCoverage: [...entry.sourceCoverage],
        });
      } else {
        existing.states.push(entry.coverage);
        existing.sourceCoverage.push(...entry.sourceCoverage);
      }
    }
  }

  return {
    actors: [...actors.values()],
    artifacts: normalized.flatMap((snapshot) => snapshot.artifacts),
    facts: normalized.flatMap((snapshot) => snapshot.facts),
    relations: normalized.flatMap((snapshot) => snapshot.relations),
    signals: normalized.flatMap((snapshot) => snapshot.signals),
    hypotheses: normalized.flatMap((snapshot) => snapshot.hypotheses),
    dates: [...dates].sort(),
    sourceCoverage: normalized.flatMap((snapshot) => snapshot.sourceCoverage),
    coverage: [...coverage.values()].map((entry) => ({
      actorId: entry.actorId,
      date: entry.date,
      coverage: mergeCoverage(entry.states),
      sourceCoverage: entry.sourceCoverage,
    })),
  };
};
