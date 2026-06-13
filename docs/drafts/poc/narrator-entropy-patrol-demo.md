---
status: draft
owner: drafts
kind: poc
updated: 2026-06-13
---

# Narrator / Entropy Patrol Demo

> Status: draft external-user demo plan.
> Position: this plans the Narrator POC slice. It does not change Theseus
> primitive or runtime doctrine.

## Decision

Build the demo as a small coherence-observability walkthrough for an engineering
team. The demo should not explain Theseus internals. It should show that
Narrator can turn noisy work activity into a careful, evidence-backed story.

The first user opens the interface and should understand:

```text
Narrator separates what happened, what may matter, and what evidence is missing.
```

## External Frame

Use this product frame:

```text
Narrator is a coherence engine for engineering teams.
```

Support it with:

```text
AI makes execution cheap. Narrator prevents output from becoming organizational entropy.
```

Avoid positioning the demo as:

- a GitHub dashboard
- an employee surveillance tool
- an AI manager
- a Theseus runtime demo
- a generic analytics surface

## Opening Experience

The first POC user is a frontend team lead opening the app to understand their
own team's last work week.

For the initial slice, "last work week" is locked to:

```text
Monday 2026-06-08 through Friday 2026-06-12
```

The external user opens the app and sees a weekly coherence view for that fixed
window.

First screen should answer:

- what source is being observed
- which actors are visible
- which days contain activity
- which cells need attention
- which cells have missing coverage
- what evidence supports each signal

The opening view should not start on an empty cell. It should select the
highest-priority signal cell inside the configured work-week window.

Recorded-fixture default selection:

```text
Ivan / 2026-05-12 / blocked verification
```

Why: this cell has a direct evidence chain from failed check run to signal. In
the live POC, use the same rule rather than this hardcoded actor/date.

## Locked POC Scope

This POC is deliberately configured, not org-wide.

User role:

```text
frontend team lead
```

Team scope:

```text
9 configured people, including the team lead
```

Repository scope:

```text
N configured repositories from the organization account
```

Example repository names:

- `ui-monorepo`
- `ui-dex`

The user will provide the full allowlist. Narrator must not scan the full
organization by default.

Configuration should be file or environment driven for the POC. No repository
or actor management UI is required yet.

POC scaling rule:

```text
Build for 9 people and N configured repos today.
Keep the model able to scale to more actors, repos, and sources later.
```

Primary source for the first slice:

```text
GitHub
```

Deferred sources:

- Linear or Jira
- Slack
- calendars
- docs
- CI outside GitHub check runs
- Theseus runtime events

## POC Configuration Contract

The first live POC should be configured from local JSON files.

Repository allowlist shape:

```json
[
  {
    "sourceId": "github:org/ui-monorepo",
    "owner": "org",
    "repo": "ui-monorepo"
  },
  {
    "sourceId": "github:org/ui-dex",
    "owner": "org",
    "repo": "ui-dex"
  }
]
```

Actor allowlist shape:

```json
[
  {
    "actorId": "actor:team-lead",
    "displayName": "Team Lead",
    "githubLogin": "team-lead-login",
    "identityStrength": "explicit"
  }
]
```

The live provider should read only these configured repos and actors. Unmapped
GitHub users may still appear in facts as `null` actor identity, but they must
not become actor rows.

The configured team is the demo universe. This is a POC boundary, not a claim
that the product cannot handle larger teams.

## Current Fixture Data

The recorded fixture remains useful as a local stand-in until live GitHub config
is provided.

Recorded fixture source:

```text
github-acme-dashboard
```

Fixture actors:

- Mara, mapped from `mara-ui`
- Ivan, mapped from `ivan-fe`
- Lea, mapped from `lea-product`
- Noah, mapped from `noah-ui`

Fixture window:

```text
2026-05-08 through 2026-05-12
```

Current normalized totals:

- 10 artifacts
- 18 facts
- 7 relations
- 2 signals
- 0 hypotheses

The absence of hypotheses is correct for this slice. The demo should prove
evidence discipline before model-generated explanations are added.

The live POC must replace the fixture window with the locked work week:

```text
2026-06-08 through 2026-06-12
```

Sync behavior is defined in [Narrator sync model](narrator-sync-model.md).

## Team Lead Questions

When the frontend team lead opens the app, the first screen should help answer:

- What changed in my configured frontend repos last week?
- Which team members have visible GitHub evidence in that window?
- Which repos had the most visible movement?
- Which PRs look attention-worthy because of blocked verification, large
  changes, stalled review, or coverage gaps?
- What is source-backed fact versus derived signal?
- Where is the source coverage incomplete?

The first slice should not answer:

- Who performed well?
- Who performed poorly?
- Who was slacking?
- Whether a person worked outside GitHub.
- Whether a task was valuable.

Those require broader evidence and must be treated as bounded hypotheses, not
facts.

## Demo Story

### Beat 1: What Happened

Narrator shows an actor/day matrix over the selected GitHub source.

The matrix is not a scorecard. It is a source-backed inspection surface.

Current facts include:

- PR creation and updates
- commit activity
- reviews
- comments
- check-run results

### Beat 2: What Needs Attention

Select Ivan on 2026-05-12.

Visible story:

```text
Ivan touched PR 105: "Wire source coverage panel".
The frontend typecheck check run failed.
Narrator emits a blocked_verification signal.
```

Evidence chain:

```text
check_run 9002 failed
  -> fact: failed_verification
  -> relation: check verifies PR 105
  -> signal: blocked_verification
  -> actor/day cell: Ivan, 2026-05-12
```

User-facing language:

```text
Signal: blocked verification
Evidence: failed frontend typecheck on PR 105
Limitation: GitHub only; no Slack, Linear, or human context
```

Do not say:

```text
Ivan is blocked.
Ivan caused a failure.
Ivan is slow.
```

Those are hypotheses at best, and this slice should not emit them.

### Beat 3: What Is Large

Select Mara on 2026-05-12.

Visible story:

```text
Mara updated PR 104: "Refactor billing chart filters".
The change touched 7 files with +188 / -44 lines.
Narrator emits a large_change signal.
```

Evidence chain:

```text
PR 104 updated
  -> fact with change stats
  -> signal: large_change
  -> actor/day cell: Mara, 2026-05-12
```

User-facing language:

```text
Signal: large change
Evidence: PR 104 changed 7 files, +188 / -44 lines
Limitation: size is not value or risk by itself
```

### Beat 4: What Is Missing

Select Noah on 2026-05-12.

Visible story:

```text
Narrator has no facts for Noah on this day because the source coverage is unavailable.
```

User-facing language:

```text
Coverage: source unavailable
Meaning: Narrator cannot observe this source for this actor/day
Not meaning: no work happened
```

This beat is essential. It prevents the demo from reading as surveillance.

## Current Implementation Mapping

Frontend:

```text
packages/icarus
```

Server module:

```text
packages/theseus-server/src/narrator
```

Shared contracts:

```text
packages/theseus-core/src/narrator
```

RPC endpoint:

```text
/narrator-rpc
```

Current data flow:

```text
GitHub fixture or live GitHub REST
  -> GitHub client snapshot
  -> source-neutral Narrator snapshot
  -> actor/day projection
  -> Icarus matrix
```

Current source-neutral model:

```text
Source
Actor
Artifact
Fact
Relation
Signal
Hypothesis
ActorDayCell
```

## Build Next

Build only enough interface to tell the coherent story.

1. Add POC config files for actors and repository allowlist.
2. Lock the live POC window to `2026-06-08` through `2026-06-12`.
3. Select the highest-priority signal cell by default.
4. Rename the browser title from `Icarus` to `Narrator`.
5. Replace `Actor Day Matrix` with `Weekly Coherence View`.
6. Add an evidence panel for the selected cell:
   - time
   - lane
   - fact type
   - artifact title
   - source object type
   - source link
7. Add a signal explanation panel:
   - signal label
   - signal type
   - strength
   - based-on evidence
   - limitation
8. Add a coverage explanation panel:
   - observed
   - no visible activity
   - source unavailable
   - permission limited

## Defer

Do not build these before the first external demo:

- Slack or Linear integration
- workstream inference
- intervention workflow
- hypothesis generation
- model-written daily narrative
- write actions back to source systems
- generic dashboard customization
- Theseus mission integration
- full organization repository discovery
- actor/repo configuration UI

## Demo Success Criteria

The demo succeeds if the external user can explain:

- which facts are source-backed
- which signals are interpretations
- why a signal exists
- what evidence is missing
- why missing activity is not treated as missing work
- why Narrator is not a productivity scorecard

The demo fails if the user asks only:

```text
Is this a GitHub activity dashboard?
```

## Principle

Lead with evidence and limits. Coherence without evidence is just another story.
