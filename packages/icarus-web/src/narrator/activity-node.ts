import * as Loom from "@loom/loom";

export interface TeamMember {
  readonly id: string;
  readonly name: string;
  readonly githubLogin: string;
}

export interface ActivityDate {
  readonly id: string;
  readonly label: string;
  readonly weekday: string;
}

export interface ActivityRecord {
  readonly title: string;
  readonly detail: string;
}

export interface ActivityCell {
  readonly memberId: string;
  readonly dateId: string;
  readonly prsTouched: number;
  readonly commits: number;
  readonly reviews: number;
  readonly comments: number;
  readonly opened: number;
  readonly merged: number;
  readonly stale: number;
  readonly redCi: number;
  readonly draft: number;
  readonly branchOnly: number;
  readonly filesTouched: number;
  readonly linesAdded: number;
  readonly linesDeleted: number;
  readonly records: ReadonlyArray<ActivityRecord>;
}

export interface ActivityTotals {
  readonly prsTouched: number;
  readonly commits: number;
  readonly reviews: number;
  readonly comments: number;
}

export interface NarratorActivitySnapshot {
  readonly sourceLabel: string;
  readonly windowLabel: string;
  readonly teamMembers: ReadonlyArray<TeamMember>;
  readonly dates: ReadonlyArray<ActivityDate>;
  readonly activity: ReadonlyArray<ActivityCell>;
}

type NarratorActivityDeps = object;

export type ActivityMetricField = {
  readonly [K in keyof ActivityCell]: ActivityCell[K] extends number ? K : never;
}[keyof ActivityCell];

const narratorActivitySnapshot: NarratorActivitySnapshot = {
  sourceLabel: "normalized server snapshot",
  windowLabel: "7 days",
  teamMembers: [
    { id: "mara", name: "Mara", githubLogin: "mara-ui" },
    { id: "ivan", name: "Ivan", githubLogin: "ivan-fe" },
    { id: "lea", name: "Lea", githubLogin: "lea-design" },
    { id: "noah", name: "Noah", githubLogin: "noah-web" },
  ],
  dates: [
    { id: "2026-05-11", label: "May 11", weekday: "Mon" },
    { id: "2026-05-10", label: "May 10", weekday: "Sun" },
    { id: "2026-05-09", label: "May 09", weekday: "Sat" },
    { id: "2026-05-08", label: "May 08", weekday: "Fri" },
    { id: "2026-05-07", label: "May 07", weekday: "Thu" },
    { id: "2026-05-06", label: "May 06", weekday: "Wed" },
    { id: "2026-05-05", label: "May 05", weekday: "Tue" },
  ],
  activity: [
    {
      memberId: "mara",
      dateId: "2026-05-11",
      prsTouched: 3,
      commits: 5,
      reviews: 2,
      comments: 4,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 1,
      branchOnly: 0,
      filesTouched: 12,
      linesAdded: 420,
      linesDeleted: 80,
      records: [
        { title: "PR #184 Checkout copy", detail: "3 commits, comments answered, CI passing." },
        { title: "PR #186 Shared form validation", detail: "Opened as draft." },
        { title: "Review #177 Analytics table", detail: "Requested smaller table-state diff." },
      ],
    },
    {
      memberId: "mara",
      dateId: "2026-05-10",
      prsTouched: 1,
      commits: 2,
      reviews: 0,
      comments: 1,
      opened: 0,
      merged: 1,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 5,
      linesAdded: 120,
      linesDeleted: 40,
      records: [{ title: "PR #181 Checkout labels", detail: "Merged after copy review." }],
    },
    {
      memberId: "mara",
      dateId: "2026-05-08",
      prsTouched: 2,
      commits: 3,
      reviews: 1,
      comments: 3,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 1,
      draft: 0,
      branchOnly: 0,
      filesTouched: 9,
      linesAdded: 310,
      linesDeleted: 60,
      records: [{ title: "PR #179 Checkout summary", detail: "CI failed on visual snapshot." }],
    },
    {
      memberId: "ivan",
      dateId: "2026-05-11",
      prsTouched: 1,
      commits: 0,
      reviews: 0,
      comments: 1,
      opened: 0,
      merged: 0,
      stale: 1,
      redCi: 1,
      draft: 0,
      branchOnly: 0,
      filesTouched: 18,
      linesAdded: 842,
      linesDeleted: 210,
      records: [{ title: "PR #177 Analytics table", detail: "No push today; CI still red." }],
    },
    {
      memberId: "ivan",
      dateId: "2026-05-10",
      prsTouched: 1,
      commits: 4,
      reviews: 0,
      comments: 2,
      opened: 0,
      merged: 0,
      stale: 0,
      redCi: 1,
      draft: 0,
      branchOnly: 0,
      filesTouched: 18,
      linesAdded: 300,
      linesDeleted: 140,
      records: [{ title: "PR #177 Analytics table", detail: "Pushed table virtualization patch." }],
    },
    {
      memberId: "ivan",
      dateId: "2026-05-09",
      prsTouched: 1,
      commits: 2,
      reviews: 0,
      comments: 1,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 11,
      linesAdded: 180,
      linesDeleted: 20,
      records: [{ title: "PR #177 Analytics table", detail: "Opened for review." }],
    },
    {
      memberId: "lea",
      dateId: "2026-05-11",
      prsTouched: 2,
      commits: 3,
      reviews: 1,
      comments: 2,
      opened: 0,
      merged: 1,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 6,
      linesAdded: 90,
      linesDeleted: 30,
      records: [{ title: "PR #183 Button states", detail: "Merged after review." }],
    },
    {
      memberId: "lea",
      dateId: "2026-05-10",
      prsTouched: 1,
      commits: 1,
      reviews: 1,
      comments: 1,
      opened: 0,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 3,
      linesAdded: 55,
      linesDeleted: 20,
      records: [{ title: "Review #181 Checkout labels", detail: "Approved copy-only diff." }],
    },
    {
      memberId: "lea",
      dateId: "2026-05-09",
      prsTouched: 1,
      commits: 2,
      reviews: 2,
      comments: 4,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 7,
      linesAdded: 210,
      linesDeleted: 80,
      records: [{ title: "PR #182 Select cleanup", detail: "Opened and reviewed two peer PRs." }],
    },
    {
      memberId: "lea",
      dateId: "2026-05-08",
      prsTouched: 2,
      commits: 1,
      reviews: 2,
      comments: 3,
      opened: 0,
      merged: 1,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 4,
      linesAdded: 44,
      linesDeleted: 10,
      records: [{ title: "PR #173 Token cleanup", detail: "Merged small component cleanup." }],
    },
    {
      memberId: "noah",
      dateId: "2026-05-11",
      prsTouched: 2,
      commits: 6,
      reviews: 0,
      comments: 2,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 1,
      branchOnly: 0,
      filesTouched: 16,
      linesAdded: 610,
      linesDeleted: 220,
      records: [
        { title: "PR #185 Dashboard shell", detail: "Opened draft." },
        { title: "PR #180 Reporting filters", detail: "Pushed filter-state update." },
      ],
    },
    {
      memberId: "noah",
      dateId: "2026-05-09",
      prsTouched: 1,
      commits: 2,
      reviews: 0,
      comments: 1,
      opened: 0,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 1,
      filesTouched: 5,
      linesAdded: 130,
      linesDeleted: 70,
      records: [{ title: "branch dashboard-filter-spike", detail: "Branch activity without PR." }],
    },
    {
      memberId: "noah",
      dateId: "2026-05-08",
      prsTouched: 2,
      commits: 4,
      reviews: 0,
      comments: 2,
      opened: 1,
      merged: 0,
      stale: 0,
      redCi: 1,
      draft: 0,
      branchOnly: 0,
      filesTouched: 14,
      linesAdded: 400,
      linesDeleted: 200,
      records: [{ title: "PR #180 Reporting filters", detail: "Opened; CI failed once." }],
    },
    {
      memberId: "noah",
      dateId: "2026-05-07",
      prsTouched: 1,
      commits: 1,
      reviews: 1,
      comments: 1,
      opened: 0,
      merged: 0,
      stale: 0,
      redCi: 0,
      draft: 0,
      branchOnly: 0,
      filesTouched: 3,
      linesAdded: 80,
      linesDeleted: 40,
      records: [{ title: "Review #173 Token cleanup", detail: "Left one review comment." }],
    },
  ],
};

function sum(items: ReadonlyArray<ActivityCell>, field: ActivityMetricField): number {
  return items.reduce((total, item) => total + item[field], 0);
}

const NarratorActivityNodeSpec = Loom.resourceSpec<
  Loom.Args.None,
  NarratorActivityDeps,
  NarratorActivitySnapshot
>({
  tag: Loom.tag("narrator/activity-snapshot"),
  key: () => Loom.Keys.singleton,
  dependencies: () => ({}),
  driver: Loom.asyncDriver<
    Loom.LoomNode<Loom.Args.None, NarratorActivityDeps, NarratorActivitySnapshot>,
    NarratorActivityDeps,
    NarratorActivitySnapshot,
    Loom.Args.None
  >({
    acquire: () => narratorActivitySnapshot,
  }),
});

export class NarratorActivityNode extends NarratorActivityNodeSpec {
  get totals(): ActivityTotals {
    return {
      prsTouched: sum(this.result.activity, "prsTouched"),
      commits: sum(this.result.activity, "commits"),
      reviews: sum(this.result.activity, "reviews"),
      comments: sum(this.result.activity, "comments"),
    };
  }

  activityFor(memberId: string, dateId: string): ActivityCell | undefined {
    return this.result.activity.find(
      (cell) => cell.memberId === memberId && cell.dateId === dateId,
    );
  }

  memberActivity(memberId: string): ReadonlyArray<ActivityCell> {
    return this.result.activity.filter((cell) => cell.memberId === memberId);
  }

  memberById(memberId: string): TeamMember {
    const member = this.result.teamMembers.find((candidate) => candidate.id === memberId);
    if (member === undefined) throw new Error(`Unknown team member: ${memberId}`);
    return member;
  }

  dateById(dateId: string): ActivityDate {
    const date = this.result.dates.find((candidate) => candidate.id === dateId);
    if (date === undefined) throw new Error(`Unknown activity date: ${dateId}`);
    return date;
  }

  sum(items: ReadonlyArray<ActivityCell>, field: ActivityMetricField): number {
    return sum(items, field);
  }
}
