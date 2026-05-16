import * as Loom from "@loom/loom";
import { Link, Outlet } from "@tanstack/react-router";
import { Component, type ReactNode, Suspense, useMemo } from "react";

interface NarratorErrorBoundaryState {
  readonly error: unknown | null;
}

class NarratorErrorBoundary extends Component<
  { readonly children: ReactNode },
  NarratorErrorBoundaryState
> {
  override state: NarratorErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): NarratorErrorBoundaryState {
    return { error };
  }

  override render() {
    if (this.state.error !== null) {
      const message =
        this.state.error instanceof Error ? this.state.error.message : String(this.state.error);
      return (
        <div className="narrator-source-strip tone-danger">
          <span>Narrator runtime failed</span>
          <span>{message}</span>
        </div>
      );
    }

    return this.props.children;
  }
}

export function NarratorRoot() {
  const loomRuntime = useMemo(() => Loom.createRuntime(), []);

  return (
    <Loom.React.LoomProvider runtime={loomRuntime}>
      <main className="narrator-shell h-full overflow-auto">
        <div className="workbench-frame narrator-frame">
          <header className="narrator-header">
            <div>
              <p className="eyebrow">narrator</p>
              <h1 className="text-foreground font-semibold">Frontend Team Activity</h1>
            </div>
            <div className="narrator-root-meta">
              <p className="lede">Raw GitHub activity first. Coherence layer later.</p>
              <nav className="narrator-root-nav">
                <Link to="/narrator">activity</Link>
              </nav>
            </div>
          </header>
          <NarratorErrorBoundary>
            <Suspense
              fallback={
                <div className="narrator-source-strip">
                  <span>loading normalized activity</span>
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </NarratorErrorBoundary>
        </div>
      </main>
    </Loom.React.LoomProvider>
  );
}
