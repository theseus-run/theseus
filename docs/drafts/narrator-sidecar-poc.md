---
status: draft
owner: drafts
kind: poc
updated: 2026-05-11
---

# Narrator Sidecar POC

> Status: draft POC
> Position: sidecar to Theseus, not a replacement for current mission/runtime doctrine.

## Thesis

AI makes execution cheap. Organizations will not only fail because they cannot
build; they will fail because they build too much.

The scarce layer becomes coherence:

- what is happening
- why it matters
- what changed
- what contradicts intent
- what should stop

Narrator is a cognitive observability sidecar for human-agent organizations. It
connects to existing systems, reconstructs the causal story of work, detects
drift from intent, and recommends what to clarify, consolidate, archive, or cut.

Short form:

```text
AI commoditizes building. Coherence becomes scarce.
```

## Origin Signal

The seed image comes from Peter Watts' *Rifters* / *Starfish* universe:
civilization as a complex unstable system where crisis response becomes entropy
management.

The useful extraction is structural, not lore-dependent:

- systems become too complex for ordinary governance
- local failures cascade globally
- crisis teams act before certainty
- survival logic becomes probabilistic
- intervention becomes containment, not rescue

Mapped to the AI era, the point is simple: more connected and automated systems
increase the value of coherence, containment, and pruning.

## Boundary With Theseus

Theseus remains the mission dispatch system: a structured harness for
dispatching work, recording evidence, and returning results.

Narrator is a sidecar coherence layer:

- It observes work across systems.
- It reconstructs workstreams and causal chains.
- It detects drift, contradiction, bloat, and ownership gaps.
- It recommends pruning and narrative repair.

Narrator may later consume Theseus missions, capsules, runtime events, and agent
outputs as first-class evidence. It must not force changes to the current
primitive floor. Mission, Tool, Capsule, Dispatch, and Satellite remain Theseus
concepts.

The first implementation should be read-only. Treat recommendations as operator
inputs, not automatic decisions.

## Product Frame

Use this positioning:

```text
Cognitive observability and narrative coherence for human-agent organizations.
```

Sharper:

```text
As execution gets cheaper, coherence gets scarce.
```

Avoid:

- AI manager
- AI employee
- automated decision-maker
- company brain
- AGI operating system

Prefer:

- observability
- coherence
- auditability
- narrative state
- drift detection
- operational memory
- complexity control
- decision continuity

## Why Narrator, Not Translator

Translator implies passive surface conversion.

Narrator implies:

- temporal continuity
- causal structure
- memory
- significance filtering
- strategic coherence
- drift detection

Narrator does not merely explain what agents did. It explains whether what
humans and agents are doing still belongs to the same story.

## Problem

Organizations lose coherence before AI:

- original intent is forgotten
- old decisions remain undocumented
- features accumulate
- processes continue after becoming obsolete
- teams optimize locally
- nobody owns the full causal story

AI multiplies the failure mode. Agents can create code, tickets, docs, plans,
dashboards, workflows, reviews, and follow-ups faster than organizations can
prune them.

The new failure mode:

```text
being buried under your own output
```

Pre-AI execution friction acted as natural selection. AI removes that friction,
so organizations need artificial selection:

- deletion
- consolidation
- contradiction detection
- goal-drift detection
- narrative repair
- ownership assignment

## POC Slice

Build Narrator for engineering coherence first.

The initial slice should prove one thing:

```text
Narrator can show what no longer makes sense, with evidence.
```

Use a narrow, read-only corpus before integrating every SaaS tool:

- Git history
- GitHub PRs and issues when available
- repository docs
- roadmap and architecture notes
- optional Linear or Slack exports later
- Theseus mission/capsule events later

The demo does not need broad automation. It needs one convincing causal chain.

## Core Outputs

### Daily Narrative

Audience: engineering/product lead.

Report:

- what changed
- what moved
- what stalled
- what risk increased
- what contradicts current goals
- what should be clarified
- what should be cut

### Project Narrative

Audience: workstream owner.

For each workstream:

- original intent
- current state
- divergence from intent
- accumulated complexity
- unresolved decisions
- ownership gaps
- next coherent action
- kill, continue, consolidate, or clarify recommendation

### Agent Narrative

Audience: operator reviewing human-agent work.

Report:

- what agents did
- why they did it
- what assumptions they used
- where agents disagreed
- where human review is required
- what output added complexity without clear value

## Narrative Model

The POC should model a workstream as a reconstruction, not as a raw ticket list.

Minimal entities:

```text
Workstream
  id
  name
  currentIntent
  inferredOriginalIntent
  status
  owners
  evidence[]
  decisions[]
  driftSignals[]
  recommendation

Evidence
  source
  sourceId
  timestamp
  actor
  claim
  link
  confidence

Decision
  statement
  decidedAt
  decidedBy
  evidenceRefs[]
  stillValid

DriftSignal
  type
  observation
  inferredMechanism
  evidenceRefs[]
  severity
  confidence

Recommendation
  action
  rationale
  expectedComplexityReduction
  evidenceRefs[]
```

Important drift signal types:

- goal drift
- scope expansion
- stale decision
- duplicated workflow
- orphaned ownership
- unresolved contradiction
- repeated incident pattern
- agent output without clear value

## Demo Scenario

The demo should show coherence emerging from noisy activity:

1. Ingest a repo, docs, and GitHub activity.
2. Reconstruct active workstreams.
3. Identify one workstream that drifted from its original goal.
4. Link drift to specific PRs, issues, docs, and decisions.
5. Identify accumulated bloat.
6. Recommend stop, continue, consolidate, or clarify.
7. Explain the causal chain in plain language.

Magic moment:

```text
It does not just tell you what happened. It tells you what no longer makes sense.
```

## Theseus Fit

Narrator should reuse Theseus where it naturally fits:

- Mission: run a bounded extraction or coherence-analysis job.
- Tool: read GitHub, git, docs, Slack, Linear, and local files through typed tools.
- Capsule: preserve evidence and reconstruction steps.
- Dispatch: ask models to classify evidence, infer intent, and explain drift.
- Satellite: enforce citation discipline, uncertainty labels, and read-only policy.

But Narrator should remain a sidecar POC until it earns promotion. Do not turn
Narrator into a new primitive, runtime owner, or replacement product direction.

## Anti-Goals

- Do not automate pruning in the first slice.
- Do not write to source systems without explicit operator approval.
- Do not pretend recommendations are decisions.
- Do not build a generic workflow platform.
- Do not replace GitHub, Linear, Slack, Jira, docs, or dashboards.
- Do not collapse Narrator into a chatbot summary.
- Do not make Theseus primitives depend on Narrator vocabulary.

## Success Criteria

The POC succeeds if an operator can inspect one generated report and answer:

- What is the current story of this workstream?
- What was the original intent?
- What changed?
- What evidence supports that reconstruction?
- What no longer fits?
- What should be clarified, consolidated, archived, or cut?

The report must cite evidence. Unsupported narrative is just another generated
document.

## Open Questions

- Should the first corpus be the Theseus repository itself or a synthetic
  engineering workspace?
- Is the first user an engineering lead, founder, staff engineer, or agent
  operator?
- Should recommendations use a fixed action set: stop, continue, consolidate,
  clarify, archive?
- Should workstream identity be inferred from artifacts or seeded by a roadmap?
- What evidence threshold is required before calling something drift?

## Watch-Out

Narrator is valuable only if it subtracts noise. If the POC produces another
dashboard that teams must interpret manually, it has reproduced the problem it
claims to solve.
