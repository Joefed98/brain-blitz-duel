/**
 * Downhill's tilt test page (dev only; served by scripts/dev/downhill-tilt.ts, never part of the app build or its
 * routes): a phone-sized page with the raw motion readings, the lean they make, and the real Downhill stage on a dealt
 * Normal course, so Joe can try steering by tilt on his own phone.
 *
 *  - "Ask for tilt" asks once (iPhone needs the tap) and sets straight at the angle the phone is held;
 *  - "Set straight" sets straight again at the next reading;
 *  - the stage below has its own TILT button, the one a round will show; tap it to steer the skier by tilting.
 */
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { DH_LEAN_MAX } from "../../src/lib/arcade/downhill";
import { DH_TILT_DEAD_DEG, DH_TILT_FULL_DEG, useDownhillTilt } from "../../src/lib/arcade/downhillTilt";
import { DownhillStage } from "../../src/puzzles/downhill";
import { DOWNHILL_DEAL } from "../../src/lib/duel/downhillDeal.server";

/** Normal's proved courses (a dev tool may read the server-only list; the app never ships it). */
const SEEDS = DOWNHILL_DEAL.length ? DOWNHILL_DEAL : [1];

const fmt = (v: number | null) => (v === null || !Number.isFinite(v) ? "–" : v.toFixed(1));

function Readout() {
  const [lean, setLean] = useState(0);
  const tilt = useDownhillTilt(setLean);
  const k = lean / DH_LEAN_MAX;
  return (
    <div style={{ padding: "12px 14px", color: "#F5F5F7", fontFamily: "Archivo, system-ui, sans-serif", fontSize: 14, lineHeight: 1.4 }}>
      <div style={{ fontWeight: 900, fontSize: 18 }}>Downhill · tilt test (dev only)</div>
      <div style={{ color: "#9AA6BA" }}>
        Straight is where you hold the phone when tilt starts. Dead zone {DH_TILT_DEAD_DEG}°, full lean at {DH_TILT_FULL_DEG}°.
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" onClick={() => void tilt.start()} style={btn(true)}>
          {tilt.status === "on" ? "Tilt on" : "Ask for tilt"}
        </button>
        <button type="button" onClick={tilt.recentre} style={btn(false)} disabled={tilt.status !== "on"}>
          Set straight
        </button>
      </div>
      <div style={{ marginTop: 10, fontVariantNumeric: "tabular-nums" }}>
        Status: <b>{tilt.status}</b> · β {fmt(tilt.reading.beta)}° · γ {fmt(tilt.reading.gamma)}° · tilt {fmt(tilt.reading.deg)}° · lean <b>{lean}</b>
      </div>
      <div style={{ position: "relative", height: 14, marginTop: 8, background: "rgba(255,255,255,0.12)", borderRadius: 7 }}>
        <div style={{ position: "absolute", left: "50%", top: -3, width: 2, height: 20, background: "rgba(255,255,255,0.5)" }} />
        <div style={{ position: "absolute", left: `calc(${50 + 50 * k}% - 9px)`, top: -2, width: 18, height: 18, borderRadius: 9, background: "#F2C75C" }} />
      </div>
    </div>
  );
}

function btn(primary: boolean): React.CSSProperties {
  return {
    minHeight: 44,
    padding: "0 16px",
    borderRadius: 22,
    fontWeight: 800,
    background: primary ? "#F2C75C" : "transparent",
    color: primary ? "#0B1220" : "#F5F5F7",
    border: "1px solid rgba(242,199,92,0.7)",
  };
}

function Page() {
  const [round, setRound] = useState(0);
  const seed = SEEDS[round % SEEDS.length]!;
  const puzzle = useMemo(() => ({ type: "downhill", seed, downhillRev: 1 }), [seed]);
  const [last, setLast] = useState<string | null>(null);
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A" }}>
      <Readout />
      <div style={{ display: "flex", gap: 8, padding: "0 14px 8px", color: "#9AA6BA", fontSize: 13, alignItems: "center" }}>
        <span>Course {round + 1} · seed {seed}</span>
        <button type="button" style={{ ...btn(false), minHeight: 36 }} onClick={() => setRound((r) => r + 1)}>
          New run
        </button>
        {last ? <span>last run sent ({last.length} chars)</span> : null}
      </div>
      <div key={round} data-arcade-play="" style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <DownhillStage puzzle={puzzle as never} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => setLast(answer)} />
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
