/**
 * Browser-side helper for the Snap and Trio galleries' "today" pictures (served by the Vite dev server, imported from
 * Playwright, never by the app). Mounts the first half's real Stage / Reveal inside the app's own game frame
 * (PhoneShell + GameLayout) on a fake clock, so the pictures show what the unregistered stages draw today.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot, type Root } from "react-dom/client";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { SnapStage, SnapReveal } from "@/puzzles/snap";
import { TrioStage, TrioReveal } from "@/puzzles/trio";
import { serverNow } from "@/lib/duel/clock";

let root: Root | null = null;

export function mountToday(opts: { game: "snap" | "trio"; part: "stage" | "reveal"; puzzle: any; startedAt: number; answer?: string; extra?: any; label: string; level?: string }) {
  root?.unmount();
  document.getElementById("today-host")?.remove();
  const host = document.createElement("div");
  host.id = "today-host";
  host.style.cssText = "position:fixed;inset:0;z-index:99999;background:#070709";
  document.body.appendChild(host);
  root = createRoot(host);
  const { game, part, puzzle } = opts;
  const noop = () => {};
  const inner =
    part === "stage"
      ? game === "snap"
        ? <SnapStage puzzle={puzzle} phaseStartedAt={opts.startedAt} now={serverNow()} locked={false} onSubmit={noop} />
        : <TrioStage puzzle={puzzle} phaseStartedAt={opts.startedAt} now={serverNow()} locked={false} onSubmit={noop} />
      : game === "snap"
        ? <SnapReveal puzzle={puzzle} myAnswer={opts.answer ?? null} myCorrect myReactionAvgMs={null} timeLimitMs={70000} myExtra={opts.extra ?? null} />
        : <TrioReveal puzzle={puzzle} myAnswer={opts.answer ?? null} myCorrect myReactionAvgMs={null} timeLimitMs={90000} myExtra={opts.extra ?? null} />;
  root.render(
    <QueryClientProvider client={new QueryClient()}>
      <PhoneShell gameScreen play gameType={(game === "snap" ? "flash" : "gridlock") as any}>
        <GameLayout label={opts.label} level={opts.level as any} title={game === "snap" ? "Snap" : "Trio"}>
          {inner}
        </GameLayout>
      </PhoneShell>
    </QueryClientProvider>,
  );
}
