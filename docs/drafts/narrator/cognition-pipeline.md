---
status: draft
owner: drafts
kind: doctrine
updated: 2026-05-11
---

# Narrator Cognition Pipeline

> Status: draft product and architecture frame.
> Position: this reframes the POC direction. It is not current Theseus-wide
> doctrine until adopted.

The durable product is not a GitHub dashboard and not a coding harness. The
durable product is a cognition pipeline for high-entropy work systems.

Working thesis:

```text
Theseus observes work systems, preserves evidence, runs bounded analysis
missions, and helps operators restore coherence.
```

Coding is one domain where this applies. GitHub is one source. Icarus is one
operator surface. None of those are the root model.

## Durable Pipeline

```text
sources
  -> facts
  -> relations
  -> signals
  -> views
  -> evidence packets
  -> missions
  -> analysis artifacts
  -> interventions
```

### Sources

Systems that emit observable activity.

Initial source: GitHub.

Later sources: Jira, Linear, Slack, docs, calendars, CI, deployments, Theseus
runtime events, Theseus capsules.

Sources are adapters behind backend Effect layers. They do not define the
product model.

### Facts

Source-backed observations with provenance.

Facts are the root evidence lane. Agents and humans may cite facts, but they do
not turn interpretations into facts.

### Relations

Links between actors, artifacts, threads, workstreams, and sources.

Relations may be source-backed or derived. Derived relations must carry
strength and evidence.

### Signals

Evidence-backed interpretations or metrics that may matter.

Examples:

- review wait
- blocked verification
- stale thread
- branch without request
- high churn
- ownership gap
- unlinked work

Signals are not conclusions. They are decision-relevant observations.

### Views

Read models for inspection.

Examples:

- actor/day matrix
- actor/week summary
- artifact detail
- thread detail
- workstream tree
- calendar view
- source coverage view

Views are expendable. They can change without changing the cognition pipeline.

### Evidence Packets

Bounded context selected for analysis.

An evidence packet should contain:

- question or scope
- actors
- artifacts
- time window
- source coverage
- facts
- relations
- signals
- known limitations

Missions analyze evidence packets. They do not scrape the world directly.

### Missions

Explicit analysis or action runs over bounded evidence.

Examples:

- analyze this actor's week
- explain why this PR appears stalled
- assess whether this workstream drifted from intent
- compare visible work against assigned priorities
- identify missing evidence before judging performance

Mission output is not fact. It is an analysis artifact with evidence,
limitations, and confidence.

### Analysis Artifacts

Structured outputs from missions.

They should include:

- question
- scope
- facts used
- signals used
- hypotheses considered
- findings
- confidence or strength
- limitations
- disconfirming evidence when known
- recommended next evidence or action

Analysis artifacts can become decision inputs. They do not become facts.

### Interventions

Optional proposed actions to reduce entropy or restore coherence.

Examples:

- clarify ownership
- split a large change
- assign review
- connect work to ticket
- pause low-evidence workstream
- request missing context

Do not build intervention workflow in the first POC. Preserve the concept so
analysis has a future action boundary.

## First POC Lifecycle

The first POC should prove the pipeline, not the UI.

Minimum useful lifecycle:

1. GitHub provider fetches source data behind the server boundary.
2. Backend normalizes source data into facts and relations.
3. Backend derives evidence-backed signals.
4. Backend projects actor/day cells and detail views.
5. Icarus displays dense views from strict named contracts.
6. User opens a cell/detail surface to inspect facts and signals.
7. Later, user runs a mission over the selected evidence packet.
8. Mission writes an analysis artifact.

The initial UI may be a table. It may later become a calendar, tree, graph, or
command workstation. The data pipeline should survive that replacement.

## UI Is Disposable

The current Narrator UI is a proof surface.

It should show:

- raw counts
- coverage state
- compact signals
- facts in detail
- evidence links
- source identity

It should not define:

- source model
- evidence model
- identity model
- mission model
- analysis artifact shape

Design test:

```text
If the UI is replaced tomorrow, does the data model still work?
```

If not, the API leaked UI concerns into the cognition pipeline.

## Useful Questions

The system is useful if it helps an operator answer high-entropy questions
without pretending uncertainty is gone.

Good questions:

- What changed?
- What is stuck?
- What is signal?
- What is noise?
- What has weak linkage to intent?
- What is accumulating entropy?
- What needs review, ownership, or clarification?
- What evidence supports this judgment?
- What evidence is missing?

Dangerous questions must be handled with epistemic discipline:

- Was this person slacking?
- Was the task bad?
- Did the manager fail?
- Is this work valuable?

These can only be answered as bounded analysis with facts, signals, hypotheses,
limitations, and competing explanations.

## Expansion Test

The model is expandable if:

- adding Jira adds adapter mappings, not root concepts
- adding Slack strengthens or weakens hypotheses, not facts from GitHub
- adding code analysis consumes evidence packets, not raw UI state
- adding agent missions writes analysis artifacts, not facts
- adding new UI views consumes the same strict contracts

## Non-Negotiable Invariants

- Facts, signals, hypotheses, and analysis artifacts are distinct lanes.
- Every non-fact pays an evidence tax.
- Missing source activity is not missing work.
- Source providers are backend implementations behind Effect layers.
- Icarus consumes named strict contracts, not provider internals.
- Analysis artifacts do not become facts.
- Person-level judgment is never emitted as observable truth.

## POC Constraint

Do not overbuild before real GitHub data exists.

Build now:

- facts
- signals
- actor/day view
- detail inspection
- source coverage
- evidence references

Defer:

- full evidence lifecycle
- identity merge UI
- intervention workflow
- competing hypothesis engine
- workstream inference graph
- evidence dispute system
- default diff analysis
