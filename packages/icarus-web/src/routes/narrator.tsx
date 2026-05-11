import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";
import { StackList, StackRow } from "@/components/ui/stack-list";
import { StatCell, StatGrid } from "@/components/ui/stat-grid";
import { StatusMark } from "@/components/ui/status-mark";
import { Token } from "@/components/ui/token";

type SignalTone = "good" | "process" | "danger" | "muted";

interface TeamMember {
  readonly name: string;
  readonly githubLogin: string;
  readonly activePrs: number;
  readonly mergedPrs: number;
  readonly linesChanged: number;
  readonly reviewWaitHours: number;
  readonly lastActivityHours: number;
  readonly focus: string;
  readonly signal: {
    readonly tone: SignalTone;
    readonly label: string;
    readonly evidence: string;
  };
}

interface Workstream {
  readonly name: string;
  readonly owner: string;
  readonly prs: number;
  readonly filesTouched: number;
  readonly story: string;
  readonly signal: {
    readonly tone: SignalTone;
    readonly label: string;
    readonly evidence: string;
  };
}

interface Intervention {
  readonly title: string;
  readonly evidence: string;
  readonly action: string;
  readonly tone: SignalTone;
}

const teamMembers: ReadonlyArray<TeamMember> = [
  {
    name: "Mara",
    githubLogin: "mara-ui",
    activePrs: 2,
    mergedPrs: 3,
    linesChanged: 1180,
    reviewWaitHours: 7,
    lastActivityHours: 1,
    focus: "checkout UI",
    signal: {
      tone: "process",
      label: "scope expanding",
      evidence: "PR #184 moved from payment copy into shared form state.",
    },
  },
  {
    name: "Ivan",
    githubLogin: "ivan-fe",
    activePrs: 1,
    mergedPrs: 0,
    linesChanged: 842,
    reviewWaitHours: 46,
    lastActivityHours: 32,
    focus: "analytics table",
    signal: {
      tone: "danger",
      label: "review bottleneck",
      evidence: "PR #177 has failed CI and no reviewer response for 46h.",
    },
  },
  {
    name: "Lea",
    githubLogin: "lea-design",
    activePrs: 3,
    mergedPrs: 4,
    linesChanged: 390,
    reviewWaitHours: 3,
    lastActivityHours: 2,
    focus: "component cleanup",
    signal: {
      tone: "good",
      label: "coherent",
      evidence: "Small PR chain maps cleanly to design-system issue #92.",
    },
  },
  {
    name: "Noah",
    githubLogin: "noah-web",
    activePrs: 2,
    mergedPrs: 1,
    linesChanged: 1530,
    reviewWaitHours: 12,
    lastActivityHours: 5,
    focus: "dashboard shell",
    signal: {
      tone: "process",
      label: "value unclear",
      evidence: "Two PRs touch reporting views without linked issue or roadmap label.",
    },
  },
];

const workstreams: ReadonlyArray<Workstream> = [
  {
    name: "Checkout recovery",
    owner: "Mara",
    prs: 4,
    filesTouched: 27,
    story: "Payment UI work is drifting from copy fixes into shared state and validation rules.",
    signal: {
      tone: "process",
      label: "clarify",
      evidence: "PR #184 and #186 changed form primitives outside the original ticket.",
    },
  },
  {
    name: "Analytics table refresh",
    owner: "Ivan",
    prs: 1,
    filesTouched: 18,
    story: "Large table rewrite is waiting on CI and review; visible progress has stopped.",
    signal: {
      tone: "danger",
      label: "manager attention",
      evidence: "PR #177 is 6 days old, last push 32h ago, CI red.",
    },
  },
  {
    name: "Design-system cleanup",
    owner: "Lea",
    prs: 5,
    filesTouched: 16,
    story: "Small sequenced cleanup PRs reduce component divergence.",
    signal: {
      tone: "good",
      label: "continue",
      evidence: "Merged PRs #169, #171, #173 all cite issue #92.",
    },
  },
];

const interventions: ReadonlyArray<Intervention> = [
  {
    title: "Review Ivan's assignment before judging pace.",
    evidence: "One 842-line PR in an unfamiliar area has waited 46h for review.",
    action: "Split or pair on PR #177; decide whether this task was underspecified.",
    tone: "danger",
  },
  {
    title: "Clarify checkout scope.",
    evidence: "Checkout work now touches shared form state beyond the original copy fix.",
    action: "Manager should approve expanded scope or cut it back.",
    tone: "process",
  },
  {
    title: "Ask why reporting work has no priority link.",
    evidence: "Noah has two active dashboard PRs without linked issues.",
    action: "Attach priority evidence or pause the workstream.",
    tone: "process",
  },
];

const toneSymbol: Record<SignalTone, string> = {
  good: "◆",
  process: "◇",
  danger: "!",
  muted: "-",
};

const totalActivePrs = teamMembers.reduce((sum, member) => sum + member.activePrs, 0);
const totalMergedPrs = teamMembers.reduce((sum, member) => sum + member.mergedPrs, 0);
const totalLinesChanged = teamMembers.reduce((sum, member) => sum + member.linesChanged, 0);
const averageReviewWait =
  teamMembers.reduce((sum, member) => sum + member.reviewWaitHours, 0) / teamMembers.length;

export function NarratorPage() {
  return (
    <main className="narrator-shell h-full overflow-auto">
      <div className="workbench-frame narrator-frame">
        <header className="narrator-header">
          <div>
            <p className="eyebrow">narrator sidecar</p>
            <h1 className="text-foreground font-semibold">Frontend Team Monitor</h1>
          </div>
          <p className="lede">
            Read-only GitHub activity panel. Mock data today; GitHub adapter next.
          </p>
        </header>

        <StatGrid className="narrator-stats">
          <StatCell label="active PRs" value={String(totalActivePrs)} tone="process" />
          <StatCell label="merged 7d" value={String(totalMergedPrs)} tone="good" />
          <StatCell label="lines changed" value={totalLinesChanged.toLocaleString("en-US")} />
          <StatCell
            label="avg review wait"
            value={`${Math.round(averageReviewWait)}h`}
            tone="danger"
          />
        </StatGrid>

        <div className="narrator-grid">
          <Panel className="narrator-team-panel">
            <PanelHeader>
              <PanelTitle>Team</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <StackList>
                {teamMembers.map((member) => (
                  <StackRow
                    key={member.githubLogin}
                    marker={toneSymbol[member.signal.tone]}
                    title={
                      <span className="narrator-person-title">
                        <span>{member.name}</span>
                        <span className="tone-muted">@{member.githubLogin}</span>
                      </span>
                    }
                    meta={member.focus}
                    summary={member.signal.evidence}
                    tags={
                      <>
                        <Token tone="process" label="active" value={String(member.activePrs)} />
                        <Token tone="good" label="merged" value={String(member.mergedPrs)} />
                        <Token label="lines" value={member.linesChanged.toLocaleString("en-US")} />
                        <Token
                          tone={member.signal.tone}
                          label="signal"
                          value={member.signal.label}
                        />
                      </>
                    }
                  />
                ))}
              </StackList>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Workstreams</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <StackList>
                {workstreams.map((workstream) => (
                  <StackRow
                    key={workstream.name}
                    marker={toneSymbol[workstream.signal.tone]}
                    title={workstream.name}
                    meta={workstream.owner}
                    summary={workstream.story}
                    tags={
                      <>
                        <Token label="prs" value={String(workstream.prs)} />
                        <Token label="files" value={String(workstream.filesTouched)} />
                        <Token
                          tone={workstream.signal.tone}
                          label="action"
                          value={workstream.signal.label}
                        />
                      </>
                    }
                  />
                ))}
              </StackList>
            </PanelBody>
          </Panel>

          <Panel className="narrator-interventions">
            <PanelHeader>
              <PanelTitle>Intervention Queue</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <div className="narrator-intervention-list">
                {interventions.map((intervention) => (
                  <section className="narrator-intervention" key={intervention.title}>
                    <StatusMark symbol={toneSymbol[intervention.tone]} tone={intervention.tone}>
                      {intervention.title}
                    </StatusMark>
                    <p className="stack-row-summary">{intervention.evidence}</p>
                    <p>{intervention.action}</p>
                  </section>
                ))}
              </div>
            </PanelBody>
          </Panel>
        </div>
      </div>
    </main>
  );
}
