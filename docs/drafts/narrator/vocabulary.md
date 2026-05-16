---
status: draft
owner: drafts
kind: doctrine
updated: 2026-05-11
---

# Narrator Vocabulary

> Status: draft vocabulary.
> Root invariant: facts, interpretations, and hypotheses are separate system
> lanes. Do not collapse them into one insight stream.

Narrator is a workstation for socio-technical system analysis under high
entropy. Its language should describe observable system state before it judges
people. GitHub, Linear, Slack, CI, docs, and Theseus capsules are sources, not
the domain model.

## Adopted Frame

Use a small house language composed from:

- cybernetic systems analysis for system behavior, feedback, control, drift,
  and intervention
- observability for events, metrics, traces, anomalies, and runtime state
- intelligence analysis tradecraft for evidence, confidence, hypotheses, and
  disconfirming evidence
- complex adaptive systems vocabulary for entropy, local optimization,
  coupling, fragmentation, and cascading effects

Avoid productivity-management vocabulary as the root frame. Productivity claims
are downstream hypotheses, not primary facts.

## Epistemic Lanes

### Fact

A fact is a source-backed, objective, replayable event or state observation.

Required properties:

- source
- adapter provenance
- observed time
- source time when available
- raw reference
- stable object reference

Examples:

- PR `#177` had red CI at a specific timestamp.
- User `ivan-fe` pushed commit `abc123`.
- Review was requested from `mara-ui`.
- A branch had commits and no open PR.

Facts can be produced by source adapters and verified tools. Agents may report
facts only by citing tool output. Agents may not invent facts.

### Interpretation

An interpretation is a derived assessment over facts.

Required properties:

- label
- strength
- method or model version
- evidence references
- derivation path

Examples:

- PR `#177` appears blocked on CI.
- Review latency is elevated.
- Workstream scope expanded beyond the linked ticket.
- Visible activity is low for this actor in this source window.

Interpretations can be produced by deterministic rules, aggregators, humans, or
agents. They must remain traceable to facts.

### Hypothesis

A hypothesis is a falsifiable explanation for a pattern.

Required properties:

- claim
- strength
- supporting evidence
- disconfirming evidence when known
- falsification route
- status

Examples:

- The task may be underspecified.
- Review ownership may be missing.
- The actor may be blocked outside GitHub.
- The workstream may be low-value relative to stated intent.

Blame, motivation, emotional state, laziness, competence, and intent are never
facts. They are at most hypotheses, usually weak ones.

## Core Terms

### Source

An external or internal system that emits observable facts.

Examples: GitHub, Linear, Slack, CI, docs, Theseus runtime events, Theseus
capsules.

Source-specific identifiers stay inside source metadata. Do not make GitHub
concepts top-level Narrator concepts.

### Actor

A system participant that can create observable change.

Examples: human, bot, agent, team, service account.

Actor is not a moral category. The model tracks observable behavior and
relations, not character.

### Artifact

A source object that can be changed, discussed, linked, reviewed, or deployed.

Examples: PR, commit, branch, issue, ticket, document, incident, deployment,
capsule.

### Event

An append-only observed change from a source.

Event is usually the raw material for facts. Events should preserve source and
adapter provenance.

### Signal

A fact, metric, or interpretation that may matter for system analysis.

Signal does not mean truth by itself. It means the observation is potentially
decision-relevant.

### Noise

Observed activity with weak, unclear, or currently unproven relevance to stated
intent.

Noise is not useless forever. It may become signal when new relations or intent
arrive.

### Thread

A causal sequence of related events around an artifact, actor, or local problem.

Examples: a PR from opening through review and merge; a ticket through branch,
PR, comments, and deployment.

### Workstream

A cluster of threads pursuing an intent.

Workstreams may be stated explicitly by roadmap/tickets or inferred from
artifact relations and repeated activity.

### Intent

The stated or inferred reason a workstream exists.

Stated intent is stronger than inferred intent. Inferred intent must be labeled
as an interpretation or hypothesis.

### Constraint

A boundary that limits or shapes valid action.

Examples: ownership, priority, architecture rule, release deadline, compliance
requirement, review requirement, dependency.

### Drift

Divergence between observed activity and intent or constraint.

Drift is an interpretation. It must cite the intent or constraint being drifted
from.

### Blockage

A waiting state caused by missing input, feedback, control action, ownership, or
external system health.

Blockage can often be interpreted from facts such as red CI, open review
requests, missing assignee, or stale branch activity.

### Churn

Repeated change without convergence.

Churn is not automatically bad. It becomes concerning when it increases entropy
without clarifying intent or reducing uncertainty.

### Coupling

The dependency strength between actors, artifacts, threads, or workstreams.

High coupling matters because local changes can create non-local effects.

### Entropy

Complexity growth not matched by clarified intent, resolved uncertainty, or
delivered value.

Entropy is a system property, not a person judgment.

### Strength

The evidential support behind a signal, interpretation, or hypothesis.

Strength is not moral confidence. High strength means the evidence chain is
strong. Low strength means the claim is weak, speculative, or missing
disconfirming checks.

### Evidence Chain

The trace from source-backed facts to interpretation or hypothesis.

Every displayed non-fact claim must be able to answer:

- What facts support this?
- What method derived it?
- How strong is it?
- What would weaken or disprove it?

### Intervention

A proposed action to reduce entropy, restore feedback, clarify intent, reduce
coupling, or unblock a thread.

Interventions are recommendations, not automatic decisions.

## Forbidden Conflations

- Do not treat GitHub activity as total work.
- Do not treat absence of visible source activity as absence of work.
- Do not treat velocity as value.
- Do not treat churn as incompetence.
- Do not treat review latency as reviewer negligence without competing
  hypotheses.
- Do not treat an agent analysis as a fact.
- Do not turn a hypothesis into a fact because a human accepted it.
- Do not hide weak evidence behind strong language.

## Theseus Mapping

Theseus primitives can enter later as sources and analysis infrastructure:

- Mission: an analysis run, such as reviewing a week of frontend work
- Tool: source adapters and fetchers
- Capsule: durable evidence and reasoning trace
- Dispatch: model analysis over facts and interpretations
- Satellite: observation and policy around analysis runs

For the current POC, keep Narrator as a sidecar. Do not alter Theseus primitive
doctrine to fit Narrator until the integration boundary is proven.
