---
status: draft
owner: drafts
kind: doctrine
updated: 2026-05-11
---

# Narrator POC Data Model

> Status: draft POC contract.
> Scope: source-neutral data model for the first Narrator activity panel.

Narrator must model observable work-system state, not GitHub. GitHub is the
first source adapter. Jira, Linear, Slack, CI, docs, and Theseus capsules should
enter later as additional sources without changing the root model.

The POC should stay small. Generalize only at the source boundary and evidence
boundary. Do not build a universal ontology before the first real source works.

## POC Discipline

Bake in boundaries, not machinery.

The first working system should not implement a full evidence lifecycle,
identity graph, intervention workflow, or competing-hypothesis engine. It should
make the important distinctions impossible to erase later.

Required from the first server contract:

- every displayed record has an epistemic lane
- every fact has source provenance
- every signal cites evidence
- every actor/day cell has explicit coverage state
- every actor identity is source-aliased, even if aliases are hardcoded
- Icarus receives named strict data contracts, never provider implementation
  details

This is the minimum architecture needed to avoid laundering weak interpretation
into fact.

## Runtime Boundary

Narrator follows the same boundary discipline as Theseus runtime code:

- server APIs expose named strict facts, signals, and views
- Icarus consumes those contracts as data
- source providers live behind backend Effect layers
- provider implementations normalize native source data into Narrator facts
- native provider payloads do not bleed into Icarus
- implementation-specific details stay in source metadata, raw references, logs,
  or backend-only diagnostics

The first GitHub provider should be an implementation of this boundary, not the
shape of the product. It may fetch GitHub pull requests, commits, reviews, and
checks, but it must emit source-neutral facts and views.

Do not expose adapter classes, GitHub API response objects, provider client
state, tokens, pagination cursors, rate-limit machinery, or normalization
internals to the frontend.

The frontend may display source identity and source links, such as `github` and
a raw pull-request URL. It must not depend on GitHub object structure to render
the activity table.

## Scaling Rule

Adding a new source must add adapter mappings and source metadata, not new root
concepts.

These concepts must stay source-neutral:

- Actor
- Artifact
- Fact
- Signal
- Thread
- Workstream
- Intent
- Constraint
- Evidence Chain
- Actor Day Cell

Source-specific concepts stay under source metadata. Do not expose `prId`,
`jiraIssueId`, GitHub labels, Jira statuses, or Slack thread IDs as top-level
Narrator fields.

## Minimum Layers

### Source Object

A source object is the adapter-owned envelope around a native object.

Use it for traceability and debugging. The UI and analysis layer should not
depend on native source shapes.

Examples:

- GitHub pull request
- GitHub commit
- GitHub check run
- Jira issue
- Jira transition
- Slack message

### Fact

A fact is a source-backed, objective observation.

Facts are append-only and replayable. They carry source, adapter provenance,
timestamps, object references, and raw references.

Agents may not create facts unless the fact is backed by tool output.

Every fact must carry enough provenance to answer:

- which source produced it
- which configured source instance produced it
- which source object it came from
- where the raw object can be inspected
- when the source says it occurred
- when Narrator observed it

### Relation

A relation links actors, artifacts, threads, or workstreams.

Relations can be source-backed or derived. Derived relations must carry
strength and evidence.

Examples:

- PR implements Jira issue
- commit belongs to PR
- comment mentions ticket
- branch likely belongs to workstream
- check run verifies change request

### Signal

A signal is a normalized fact, metric, or interpretation that may matter for
system analysis.

Signals must cite facts or relations. They must carry strength.

Signals are not allowed to be orphan claims. If a signal cannot cite evidence,
it should not be emitted.

### View

A view is a read model for the UI.

Views can denormalize facts and signals for speed and readability, but must not
erase the fact, interpretation, and hypothesis distinction.

## Minimal Types

### SourceRef

```ts
interface SourceRef {
  readonly sourceId: string;
  readonly sourceType: "github" | "jira" | "linear" | "slack" | "ci" | "docs" | "theseus";
}
```

`sourceId` identifies a configured source instance, not only a vendor.

Examples:

- `github-theseus`
- `jira-product`
- `slack-engineering`

### ActorRef

```ts
interface ActorRef {
  readonly actorId: string;
  readonly actorType: "human" | "bot" | "agent" | "team" | "service";
  readonly displayName: string;
  readonly sourceAliases: ReadonlyArray<SourceAlias>;
  readonly identityStrength?: number;
}
```

Actors can have multiple aliases across sources. Do not assume GitHub username
is the actor. The POC may hardcode aliases, but it must not hide the alias
boundary.

### ArtifactRef

```ts
interface ArtifactRef {
  readonly artifactId: string;
  readonly artifactType:
    | "change_request"
    | "change"
    | "work_item"
    | "message"
    | "verification"
    | "branch"
    | "document"
    | "capsule";
  readonly source: SourceRef;
  readonly sourceObjectId: string;
}
```

Start with this small artifact taxonomy. Add a new artifact type only when an
adapter cannot map cleanly to an existing one.

### Fact

```ts
interface Fact {
  readonly kind: "fact";
  readonly factId: string;
  readonly source: SourceRef;
  readonly eventType:
    | "created"
    | "updated"
    | "state_changed"
    | "commented"
    | "reviewed"
    | "assigned"
    | "linked"
    | "verified"
    | "failed_verification";
  readonly occurredAt: string;
  readonly observedAt: string;
  readonly actor?: ActorRef;
  readonly artifact: ArtifactRef;
  readonly rawRef: RawSourceRef;
}
```

Keep event types coarse for the POC. Source-specific event names belong in
`rawRef` or adapter metadata.

### Signal

```ts
interface Signal {
  readonly kind: "signal";
  readonly signalId: string;
  readonly signalType:
    | "visible_activity"
    | "review_wait"
    | "blocked_verification"
    | "branch_without_request"
    | "large_change"
    | "high_churn"
    | "stale_thread"
    | "unlinked_work"
    | "ownership_gap";
  readonly strength: number;
  readonly basedOn: ReadonlyArray<string>;
  readonly actorRefs: ReadonlyArray<string>;
  readonly artifactRefs: ReadonlyArray<string>;
}
```

Do not add blame-like signal types. Blame, motivation, laziness, and competence
belong only in explicitly weak hypotheses, if they are represented at all.

`basedOn` must reference facts or relations. A signal with empty evidence is a
modeling error, not a low-strength signal.

### Hypothesis

```ts
interface Hypothesis {
  readonly kind: "hypothesis";
  readonly hypothesisId: string;
  readonly claim: string;
  readonly strength: number;
  readonly basedOn: ReadonlyArray<string>;
}
```

Hypotheses are optional for the first POC. Include the lane in the model now so
agents cannot later emit speculative analysis into the same shape as facts or
signals.

### Actor Day Cell

```ts
interface ActorDayCell {
  readonly actorId: string;
  readonly date: string;
  readonly coverage:
    | "observed"
    | "no_visible_activity"
    | "source_unavailable"
    | "not_configured"
    | "permission_limited"
    | "actor_unlinked";
  readonly counts: {
    readonly changeRequestsTouched: number;
    readonly changesPushed: number;
    readonly reviewsSubmitted: number;
    readonly messagesAdded: number;
    readonly filesChanged: number;
    readonly linesAdded: number;
    readonly linesDeleted: number;
  };
  readonly signals: ReadonlyArray<SignalSummary>;
  readonly sourceCoverage: ReadonlyArray<SourceRef>;
}
```

The first table should consume this view. The detail panel should drill into
facts and signals behind the selected cell.

Coverage state is not a cosmetic field. It prevents missing data from being
rendered as zero work.

## GitHub Mapping

Map GitHub into the source-neutral model:

- pull request -> `change_request`
- commit -> `change`
- branch -> `branch`
- issue -> `work_item`
- review -> `reviewed` fact on `change_request`
- check run or status -> `verification`
- comment -> `message`
- deployment or release -> later, not required for the first table

GitHub can prove:

- code changed
- pull request state changed
- review was requested or submitted
- CI state changed
- branch activity happened
- files and line counts changed

GitHub cannot prove:

- task priority
- product value
- why someone waited
- whether work was assigned correctly
- whether absence of GitHub activity means absence of work

For the first POC, keep source capability as doctrine or adapter metadata. Do
not build a source-capability UI or registry yet.

## Jira Mapping Later

Jira should enter without changing the root model:

- issue -> `work_item`
- transition -> `state_changed`
- comment -> `commented`
- assignee change -> `assigned`
- issue link -> `linked`

Jira can strengthen signals GitHub alone cannot prove well:

- unlinked work
- scope drift
- priority mismatch
- ownership gap
- blockage against stated ticket state

Jira still cannot prove implementation quality, actual effort, or hidden
coordination context.

## POC Fetch Set

For GitHub, fetch only what the first model needs:

- pull requests updated in the window
- pull request timeline events
- commits on pull requests
- reviews and review requests
- pull request comments and review comments
- check runs or statuses
- branches updated in the window
- linked issues when available
- labels and assignees as source metadata
- file and line stats

Do not fetch full diffs by default. Full diffs belong to later analysis missions
when a user asks the system to analyze code intent, scope, or quality.

## UI Contract

The first Narrator table is an `Actor x Day` view.

Cell content:

- counts from facts
- compact signal summaries
- source coverage

Cell detail:

- facts
- signals
- hypotheses, only when explicitly produced and marked as hypotheses

The UI must not present interpretations as facts. It may say:

```text
No visible GitHub activity in this window.
```

It must not say:

```text
Actor did not work.
```

## Not In The First POC

Do not build these until real source data exposes the need:

- full evidence lifecycle
- identity merge UI
- source capability registry UI
- intervention workflow
- competing hypothesis engine
- workstream inference graph
- evidence dispute system
- diff analysis by default

The first regret to avoid is returning person-level judgment as if it were
observable truth. Return facts, coverage, and evidence-backed signals instead.

## Theseus Mapping Later

Theseus primitives should enter after the source-neutral model exists:

- Mission: explicit analysis run over a time window or workstream
- Tool: source adapters and fetchers
- Capsule: durable evidence and reasoning trace
- Dispatch: model-generated interpretations and hypotheses
- Satellite: policy and observation around analysis runs

The POC should not require changing Theseus primitive doctrine.
