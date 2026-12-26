import { Component, type ReactNode } from "react";

import { reportCrash } from "@/lib/crashReporting";

/**
 * Replays are display only: a replay that fails (a draw error, an odd stored
 * run) must never take the results screen or the podium down with it. Anything
 * thrown inside renders nothing instead.
 */
export class ReplayBoundary extends Component<{ children: ReactNode; /** Shown in its place if it fails (nothing by default). */ fallback?: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override componentDidCatch(error: unknown): void {
    console.error("[replay] panel failed", error);
    reportCrash(error);
  }
  override render(): ReactNode {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
