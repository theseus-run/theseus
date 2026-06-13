import { createRootRoute, createRoute, createRouter, Link, Outlet } from "@tanstack/react-router";

function AppShell() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="grid min-h-dvh grid-rows-[3.5rem_1fr]">
        <header className="flex items-center justify-between border-border border-b px-4">
          <div className="font-medium">Entropy Patrol</div>
          <nav className="flex items-center gap-1 text-sm">
            <Link
              activeProps={{ className: "bg-accent text-accent-foreground" }}
              className="px-3 py-1.5 text-muted-foreground"
              to="/"
            >
              Overview
            </Link>
            <Link
              activeProps={{ className: "bg-accent text-accent-foreground" }}
              className="px-3 py-1.5 text-muted-foreground"
              to="/facts"
            >
              Facts
            </Link>
          </nav>
        </header>
        <section className="min-w-0 p-4">
          <Outlet />
        </section>
      </div>
    </main>
  );
}

function OverviewPage() {
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="font-semibold text-xl">Overview</h1>
        <p className="max-w-2xl text-muted-foreground">
          Clean frontend baseline. No runtime assumptions, no Icarus carryover.
        </p>
      </header>
      <div className="grid gap-3 lg:grid-cols-3">
        <section className="border border-border p-4">
          <h2 className="font-medium">Scope</h2>
          <p className="mt-2 text-muted-foreground">Team, repos, sources, and sync state.</p>
        </section>
        <section className="border border-border p-4">
          <h2 className="font-medium">Evidence</h2>
          <p className="mt-2 text-muted-foreground">Facts, coverage, and source confidence.</p>
        </section>
        <section className="border border-border p-4">
          <h2 className="font-medium">Signals</h2>
          <p className="mt-2 text-muted-foreground">
            Interpretations that stay downstream of facts.
          </p>
        </section>
      </div>
    </div>
  );
}

function FactsPage() {
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="font-semibold text-xl">Facts</h1>
        <p className="max-w-2xl text-muted-foreground">
          Placeholder route for the next table implementation.
        </p>
      </header>
      <div className="overflow-hidden border border-border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-border border-b text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Time</th>
              <th className="px-3 py-2 font-medium">Actor</th>
              <th className="px-3 py-2 font-medium">Event</th>
              <th className="px-3 py-2 font-medium">Artifact</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-3 py-3 text-muted-foreground" colSpan={4}>
                No data wiring yet.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

const rootRoute = createRootRoute({
  component: AppShell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: OverviewPage,
});

const factsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/facts",
  component: FactsPage,
});

const routeTree = rootRoute.addChildren([indexRoute, factsRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
