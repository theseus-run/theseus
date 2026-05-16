import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import type {
  ActorDayCell,
  ActorDayDetail,
  ActorDayMatrix,
  NarratorActorId,
} from "@theseus.run/core/Narrator";
import { Network, Table2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { narratorClient } from "@/lib/narrator-rpc-client";

function RootShell() {
  return (
    <main className="min-h-dvh bg-[#202020] p-4 text-foreground lg:p-6">
      <Outlet />
    </main>
  );
}

const densityMarkers = Array.from({ length: 28 }, (_, index) => `density-${index}`);

interface SelectedCell {
  readonly actorId: NarratorActorId;
  readonly date: string;
}

const cellKey = (actorId: NarratorActorId, date: string): string => `${actorId}:${date}`;

const formatCoverage = (coverage: ActorDayCell["coverage"]): string =>
  coverage.replaceAll("_", " ");

const factsForCell = (cell: ActorDayCell): number => cell.counts.factsObserved;

function MiniBars({ matrix }: { readonly matrix: ActorDayMatrix | null }) {
  const facts = matrix?.cells.reduce((sum, cell) => sum + factsForCell(cell), 0) ?? 0;
  const signals = matrix?.cells.reduce((sum, cell) => sum + cell.signals.length, 0) ?? 0;
  const coverageGaps =
    matrix?.cells.filter(
      (cell) => cell.coverage !== "observed" && cell.coverage !== "no_visible_activity",
    ).length ?? 0;
  const rows = [
    ["facts", "source-backed", facts],
    ["signals", "evidence-backed", signals],
    ["coverage", "known gaps", coverageGaps],
    ["hypotheses", "not emitted", 0],
  ] as const;

  return (
    <div className="grid gap-4">
      {rows.map(([label, meta, value]) => (
        <div className="grid gap-1.5" key={label}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium text-foreground">{label}</p>
              <p className="text-muted-foreground text-xs">{meta}</p>
            </div>
            <span className="text-muted-foreground">{value}</span>
          </div>
          <div className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-1">
            {densityMarkers.map((marker, index) => (
              <span
                className={index < Math.min(value, 28) ? "h-1.5 bg-foreground" : "h-1.5 bg-muted"}
                key={marker}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MatrixTable({
  matrix,
  selected,
  onSelect,
}: {
  readonly matrix: ActorDayMatrix;
  readonly selected: SelectedCell | null;
  readonly onSelect: (cell: SelectedCell) => void;
}) {
  const cells = useMemo(
    () => new Map(matrix.cells.map((cell) => [cellKey(cell.actorId, cell.date), cell])),
    [matrix],
  );

  return (
    <Table className="min-w-[62rem] table-fixed border-collapse">
      <TableHeader>
        <TableRow>
          <TableHead className="w-28 px-4">Actor</TableHead>
          {matrix.dates.map((date) => (
            <TableHead className="px-3" key={date}>
              {date.slice(5)}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {matrix.actors.map((actor) => (
          <TableRow key={actor.actorId}>
            <TableCell className="px-4 font-medium text-foreground">{actor.displayName}</TableCell>
            {matrix.dates.map((date) => {
              const cell = cells.get(cellKey(actor.actorId, date));
              if (cell === undefined) return <TableCell key={date}>-</TableCell>;
              const isSelected = selected?.actorId === cell.actorId && selected.date === cell.date;
              return (
                <TableCell className="px-3 py-3 align-top" key={date}>
                  <button
                    className={[
                      "grid min-h-28 w-full grid-rows-[1.25rem_1.25rem_1.25rem_1.25rem] gap-1 border border-border bg-card p-2 text-left",
                      isSelected ? "border-foreground" : "",
                    ].join(" ")}
                    onClick={() => onSelect({ actorId: cell.actorId, date: cell.date })}
                    type="button"
                  >
                    <span className="truncate font-medium text-foreground">
                      {cell.counts.changeRequestsTouched} PR · {factsForCell(cell)} facts
                    </span>
                    <span className="truncate text-muted-foreground text-xs">
                      +{cell.counts.linesAdded} / -{cell.counts.linesDeleted}
                    </span>
                    <span className="truncate text-muted-foreground text-xs">
                      {formatCoverage(cell.coverage)}
                    </span>
                    <span
                      className={
                        cell.signals.length > 0
                          ? "truncate text-good text-xs"
                          : "select-none truncate text-transparent text-xs"
                      }
                    >
                      {cell.signals[0]?.label ?? "no signal"}
                    </span>
                  </button>
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function HomePage() {
  const [matrix, setMatrix] = useState<ActorDayMatrix | null>(null);
  const [selected, setSelected] = useState<SelectedCell | null>(null);
  const [detail, setDetail] = useState<ActorDayDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    narratorClient
      .getActorDayMatrix({})
      .then((nextMatrix) => {
        if (cancelled) return;
        setMatrix(nextMatrix);
        setError(null);
        const firstCell = nextMatrix.cells[0];
        if (firstCell !== undefined) {
          setSelected({ actorId: firstCell.actorId, date: firstCell.date });
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Narrator RPC failed");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selected === null) return;
    let cancelled = false;
    narratorClient
      .getActorDayDetail(selected)
      .then((nextDetail) => {
        if (cancelled) return;
        setDetail(nextDetail);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Narrator RPC failed");
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-2rem)] max-w-[1640px] grid-cols-[3.75rem_1fr] overflow-hidden border border-border bg-background shadow-[0_24px_80px_rgb(0_0_0/0.42)] lg:min-h-[calc(100dvh-3rem)]">
      <aside className="grid min-h-0 grid-rows-[4.75rem_1fr] border-border border-r bg-[#070708]">
        <div className="flex items-center justify-center border-border border-b">
          <Network className="size-5 text-foreground" />
        </div>
        <nav className="flex flex-col items-center gap-2 px-2 py-3">
          <button
            aria-label="Narrator matrix"
            className="flex size-9 items-center justify-center border border-border bg-card text-foreground"
            type="button"
          >
            <Table2 className="size-4" />
          </button>
        </nav>
      </aside>

      <div className="grid min-w-0 grid-rows-[4.75rem_1fr]">
        <header className="flex min-w-0 items-center justify-between gap-4 border-border border-b bg-[#070708] px-5">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="font-medium text-sm">Narrator</h1>
              <p className="text-muted-foreground text-xs">coherence workstation</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <span>{matrix?.sourceCoverage[0]?.sourceType ?? "mock"}</span>
            <span className="text-border">/</span>
            <span>server projection</span>
          </div>
        </header>

        <section className="min-w-0 overflow-auto p-5">
          <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
            <Card className="min-w-0">
              <CardHeader className="min-h-20 flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-2xl">Actor Day Matrix</CardTitle>
                  <p className="mt-2 text-muted-foreground text-sm">
                    Source-backed facts, compact signals, explicit coverage.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                {error !== null ? (
                  <p className="mx-5 mb-5 border border-bad p-3 text-bad">{error}</p>
                ) : matrix === null ? (
                  <p className="px-5 pb-5 text-muted-foreground">Loading Narrator projection...</p>
                ) : (
                  <MatrixTable matrix={matrix} onSelect={setSelected} selected={selected} />
                )}
              </CardContent>
            </Card>

            <div className="grid content-start gap-5">
              <Card>
                <CardHeader>
                  <CardTitle>Evidence Mix</CardTitle>
                </CardHeader>
                <CardContent>
                  <MiniBars matrix={matrix} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Inspection</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-5">
                  <section className="grid gap-1">
                    <h2 className="font-medium">Facts</h2>
                    <p className="text-muted-foreground">
                      {detail === null
                        ? "Select a cell."
                        : `${detail.facts.length} source-backed observations.`}
                    </p>
                  </section>
                  <section className="grid gap-1">
                    <h2 className="font-medium">Signals</h2>
                    <p className="text-muted-foreground">
                      {detail === null
                        ? "Evidence-backed interpretations render here."
                        : detail.signals.map((signal) => signal.label).join(", ") || "No signals."}
                    </p>
                  </section>
                  <section className="grid gap-1">
                    <h2 className="font-medium">Hypotheses</h2>
                    <p className="text-muted-foreground">
                      {detail === null
                        ? "Optional analysis lane. Not a fact lane."
                        : `${detail.hypotheses.length} emitted.`}
                    </p>
                  </section>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Source Coverage</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {(matrix?.sourceCoverage ?? []).map((source) => (
                    <div className="flex items-center justify-between gap-3" key={source.sourceId}>
                      <span className="text-foreground">{source.sourceId}</span>
                      <span className="text-good">{source.sourceType}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

const rootRoute = createRootRoute({
  component: RootShell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

const routeTree = rootRoute.addChildren([indexRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
