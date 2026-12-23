/**
 * The Strategy mockups' page: the app's own live header (PhoneShell and GameLayout, the real timer ring and score) over one
 * game's proposed play screen. `window.__mock = { game, frame }` picks the picture; scripts are in shoot.ts. Mockups only:
 * nothing here is app code.
 */
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "../../../../../../src/styles.css";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { TimerBar } from "@/components/duel/TimerBar";
import { ScoreBug } from "@/components/frame/ScoreBug";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleType } from "@/lib/duel/types";
import { GAMES } from "./games";
import { publishLiveScore } from "@/lib/rated/liveScore";
import { HUD_SHOWS_SCORE } from "@/lib/gameFrame/scoreBug";

// Gemstone's score sits on its own strip today; with the strip gone the shared header shows it, as it does for the other games.
(HUD_SHOWS_SCORE as Set<string>).delete("matchup");

const { game, frame } = (window as unknown as { __mock: { game: string; frame: string } }).__mock;

function Stage() {
  const box = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const deep = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    void (async () => {
      await document.fonts.load("800 20px Archivo");
      await document.fonts.ready;
      const el = box.current!;
      // The scene runs to the foot of the screen: nothing is left as an empty band.
      const at = el.getBoundingClientRect();
      Object.assign(el.style, {
        position: "fixed",
        inset: "auto",
        left: `${at.left}px`,
        top: `${at.top}px`,
        width: `${at.width}px`,
        height: `${window.innerHeight - at.top}px`,
      });
      const w = Math.round(el.clientWidth),
        h = Math.round(el.clientHeight);
      const ratio = window.devicePixelRatio;
      const c = flat.current!;
      c.width = w * ratio;
      c.height = h * ratio;
      const ctx = c.getContext("2d")!;
      ctx.scale(ratio, ratio);
      ctx.imageSmoothingQuality = "high";
      // The header reads the running score as it does in a round: published by the stage, polled twice a second.
      publishLiveScore(GAMES[game]!.frames[frame]!.score);
      const settled = new Promise((ok) => setTimeout(ok, 900));
      const mod = await GAMES[game]!.load();
      const note = await mod.draw({ ctx, w, h, ratio, frame, deep: deep.current! });
      await settled;
      document.body.dataset["ready"] = JSON.stringify({ w, h, note });
    })().catch((e: unknown) => {
      document.body.dataset["ready"] = JSON.stringify({ error: String((e as Error)?.stack ?? e) });
    });
  }, []);
  return (
    <div ref={box} style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: 1 }}>
      <canvas
        ref={deep}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
      <canvas
        ref={flat}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
    </div>
  );
}

function App() {
  const g = GAMES[game]!;
  const f = g.frames[frame]!;
  const type = game as PuzzleType;
  return (
    <PhoneShell play gameScreen constrained gameType={type}>
      <GameLayout
        label="Practice"
        title={gameDisplayName(type)}
        timer={<TimerBar msRemaining={f.left * 1000} totalMs={g.seconds * 1000} active />}
        score={<ScoreBug value={f.score} />}
      >
        <Stage />
      </GameLayout>
    </PhoneShell>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
