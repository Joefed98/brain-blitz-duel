/** The stored result as a screen has it, in one shape for the round end (each screen passes what it already holds). */
export interface RoundEndResult {
  correct: boolean;
  /** The server's stored score. */
  score: number | null;
  msRemaining: number;
  answer: string;
  extra: Record<string, unknown> | null;
  /** Offline practice: what today's offline screen would show (OfflineRunResult.tsx). */
  offline?: {
    status: "queued" | "confirmed" | "rejected";
    score: number | null;
  };
}
