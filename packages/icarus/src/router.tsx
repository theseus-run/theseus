import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type PaginationState,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import type {
  ActorDayCell,
  ActorDayDetail,
  ActorDayMatrix,
  FactEventType,
  FactTablePage,
  FactTableQuery,
  FactTableRow,
  NarratorActorId,
} from "@theseus.run/core/Narrator";
import { ArrowDown, ArrowUp, Database, ExternalLink, Network, Table2 } from "lucide-react";
import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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

interface IcarusProjectionState {
  readonly matrix: ActorDayMatrix | null;
  readonly selected: SelectedCell | null;
  readonly detail: ActorDayDetail | null;
  readonly error: string | null;
  readonly setSelected: (cell: SelectedCell) => void;
}

type IcarusSection = "overview" | "facts";

interface FactFilters {
  readonly search: string;
  readonly actorId: NarratorActorId | "";
  readonly eventType: FactEventType | "";
  readonly sourceId: string;
  readonly startDate: string;
  readonly endDate: string;
}

type FactSort = NonNullable<FactTableQuery["sort"]>;

const cellKey = (actorId: NarratorActorId, date: string): string => `${actorId}:${date}`;

const formatToken = (value: string): string => value.replaceAll("_", " ");

const formatCoverage = (coverage: ActorDayCell["coverage"]): string => formatToken(coverage);

const factsForCell = (cell: ActorDayCell): number => cell.counts.factsObserved;

const signalPriority = (cell: ActorDayCell): number => {
  if (cell.signals.some((signal) => signal.signalType === "blocked_verification")) return 400;
  if (cell.signals.length > 0) return 300;
  if (cell.coverage !== "observed" && cell.coverage !== "no_visible_activity") return 200;
  if (cell.counts.factsObserved > 0) return 100 + cell.counts.factsObserved;
  return 0;
};

const selectDefaultCell = (matrix: ActorDayMatrix): SelectedCell | null => {
  let selected: ActorDayCell | undefined;
  let selectedPriority = -1;
  for (const cell of matrix.cells) {
    const priority = signalPriority(cell);
    if (priority > selectedPriority) {
      selected = cell;
      selectedPriority = priority;
    }
  }
  if (selected === undefined) return null;
  return { actorId: selected.actorId, date: selected.date };
};

const formatDateTimeParts = (iso: string): { readonly date: string; readonly time: string } => ({
  date: iso.slice(0, 10),
  time: iso.slice(11, 16),
});

const factRowStatsLabel = (row: FactTableRow): string => {
  if (row.filesChanged === null || row.linesAdded === null || row.linesDeleted === null) return "";
  return `${row.filesChanged} files, +${row.linesAdded} / -${row.linesDeleted}`;
};

const sourceLabel = (row: FactTableRow): string => `${row.sourceType}:${row.sourceId}`;

const sourceObjectLabel = (row: FactTableRow): string =>
  `${row.sourceObjectType}:${row.sourceObjectId}`;

const factColumnClassName = (columnId: string): string => {
  switch (columnId) {
    case "actor":
      return "w-[11rem]";
    case "eventType":
      return "w-[11rem]";
    case "artifact":
      return "w-[24rem]";
    case "source":
      return "w-[18rem]";
    case "stats":
      return "w-[10rem]";
    case "occurredAt":
    case "observedAt":
      return "w-[9rem]";
    default:
      return "";
  }
};

function DateTimeCell({ iso }: { readonly iso: string }) {
  const parts = formatDateTimeParts(iso);
  return (
    <span className="grid h-11 content-center">
      <span className="tabular-nums text-foreground">{parts.date}</span>
      <span className="tabular-nums text-muted-foreground text-xs">{parts.time}</span>
    </span>
  );
}

function DetailField({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | number | null | undefined;
}) {
  return (
    <div className="grid gap-1 border-border border-b py-2 last:border-b-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="break-all text-foreground">{value ?? "-"}</dd>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3 border border-border bg-card p-4">
      <h3 className="font-medium text-foreground">{title}</h3>
      <dl className="grid">{children}</dl>
    </section>
  );
}

function DetailLink({
  href,
  children,
}: {
  readonly href: string | null | undefined;
  readonly children: React.ReactNode;
}) {
  if (href == null) return null;
  return (
    <Button asChild size="sm" variant="outline">
      <a href={href} rel="noreferrer" target="_blank">
        <ExternalLink data-icon="inline-start" />
        {children}
      </a>
    </Button>
  );
}

function FactDetailSheet({
  fact,
  onClose,
}: {
  readonly fact: FactTableRow | null;
  readonly onClose: () => void;
}) {
  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open={fact !== null}
    >
      <SheetContent className="w-[34rem] max-w-[calc(100vw-2rem)] sm:max-w-none" side="right">
        {fact === null ? null : (
          <>
            <SheetHeader className="border-border border-b pr-12">
              <SheetTitle>Fact Detail</SheetTitle>
              <SheetDescription className="break-all">
                {fact.artifactTitle ?? fact.artifactId}
              </SheetDescription>
            </SheetHeader>

            <div className="grid min-h-0 gap-4 overflow-auto px-4 pb-4">
              <div className="flex flex-wrap gap-2">
                <Badge className="rounded-none border-border bg-transparent text-foreground">
                  {formatToken(fact.eventType)}
                </Badge>
                <Badge className="rounded-none border-border bg-transparent text-muted-foreground">
                  {fact.sourceType}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                <DetailLink href={fact.artifactUrl}>Open artifact</DetailLink>
                <DetailLink href={fact.sourceUrl}>Open source object</DetailLink>
              </div>

              <DetailSection title="Fact">
                <DetailField label="Fact ID" value={fact.factId} />
                <DetailField label="Event Type" value={fact.eventType} />
                <DetailField label="Occurred At" value={fact.occurredAt} />
                <DetailField label="Observed At" value={fact.observedAt} />
              </DetailSection>

              <DetailSection title="Actor">
                <DetailField label="Actor" value={fact.actorName} />
                <DetailField label="Actor ID" value={fact.actorId} />
              </DetailSection>

              <DetailSection title="Artifact">
                <DetailField label="Title" value={fact.artifactTitle} />
                <DetailField label="Artifact ID" value={fact.artifactId} />
                <DetailField label="Artifact Type" value={fact.artifactType} />
                <DetailField label="Artifact URL" value={fact.artifactUrl} />
              </DetailSection>

              <DetailSection title="Source">
                <DetailField label="Source" value={sourceLabel(fact)} />
                <DetailField label="Source ID" value={fact.sourceId} />
                <DetailField label="Source Type" value={fact.sourceType} />
                <DetailField label="Object Type" value={fact.sourceObjectType} />
                <DetailField label="Object ID" value={fact.sourceObjectId} />
                <DetailField label="Source URL" value={fact.sourceUrl} />
              </DetailSection>

              <DetailSection title="Stats">
                <DetailField label="Files Changed" value={fact.filesChanged} />
                <DetailField label="Lines Added" value={fact.linesAdded} />
                <DetailField label="Lines Deleted" value={fact.linesDeleted} />
              </DetailSection>

              <section className="grid gap-3 border border-border bg-card p-4">
                <h3 className="font-medium text-foreground">Raw Row Payload</h3>
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all border border-border bg-background p-3 text-muted-foreground text-xs">
                  {JSON.stringify(fact, null, 2)}
                </pre>
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

const selectControlClassName =
  "h-9 min-w-0 border border-border bg-background px-3 text-foreground text-sm outline-none focus-visible:border-foreground disabled:cursor-not-allowed disabled:opacity-50";

const pageSizeOptions = [25, 50, 100] as const;

const emptyFactFilters: FactFilters = {
  search: "",
  actorId: "",
  eventType: "",
  sourceId: "",
  startDate: "",
  endDate: "",
};

const factSortFieldForColumn = (columnId: string): FactSort["field"] | null => {
  switch (columnId) {
    case "occurredAt":
      return "occurredAt";
    case "observedAt":
      return "observedAt";
    case "actor":
      return "actor";
    case "eventType":
      return "eventType";
    case "artifact":
      return "artifact";
    case "source":
      return "source";
    default:
      return null;
  }
};

const factSortFromSorting = (sorting: SortingState): FactSort | null => {
  const first = sorting[0];
  if (first === undefined) return null;
  const field = factSortFieldForColumn(first.id);
  if (field === null) return null;
  return {
    field,
    direction: first.desc ? "desc" : "asc",
  };
};

const coverageExplanation = (coverage: ActorDayCell["coverage"]): string => {
  switch (coverage) {
    case "observed":
      return "Source-backed facts exist for this actor and date.";
    case "no_visible_activity":
      return "Source was readable, but no mapped activity was observed.";
    case "source_unavailable":
      return "Configured source could not be read. This is not evidence of no work.";
    case "permission_limited":
      return "Token or source permissions limit the visible evidence.";
    case "actor_unlinked":
      return "Actor has no configured source alias.";
    case "not_configured":
      return "Actor or source is outside the configured POC scope.";
    default: {
      const exhaustive: never = coverage;
      return exhaustive;
    }
  }
};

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

function FactsDataTable({
  page,
  filters,
  isLoading,
  error,
  pagination,
  selectedFactId,
  sorting,
  onFilterChange,
  onPaginationChange,
  onSelectFact,
  onSortingChange,
}: {
  readonly page: FactTablePage | null;
  readonly filters: FactFilters;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly pagination: PaginationState;
  readonly selectedFactId: string | null;
  readonly sorting: SortingState;
  readonly onFilterChange: <K extends keyof FactFilters>(key: K, value: FactFilters[K]) => void;
  readonly onPaginationChange: Dispatch<SetStateAction<PaginationState>>;
  readonly onSelectFact: (fact: FactTableRow) => void;
  readonly onSortingChange: Dispatch<SetStateAction<SortingState>>;
}) {
  const columns = useMemo<Array<ColumnDef<FactTableRow>>>(
    () => [
      {
        id: "actor",
        header: "Actor",
        accessorFn: (row) => row.actorName ?? "",
        cell: ({ row }) => (
          <span className="grid h-11 content-center">
            <span className="truncate text-foreground">{row.original.actorName ?? "-"}</span>
            <span className="truncate text-muted-foreground text-xs">
              {row.original.actorId ?? "unknown actor"}
            </span>
          </span>
        ),
      },
      {
        accessorKey: "eventType",
        header: "Event",
        cell: ({ row }) => (
          <span className="grid h-11 content-center justify-start gap-1">
            <Badge className="w-fit rounded-none border-border bg-transparent text-foreground">
              {formatToken(row.original.eventType)}
            </Badge>
            <span className="truncate text-muted-foreground text-xs">{row.original.factId}</span>
          </span>
        ),
      },
      {
        id: "artifact",
        header: "Artifact",
        accessorFn: (row) => row.artifactTitle ?? row.artifactId,
        cell: ({ row }) => (
          <span className="grid h-11 content-center">
            <span className="truncate text-foreground">
              {row.original.artifactTitle ?? row.original.artifactId}
            </span>
            <span className="truncate text-muted-foreground text-xs">
              {row.original.artifactType}:{row.original.artifactId}
            </span>
          </span>
        ),
      },
      {
        id: "source",
        header: "Source",
        accessorFn: sourceLabel,
        cell: ({ row }) => (
          <span className="grid h-11 content-center">
            <span className="truncate text-foreground">{sourceLabel(row.original)}</span>
            <span className="truncate text-muted-foreground text-xs">
              {sourceObjectLabel(row.original)}
            </span>
          </span>
        ),
      },
      {
        id: "stats",
        header: "Stats",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="grid h-11 content-center text-muted-foreground">
            {factRowStatsLabel(row.original) || "-"}
          </span>
        ),
      },
      {
        accessorKey: "occurredAt",
        header: "Occurred",
        cell: ({ row }) => <DateTimeCell iso={row.original.occurredAt} />,
      },
      {
        accessorKey: "observedAt",
        header: "Observed",
        cell: ({ row }) => <DateTimeCell iso={row.original.observedAt} />,
      },
    ],
    [],
  );

  const table = useReactTable({
    columns,
    data: page === null ? [] : [...page.rows],
    enableMultiSort: false,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.factId,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    onPaginationChange,
    onSortingChange,
    rowCount: page?.totalRowCount ?? 0,
    state: {
      pagination,
      sorting,
    },
  });
  const pageCount = table.getPageCount();
  const pageLabel =
    pageCount <= 0 ? "Page 0 of 0" : `Page ${pagination.pageIndex + 1} of ${pageCount}`;

  return (
    <Card className="min-w-0">
      <CardContent className="p-0">
        <div className="grid gap-3 border-border border-b p-4 lg:grid-cols-[minmax(14rem,1fr)_repeat(5,minmax(8rem,12rem))]">
          <Input
            aria-label="Search facts"
            onChange={(event) => onFilterChange("search", event.target.value)}
            placeholder="Search facts"
            value={filters.search}
          />
          <select
            aria-label="Actor filter"
            className={selectControlClassName}
            onChange={(event) =>
              onFilterChange(
                "actorId",
                event.target.value === "" ? "" : (event.target.value as NarratorActorId),
              )
            }
            value={filters.actorId}
          >
            <option value="">All actors</option>
            {(page?.filterOptions.actors ?? []).map((actor) => (
              <option key={actor.actorId} value={actor.actorId}>
                {actor.displayName}
              </option>
            ))}
          </select>
          <select
            aria-label="Event type filter"
            className={selectControlClassName}
            onChange={(event) =>
              onFilterChange(
                "eventType",
                event.target.value === "" ? "" : (event.target.value as FactEventType),
              )
            }
            value={filters.eventType}
          >
            <option value="">All events</option>
            {(page?.filterOptions.eventTypes ?? []).map((eventType) => (
              <option key={eventType} value={eventType}>
                {formatToken(eventType)}
              </option>
            ))}
          </select>
          <select
            aria-label="Source filter"
            className={selectControlClassName}
            onChange={(event) => onFilterChange("sourceId", event.target.value)}
            value={filters.sourceId}
          >
            <option value="">All sources</option>
            {(page?.filterOptions.sources ?? []).map((source) => (
              <option key={`${source.sourceType}:${source.sourceId}`} value={source.sourceId}>
                {source.sourceType}:{source.sourceId}
              </option>
            ))}
          </select>
          <Input
            aria-label="Start date filter"
            onChange={(event) => onFilterChange("startDate", event.target.value)}
            type="date"
            value={filters.startDate}
          />
          <Input
            aria-label="End date filter"
            onChange={(event) => onFilterChange("endDate", event.target.value)}
            type="date"
            value={filters.endDate}
          />
        </div>

        {error !== null ? (
          <p className="mx-4 mt-4 border border-bad p-3 text-bad">{error}</p>
        ) : null}

        <div className="overflow-auto">
          <Table className="min-w-[92rem] table-fixed border-collapse">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      className={`${factColumnClassName(header.column.id)} px-4`}
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <span
                        className={
                          header.column.getCanSort()
                            ? "inline-flex cursor-pointer select-none items-center gap-2"
                            : ""
                        }
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" ? (
                          <ArrowUp aria-hidden="true" className="size-3.5" />
                        ) : null}
                        {header.column.getIsSorted() === "desc" ? (
                          <ArrowDown aria-hidden="true" className="size-3.5" />
                        ) : null}
                      </span>
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {page === null && isLoading ? (
                <TableRow>
                  <TableCell className="h-16 text-muted-foreground" colSpan={columns.length}>
                    Loading facts...
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell className="h-16 text-muted-foreground" colSpan={columns.length}>
                    No facts match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    aria-selected={row.original.factId === selectedFactId}
                    className={
                      row.original.factId === selectedFactId
                        ? "cursor-pointer bg-muted/60"
                        : "cursor-pointer"
                    }
                    key={row.id}
                    onClick={() => onSelectFact(row.original)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      onSelectFact(row.original);
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        className={`${factColumnClassName(cell.column.id)} px-4 align-middle`}
                        key={cell.id}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t p-4 text-sm">
          <div className="text-muted-foreground">
            {page?.totalRowCount ?? 0} facts
            {isLoading && page !== null ? " / updating" : ""}
          </div>
          <div className="flex items-center gap-3">
            <select
              aria-label="Page size"
              className={selectControlClassName}
              onChange={(event) =>
                onPaginationChange({
                  pageIndex: 0,
                  pageSize: Number(event.target.value),
                })
              }
              value={pagination.pageSize}
            >
              {pageSizeOptions.map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  {pageSize} rows
                </option>
              ))}
            </select>
            <span className="text-muted-foreground">{pageLabel}</span>
            <Button
              disabled={!table.getCanPreviousPage() || isLoading}
              onClick={() => table.previousPage()}
              size="sm"
              type="button"
              variant="outline"
            >
              Previous
            </Button>
            <Button
              disabled={!table.getCanNextPage() || isLoading}
              onClick={() => table.nextPage()}
              size="sm"
              type="button"
              variant="outline"
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function useIcarusProjection(): IcarusProjectionState {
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
        setSelected(selectDefaultCell(nextMatrix));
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

  return {
    matrix,
    selected,
    detail,
    error,
    setSelected,
  };
}

function IcarusFrame({
  activeSection,
  matrix,
  children,
}: {
  readonly activeSection: IcarusSection;
  readonly matrix: ActorDayMatrix | null;
  readonly children: React.ReactNode;
}) {
  const navItems = [
    { section: "overview", href: "/", label: "Overview", icon: Table2 },
    { section: "facts", href: "/facts", label: "Facts", icon: Database },
  ] as const;

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-2rem)] max-w-[1640px] grid-cols-[3.75rem_1fr] overflow-hidden border border-border bg-background shadow-[0_24px_80px_rgb(0_0_0/0.42)] lg:min-h-[calc(100dvh-3rem)]">
      <aside className="grid min-h-0 grid-rows-[4.75rem_1fr] border-border border-r bg-[#070708]">
        <div className="flex items-center justify-center border-border border-b">
          <Network className="size-5 text-foreground" />
        </div>
        <nav className="flex flex-col items-center gap-2 px-2 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.section;
            return (
              <a
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                className={[
                  "flex size-9 items-center justify-center border text-foreground",
                  isActive ? "border-foreground bg-card" : "border-border bg-transparent",
                ].join(" ")}
                href={item.href}
                key={item.section}
                title={item.label}
              >
                <Icon className="size-4" />
              </a>
            );
          })}
        </nav>
      </aside>

      <div className="grid min-w-0 grid-rows-[4.75rem_1fr]">
        <header className="flex min-w-0 items-center justify-between gap-4 border-border border-b bg-[#070708] px-5">
          <div>
            <h1 className="font-medium text-sm">Icarus</h1>
            <p className="text-muted-foreground text-xs">narrator POC</p>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <span>{matrix?.sourceCoverage[0]?.sourceType ?? "mock"}</span>
            <span className="text-border">/</span>
            <span>server projection</span>
          </div>
        </header>

        <section className="min-w-0 overflow-auto p-5">{children}</section>
      </div>
    </div>
  );
}

function OverviewPage() {
  const projection = useIcarusProjection();
  const selectedCell = projection.detail?.cell ?? null;

  useEffect(() => {
    document.title = "Icarus";
  }, []);

  return (
    <IcarusFrame activeSection="overview" matrix={projection.matrix}>
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Card className="min-w-0">
          <CardHeader className="min-h-20 flex-row items-start justify-between">
            <div>
              <CardTitle className="text-2xl">Weekly Coherence View</CardTitle>
              <p className="mt-2 text-muted-foreground text-sm">
                Source-backed facts, compact signals, explicit coverage.
              </p>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {projection.error !== null ? (
              <p className="mx-5 mb-5 border border-bad p-3 text-bad">{projection.error}</p>
            ) : projection.matrix === null ? (
              <p className="px-5 pb-5 text-muted-foreground">Loading Icarus projection...</p>
            ) : (
              <MatrixTable
                matrix={projection.matrix}
                onSelect={projection.setSelected}
                selected={projection.selected}
              />
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Evidence Mix</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniBars matrix={projection.matrix} />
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
                  {projection.detail === null
                    ? "Select a cell."
                    : `${projection.detail.facts.length} source-backed observations.`}
                </p>
              </section>
              <section className="grid gap-1">
                <h2 className="font-medium">Signals</h2>
                <p className="text-muted-foreground">
                  {projection.detail === null
                    ? "Evidence-backed interpretations render here."
                    : projection.detail.signals.map((signal) => signal.label).join(", ") ||
                      "No signals."}
                </p>
              </section>
              <section className="grid gap-1">
                <h2 className="font-medium">Hypotheses</h2>
                <p className="text-muted-foreground">
                  {projection.detail === null
                    ? "Optional analysis lane. Not a fact lane."
                    : `${projection.detail.hypotheses.length} emitted.`}
                </p>
              </section>
              <a className="w-fit text-process text-sm" href="/facts">
                Open raw facts explorer
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Coverage</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              <p className="text-foreground">
                {selectedCell === null ? "Select a cell." : formatCoverage(selectedCell.coverage)}
              </p>
              <p className="text-muted-foreground text-sm">
                {selectedCell === null
                  ? "Coverage explains whether missing facts mean missing evidence."
                  : coverageExplanation(selectedCell.coverage)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Source Coverage</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              {(projection.matrix?.sourceCoverage ?? []).map((source) => (
                <div className="flex items-center justify-between gap-3" key={source.sourceId}>
                  <span className="text-foreground">{source.sourceId}</span>
                  <span className="text-good">{source.sourceType}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </IcarusFrame>
  );
}

function FactsExplorerPage() {
  const [filters, setFilters] = useState<FactFilters>(emptyFactFilters);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 50 });
  const [sorting, setSorting] = useState<SortingState>([{ id: "occurredAt", desc: true }]);
  const [page, setPage] = useState<FactTablePage | null>(null);
  const [selectedFact, setSelectedFact] = useState<FactTableRow | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Icarus Facts";
  }, []);

  const query = useMemo<FactTableQuery>(
    () => ({
      search: filters.search,
      actorIds: filters.actorId === "" ? null : [filters.actorId],
      startDate: filters.startDate === "" ? null : filters.startDate,
      endDate: filters.endDate === "" ? null : filters.endDate,
      eventTypes: filters.eventType === "" ? null : [filters.eventType],
      sourceIds: filters.sourceId === "" ? null : [filters.sourceId],
      pageIndex: pagination.pageIndex,
      pageSize: pagination.pageSize,
      sort: factSortFromSorting(sorting),
    }),
    [
      filters.actorId,
      filters.endDate,
      filters.eventType,
      filters.search,
      filters.sourceId,
      filters.startDate,
      pagination.pageIndex,
      pagination.pageSize,
      sorting,
    ],
  );

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    narratorClient
      .listFacts(query)
      .then((nextPage) => {
        if (cancelled) return;
        setPage(nextPage);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Narrator RPC failed");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const updateFilter = <K extends keyof FactFilters>(key: K, value: FactFilters[K]): void => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  const updatePagination: Dispatch<SetStateAction<PaginationState>> = (next) => {
    setPagination(next);
  };

  const updateSorting: Dispatch<SetStateAction<SortingState>> = (next) => {
    setSorting(next);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  return (
    <IcarusFrame activeSection="facts" matrix={null}>
      <FactsDataTable
        error={error}
        filters={filters}
        isLoading={isLoading}
        onFilterChange={updateFilter}
        onPaginationChange={updatePagination}
        onSelectFact={setSelectedFact}
        onSortingChange={updateSorting}
        page={page}
        pagination={pagination}
        selectedFactId={selectedFact?.factId ?? null}
        sorting={sorting}
      />
      <FactDetailSheet fact={selectedFact} onClose={() => setSelectedFact(null)} />
    </IcarusFrame>
  );
}

const rootRoute = createRootRoute({
  component: RootShell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: OverviewPage,
});

const factsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/facts",
  component: FactsExplorerPage,
});

const routeTree = rootRoute.addChildren([indexRoute, factsRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
