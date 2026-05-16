import * as Loom from "@loom/loom";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Panel, PanelBody, PanelHeader, PanelTitle } from "@/components/ui/panel";
import { StatCell, StatGrid } from "@/components/ui/stat-grid";
import { Token } from "@/components/ui/token";
import { type ActivityCell, NarratorActivityNode } from "@/narrator/activity-node";

interface Selection {
  readonly memberId: string;
  readonly dateId: string;
}

const initialSelection: Selection = { memberId: "mara", dateId: "2026-05-11" };

function flagsFor(cell: ActivityCell): ReadonlyArray<string> {
  const flags: Array<string> = [];
  if (cell.opened > 0) flags.push(`${cell.opened} opened`);
  if (cell.merged > 0) flags.push(`${cell.merged} merged`);
  if (cell.redCi > 0) flags.push(`${cell.redCi} red CI`);
  if (cell.draft > 0) flags.push(`${cell.draft} draft`);
  if (cell.stale > 0) flags.push(`${cell.stale} stale`);
  if (cell.branchOnly > 0) flags.push(`${cell.branchOnly} branch`);
  return flags;
}

function plural(count: number, singular: string, pluralLabel = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

function labelsFor(
  cell: ActivityCell,
): ReadonlyArray<{ readonly label: string; readonly tone: string }> {
  const labels: Array<{ readonly label: string; readonly tone: string }> = [];
  if (cell.prsTouched > 0) labels.push({ label: plural(cell.prsTouched, "PR"), tone: "" });
  if (cell.commits > 0) labels.push({ label: plural(cell.commits, "commit"), tone: "" });
  if (cell.reviews > 0) labels.push({ label: plural(cell.reviews, "review"), tone: "tone-good" });
  if (cell.comments > 0)
    labels.push({ label: plural(cell.comments, "comment"), tone: "tone-muted" });
  for (const flag of flagsFor(cell)) {
    labels.push({
      label: flag,
      tone: flag.includes("red") || flag.includes("stale") ? "tone-danger" : "tone-process",
    });
  }
  return labels;
}

export const NarratorPage = observer(function NarratorPage() {
  const activitySnapshot = Loom.React.useNode(NarratorActivityNode, Loom.Args.none);
  const node = activitySnapshot.node;
  const snapshot = activitySnapshot.result;
  const [selection, setSelection] = useState<Selection>(initialSelection);
  const selectedActivity = node.activityFor(selection.memberId, selection.dateId);
  const selectedMember = node.memberById(selection.memberId);
  const selectedDate = node.dateById(selection.dateId);
  const totals = node.totals;

  return (
    <>
      <div className="narrator-source-strip">
        <span>{snapshot.sourceLabel}</span>
        <span>teammates as rows</span>
        <span>dates as columns</span>
      </div>
      <StatGrid className="narrator-stats">
        <StatCell label="window" value={snapshot.windowLabel} />
        <StatCell label="PR touches" value={String(totals.prsTouched)} tone="process" />
        <StatCell label="commits" value={String(totals.commits)} />
        <StatCell label="reviews" value={String(totals.reviews)} tone="good" />
      </StatGrid>

      <div className="narrator-matrix-layout">
        <Panel className="narrator-matrix-panel">
          <PanelHeader>
            <PanelTitle>Daily Matrix</PanelTitle>
          </PanelHeader>
          <PanelBody>
            <div className="narrator-matrix-scroll">
              <table className="narrator-matrix">
                <thead>
                  <tr>
                    <th scope="col" className="narrator-person-col">
                      teammate
                    </th>
                    {snapshot.dates.map((date) => (
                      <th scope="col" key={date.id}>
                        <span>{date.weekday}</span>
                        <span>{date.label}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {snapshot.teamMembers.map((member) => {
                    const memberCells = node.memberActivity(member.id);
                    return (
                      <tr key={member.id}>
                        <th scope="row" className="narrator-member-cell">
                          <span className="narrator-member-line narrator-member-name">
                            {member.name}
                          </span>
                          <span className="narrator-member-line tone-muted">
                            @{member.githubLogin}
                          </span>
                          <span className="narrator-member-line tone-muted">
                            {plural(node.sum(memberCells, "prsTouched"), "PR")}
                          </span>
                          <span className="narrator-member-line tone-muted">
                            {plural(node.sum(memberCells, "commits"), "commit")}
                          </span>
                          <span className="narrator-member-line tone-muted">
                            {plural(node.sum(memberCells, "reviews"), "review")}
                          </span>
                        </th>
                        {snapshot.dates.map((date) => {
                          const cell = node.activityFor(member.id, date.id);
                          const labels = cell === undefined ? [] : labelsFor(cell);
                          const selected =
                            selection.memberId === member.id && selection.dateId === date.id;
                          return (
                            <td key={date.id}>
                              <button
                                type="button"
                                className={`narrator-activity-cell ${
                                  cell === undefined ? "narrator-activity-empty" : ""
                                } ${selected ? "narrator-activity-selected" : ""}`}
                                onClick={() =>
                                  setSelection({ memberId: member.id, dateId: date.id })
                                }
                              >
                                {cell === undefined ? (
                                  <span>-</span>
                                ) : (
                                  <span className="narrator-cell-labels">
                                    {labels.map((item) => (
                                      <span
                                        className={`narrator-cell-label ${item.tone}`}
                                        key={item.label}
                                      >
                                        {item.label}
                                      </span>
                                    ))}
                                  </span>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </PanelBody>
        </Panel>

        <Panel className="narrator-detail-panel">
          <PanelHeader>
            <PanelTitle>Cell Detail</PanelTitle>
          </PanelHeader>
          <PanelBody>
            <section className="narrator-detail">
              <div>
                <h2 className="text-foreground font-semibold">
                  {selectedMember.name} · {selectedDate.weekday} {selectedDate.label}
                </h2>
                <p className="tone-muted">@{selectedMember.githubLogin}</p>
              </div>

              {selectedActivity === undefined ? (
                <p className="tone-muted">No visible GitHub activity in this mock snapshot.</p>
              ) : (
                <>
                  <div className="narrator-detail-tokens">
                    <Token label="prs" value={String(selectedActivity.prsTouched)} />
                    <Token label="commits" value={String(selectedActivity.commits)} />
                    <Token label="reviews" value={String(selectedActivity.reviews)} />
                    <Token label="comments" value={String(selectedActivity.comments)} />
                    <Token label="files" value={String(selectedActivity.filesTouched)} />
                    <Token
                      label="lines"
                      value={`+${selectedActivity.linesAdded} -${selectedActivity.linesDeleted}`}
                    />
                  </div>
                  <div className="narrator-detail-tokens">
                    {flagsFor(selectedActivity).map((flag) => (
                      <Token
                        key={flag}
                        tone={flag.includes("red") || flag.includes("stale") ? "danger" : "process"}
                        value={flag}
                      />
                    ))}
                  </div>
                  <div className="narrator-record-list">
                    {selectedActivity.records.map((record) => (
                      <article className="narrator-record" key={record.title}>
                        <h3>{record.title}</h3>
                        <p className="tone-muted">{record.detail}</p>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
});
