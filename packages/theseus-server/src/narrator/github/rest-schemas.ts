import { Schema } from "effect";

const NullableString = Schema.NullOr(Schema.String);

export const GitHubRestUserSchema = Schema.Struct({
  login: Schema.String,
  html_url: Schema.String,
});
export type GitHubRestUser = Schema.Schema.Type<typeof GitHubRestUserSchema>;

export const GitHubRestPullRequestListItemSchema = Schema.Struct({
  number: Schema.Number,
  updated_at: Schema.String,
});
export type GitHubRestPullRequestListItem = Schema.Schema.Type<
  typeof GitHubRestPullRequestListItemSchema
>;

export const GitHubRestPullRequestSchema = Schema.Struct({
  number: Schema.Number,
  title: Schema.String,
  html_url: Schema.String,
  state: Schema.Literals(["open", "closed"]),
  user: Schema.NullOr(GitHubRestUserSchema),
  created_at: Schema.String,
  updated_at: Schema.String,
  merged_at: NullableString,
  merged_by: Schema.optional(Schema.NullOr(GitHubRestUserSchema)),
  additions: Schema.Number,
  deletions: Schema.Number,
  changed_files: Schema.Number,
  head: Schema.Struct({
    sha: Schema.String,
  }),
});
export type GitHubRestPullRequest = Schema.Schema.Type<typeof GitHubRestPullRequestSchema>;

export const GitHubRestCommitSchema = Schema.Struct({
  sha: Schema.String,
  html_url: Schema.String,
  commit: Schema.Struct({
    message: Schema.String,
    author: Schema.NullOr(
      Schema.Struct({
        date: Schema.String,
      }),
    ),
  }),
  author: Schema.NullOr(GitHubRestUserSchema),
});
export type GitHubRestCommit = Schema.Schema.Type<typeof GitHubRestCommitSchema>;

export const GitHubRestReviewSchema = Schema.Struct({
  id: Schema.Number,
  user: Schema.NullOr(GitHubRestUserSchema),
  state: Schema.Literals(["APPROVED", "CHANGES_REQUESTED", "COMMENTED"]),
  submitted_at: Schema.String,
  html_url: Schema.String,
});
export type GitHubRestReview = Schema.Schema.Type<typeof GitHubRestReviewSchema>;

export const GitHubRestCommentSchema = Schema.Struct({
  id: Schema.Number,
  user: Schema.NullOr(GitHubRestUserSchema),
  body: Schema.String,
  created_at: Schema.String,
  html_url: Schema.String,
});
export type GitHubRestComment = Schema.Schema.Type<typeof GitHubRestCommentSchema>;

export const GitHubRestCheckRunSchema = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  html_url: Schema.String,
  head_sha: Schema.String,
  status: Schema.Literal("completed"),
  conclusion: Schema.Literals(["success", "failure", "cancelled", "timed_out", "skipped"]),
  completed_at: Schema.String,
});
export type GitHubRestCheckRun = Schema.Schema.Type<typeof GitHubRestCheckRunSchema>;

export const GitHubRestCheckRunsResponseSchema = Schema.Struct({
  check_runs: Schema.Array(GitHubRestCheckRunSchema),
});
export type GitHubRestCheckRunsResponse = Schema.Schema.Type<
  typeof GitHubRestCheckRunsResponseSchema
>;

export const GitHubRestPullRequestListSchema = Schema.Array(GitHubRestPullRequestListItemSchema);
export const GitHubRestCommitsSchema = Schema.Array(GitHubRestCommitSchema);
export const GitHubRestReviewsSchema = Schema.Array(GitHubRestReviewSchema);
export const GitHubRestCommentsSchema = Schema.Array(GitHubRestCommentSchema);
