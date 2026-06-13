---
status: draft
owner: drafts
kind: poc
updated: 2026-06-13
---

# Narrator Sync Model

> Status: draft POC sync contract.
> Position: this defines how the Narrator POC pulls and persists configured
> GitHub evidence. It is not current Theseus runtime doctrine.

## Decision

Add an explicit operator-triggered sync path.

The POC should not silently scrape on page load. The team lead should be able to
open the app, see the current stored snapshot, press `Sync`, and then see what
changed.

The sync button maps to a server RPC procedure. The procedure runs one bounded
ingest over the configured actors, configured repositories, and configured work
week.

Initial locked window:

```text
2026-06-08 through 2026-06-12
```

## User Flow

```text
Open Narrator
  -> read stored weekly coherence view
  -> press Sync
  -> server creates ingest run
  -> server pulls configured GitHub repos
  -> server upserts source objects and source-derived records
  -> server derives signals
  -> UI refreshes matrix and selected evidence panel
```

The UI should show:

- last successful sync time
- current sync state: idle, running, done, failed
- configured source count
- configured actor count
- sync result summary
- provider failures and coverage gaps

## RPC Shape

Add read procedures:

```text
getNarratorSyncStatus
listNarratorIngestRuns
```

Add command procedure:

```text
syncNarratorSources
```

Draft payload:

```ts
interface SyncNarratorSourcesInput {
  readonly windowStart: string
  readonly windowEnd: string
  readonly sourceIds?: ReadonlyArray<string>
}
```

For the first POC, UI can call it with no payload and server can normalize to
the locked work week and all configured sources.

Draft success:

```ts
interface SyncNarratorSourcesResult {
  readonly runId: string
  readonly status: "done" | "failed"
  readonly startedAt: string
  readonly completedAt: string
  readonly windowStart: string
  readonly windowEnd: string
  readonly sources: ReadonlyArray<{
    readonly sourceId: string
    readonly coverage: "observed" | "source_unavailable" | "permission_limited"
    readonly pulledPullRequests: number
    readonly storedFacts: number
    readonly storedSignals: number
  }>
}
```

Streaming progress is not required for the first POC. A blocking button with
clear loading state is enough.

## Persistence Semantics

Sync is repeatable and idempotent at the source-object boundary.

On each sync:

1. Create `narrator_ingest_runs` row with `running`.
2. Fetch configured GitHub sources.
3. Upsert raw source objects by stable source key.
4. Upsert source-derived artifacts, facts, and relations by deterministic IDs.
5. Recompute deterministic signals for affected window.
6. Upsert actor/day coverage for configured actors and dates.
7. Mark ingest run `done` or `failed`.

Stable source key:

```text
source_id + source_object_type + source_object_id
```

Stable fact key:

```text
fact:{source_id}:{source_object_type}:{source_object_id}:{event_type_or_fact_key}
```

Stable signal key:

```text
signal:{source_id}:{signal_type}:{stable_subject_id}
```

This makes re-sync safe. If GitHub returns the same PR again, the same fact IDs
are updated in place with the newest observed payload instead of duplicated.

## Truth Preservation

There are two different truths:

1. Source truth: what GitHub currently says about an object.
2. Narrator evidence truth: what Narrator observed during each ingest run.

For the first POC:

- `narrator_source_objects` keeps the latest source payload by stable source
  key.
- `narrator_ingest_runs` records that a sync happened and whether it succeeded.
- `narrator_facts` use deterministic IDs and are upserted because facts are
  source-derived records, not human-authored analysis.
- `narrator_signals` use deterministic IDs and are recomputed from facts.

Later, if we need full observation history, add a separate
`narrator_source_object_observations` table. Do not block the POC on that.

Do not overwrite human or model analysis artifacts when sync runs. Analysis
artifacts are not part of the first sync slice.

## Coverage Semantics

Coverage must be stored per configured actor, date, and source.

Coverage states:

- `observed`: at least one source-backed fact for actor/date/source
- `no_visible_activity`: source was readable but no mapped activity was found
- `source_unavailable`: repo or source could not be read
- `permission_limited`: token can read some data but not enough for the slice
- `actor_unlinked`: actor lacks a source alias
- `not_configured`: source or actor is outside POC config

Coverage is not cosmetic. It prevents the UI from treating missing evidence as
zero work.

## Failure Semantics

Sync should fail narrowly when possible.

Repo-level `403` or `404`:

```text
mark that configured source as source_unavailable
continue other sources
```

Rate limit or abuse limit:

```text
mark ingest run failed
preserve prior stored data
surface retry-after/reset details
```

Malformed GitHub response:

```text
mark ingest run failed
preserve prior stored data
surface provider failure
```

Partial source failures should appear in coverage and sync summary. They should
not erase previously stored facts.

## UI Contract

The sync button should not imply real-time monitoring.

Use labels like:

```text
Sync sources
Last synced 10:42
Stored view: Jun 8-12
```

Avoid:

```text
Refresh performance
Update productivity
Check who worked
```

After sync completes, refresh:

- weekly matrix
- evidence panel for selected cell
- source coverage panel
- sync summary

## Test Plan

Add tests before wiring the UI button.

Required tests:

- first sync writes ingest run, source objects, facts, relations, signals, and
  coverage
- second sync with identical GitHub payload does not duplicate facts or signals
- second sync with changed PR/check payload updates deterministic records
- forbidden repo marks source coverage unavailable without deleting other repos'
  data
- rate-limit failure preserves previous stored view and records failed ingest
  run
- UI-facing read projection returns the latest stored view after sync

Use fake Effect layers:

- fake GitHub client returning deterministic snapshots
- in-memory or temp-file SQLite Narrator DB
- real Narrator store implementation
- real projection functions

## Build Order

1. Add Narrator DB and store service.
2. Add sync service that fetches provider snapshots and writes store records.
3. Add `syncNarratorSources` RPC.
4. Add sync status/read procedures.
5. Add sync button and status UI.
6. Switch matrix reads from provider-live projection to stored projection.

## Principle

Sync updates evidence. It does not create judgment.

