import type { NarratorCoverageState } from "@theseus.run/core/Narrator";

export interface GitHubRecordedSource {
  readonly sourceId: string;
  readonly owner: string;
  readonly repo: string;
  readonly htmlUrl: string;
}

export interface GitHubActorMapping {
  readonly actorId: string;
  readonly displayName: string;
  readonly login: string;
  readonly identityStrength?: number;
}

export interface GitHubUser {
  readonly login: string;
  readonly htmlUrl: string;
}

export interface GitHubPullRequestCommit {
  readonly sha: string;
  readonly message: string;
  readonly htmlUrl: string;
  readonly author: GitHubUser | null;
  readonly committedAt: string;
  readonly additions: number;
  readonly deletions: number;
  readonly changedFiles: number;
}

export interface GitHubPullRequestReview {
  readonly id: number;
  readonly user: GitHubUser | null;
  readonly state: "approved" | "changes_requested" | "commented";
  readonly submittedAt: string;
  readonly htmlUrl: string;
}

export interface GitHubPullRequestComment {
  readonly id: number;
  readonly user: GitHubUser | null;
  readonly body: string;
  readonly createdAt: string;
  readonly htmlUrl: string;
}

export interface GitHubCheckRun {
  readonly id: number;
  readonly name: string;
  readonly htmlUrl: string;
  readonly headSha: string;
  readonly status: "completed";
  readonly conclusion: "success" | "failure" | "cancelled" | "timed_out" | "skipped";
  readonly completedAt: string;
}

export interface GitHubPullRequest {
  readonly number: number;
  readonly title: string;
  readonly htmlUrl: string;
  readonly state: "open" | "closed";
  readonly user: GitHubUser | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly mergedAt: string | null;
  readonly mergedBy: GitHubUser | null;
  readonly additions: number;
  readonly deletions: number;
  readonly changedFiles: number;
  readonly commits: ReadonlyArray<GitHubPullRequestCommit>;
  readonly reviews: ReadonlyArray<GitHubPullRequestReview>;
  readonly issueComments: ReadonlyArray<GitHubPullRequestComment>;
  readonly reviewComments: ReadonlyArray<GitHubPullRequestComment>;
  readonly checkRuns: ReadonlyArray<GitHubCheckRun>;
}

export interface GitHubCoverageOverride {
  readonly login: string;
  readonly date: string;
  readonly coverage: NarratorCoverageState;
}

export interface GitHubClientSnapshot {
  readonly observedAt: string;
  readonly source: GitHubRecordedSource;
  readonly dates: ReadonlyArray<string>;
  readonly actors: ReadonlyArray<GitHubActorMapping>;
  readonly pullRequests: ReadonlyArray<GitHubPullRequest>;
  readonly coverage: ReadonlyArray<GitHubCoverageOverride>;
}
