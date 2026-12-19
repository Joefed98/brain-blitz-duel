/**
 * Browser page for scripts/shots/circuit-shots.ts (a screenshot tool, not a check): mounts Circuit Duel's real Stage (or
 * its Reveal, or its intro still) from src/puzzles/circuit.tsx with the app's CSS, in a phone-sized column. The tool
 * passes the puzzle, the bot's turns and its overdrive presses and, for the reveal, the answer through `window.__circuit`.
 *
 * Overdrive: the stage sends the OVERDRIVE strip's own state every tick (discreteTick), so a bot's overdrive events in
 * the dev audit log would be undone at once. The audit log carries the bot's turns only; its overdrive presses and lifts
 * are made on the strip's real touch area (data-game-controls="overdrive") one tick before the bot's, counted by the
 * stage's one read of the audit log a tick, so the stage records them on the bot's own ticks and the run on screen is
 * the run the server scores (the tool checks the submitted answer against it).
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { CircuitIntroExample, CircuitReveal, CircuitStage } from "../../src/puzzles/circuit";
import type { PuzzleData } from "../../src/lib/duel/types";

interface CircuitHarness {
  mode: "stage" | "reveal" | "intro";
  puzzle: unknown;
  /** The bot's whole log (turns k1, overdrive k2). */
  events?: { t: number; k: number; a: number; b: number; c: number; d: number }[];
  answer?: string;
  score?: number;
  /** A stand-in for an iPhone's home-bar inset under the play column (CSS px). */
  inset?: number;
  /** The reveal: show the app's Back and Play again stand-ins (the gallery shows them on 390 × 844 only). */
  buttons?: boolean;
  submitted?: string;
}
const H = (window as unknown as { __circuit: CircuitHarness }).__circuit;
const puzzle = H.puzzle as PuzzleData;

if (H.mode === "stage" && H.events) {
  const turns = H.events.filter((e) => e.k !== 2);
  const od = new Map(H.events.filter((e) => e.k === 2).map((e) => [e.t - 1, e.a]));
  Element.prototype.setPointerCapture = () => {};
  let reads = 0;
  (window as unknown as { __circuitTick: () => number }).__circuitTick = () => reads;
  Object.defineProperty(window, "__DUELZ_AUDIT_INPUT__", {
    configurable: true,
    get() {
      reads++;
      const a = od.get(reads);
      if (a !== undefined) {
        const bar = document.querySelector('[data-game-controls="overdrive"]');
        bar?.dispatchEvent(new PointerEvent(a ? "pointerdown" : "pointerup", { bubbles: true, pointerId: 1 }));
      }
      return { events: turns };
    },
  });
}

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      {H.mode === "stage" ? (
        // The play screen's column sits above the scene canvas the arena slot portals into [data-arcade-play]; a 52 px
        // stand-in for the game frame's header sits over it, as on the real play screen.
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingBottom: H.inset ?? 0 }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", font: "800 17px Archivo, system-ui", color: "#F5F5F7", letterSpacing: 0.5 }}>CIRCUIT DUEL</div>
          <CircuitStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
        </div>
      ) : H.mode === "reveal" ? (
        // Stand-ins for the app's reveal round the game's own part (the gallery's head: "Your run" and the score; the
        // buttons), so the run picture is sized in about the space it has on the real screen.
        <div style={{ padding: `0 12px ${H.inset ?? 16}px`, display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div style={{ height: 56, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", font: "800 20px Archivo, system-ui", color: "#EEF2FF" }}>
            <span>Your run</span>
            <span style={{ font: "900 40px Archivo, system-ui", color: "#E2C07A" }}>{H.score ?? ""}</span>
          </div>
          <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
            <CircuitReveal puzzle={puzzle} myAnswer={H.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={78_000} />
          </div>
          {H.buttons ? (
            <div data-standin="buttons" style={{ height: 48, marginTop: 12, flexShrink: 0, display: "flex", gap: 10 }}>
              <div style={{ flex: 1, background: "#101A33", borderRadius: 12 }} />
              <div style={{ flex: 1, background: "#E2C07A", borderRadius: 12 }} />
            </div>
          ) : null}
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <CircuitIntroExample />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
