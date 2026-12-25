import { useEffect, useMemo, useRef, useState } from "react";

import type { CanvasSize } from "@/lib/arcade/engine";
import { Segmented } from "@/design/components/Segmented";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { FREEKICK_CHECKPOINT_INTERVAL, freekickCheckpoint, type FreekickState } from "@/lib/arcade/freekick";
import { freekickScene, freekickSceneKey } from "@/lib/arcade/freekick.renderer";
import { FlickMeter } from "@/lib/arcade/flick";
import { fk10Pack, FK10_DIR_MAX, FK10_SPEED_MAX, FK10_SPEED_MIN } from "@/lib/arcade/freekickV10";
import { FK8_AIM, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_INPUT_SHOT, FK8_OVER, FREEKICK_REV_10, freekickGameV8, type Fk8State } from "@/lib/arcade/freekickV8";
import { FK10_TOUCH, FK8_H, FK8_W, fk10Direction, fk10Read, fk8BallPx, fk8StrokeShot, fk8View } from "@/lib/arcade/freekickV8.view";
import { FK8_ART, drawFreekickV8, fk10Touch, fk8Stroke } from "@/lib/arcade/freekickV8.renderer";
import { loadFreekickFlat } from "@/lib/arcade/freekick10Flat.renderer";
import { encodeFreekickRun } from "@/lib/duel/freekick";
import type { FreekickPuzzleData } from "@/lib/duel/types";
import { drawingLive } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { freekickSounds } from "@/lib/fx/freekickSounds";
import { useGameLookRef } from "@/lib/skins/equipped";

import { FreekickPlates } from "./freekickPlates";
import type { PuzzleStageProps } from "./types";

/** How long the last kick's finish word and edge stay up before the run is handed in (display only). */
const FK8_END_HOLD_MS = 2400;

const HINT = {
  direct: "Draw from the ball: bend it to curl, longer is harder",
  pass: "Square it, then draw the strike as he meets the ring",
  over: "Round over",
} as const;

type Mode = "direct" | "pass";

/**
 * Top Bins freekickRev 8 (comebacks build 2, Joe's signed gallery: docs/mockups/retired-return-dec-2026/freekick/):
 * draw the shot from the ball (the line is the path), and before each kick choose Direct shot or Short pass in the bar
 * under the world. The pass is a recorded input (FK8_INPUT_MODE) the sim applies on its own tick; the drawn line is
 * sampled at release into one FK8_INPUT_SHOT (freekickV8.view.ts), so the server replays exactly what was drawn.
 */
export function FreekickV8Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: FreekickPuzzleData | null = puzzle.type === "freekick" ? puzzle : null;
  const latest = useRef<Fk8State | null>(null);
  // The player's own equipped football, drawn by both views (display only, src/lib/skins/equipped.ts).
  const [, lookRef] = useGameLookRef("freekick");
  const [mode, setMode] = useState<Mode>("direct");
  const [over, setOver] = useState(false);
  const overSeen = useRef(false);
  const want = useRef<Mode>("direct");
  const sent = useRef<string>("");
  const kickSeen = useRef<number>(-1);
  const ten = (data?.freekickRev ?? 0) >= FREEKICK_REV_10;
  // The flat view's pictures, ahead of the first kick.
  useEffect(() => {
    if (ten) loadFreekickFlat();
  }, [ten]);
  const meter = useRef(new FlickMeter()).current;
  const finger = useRef<{ pts: { x: number; y: number }[] } | null>(null);
  const drawing = useRef<{ x: number; y: number }[] | null>(null);
  const game = useMemo(() => {
    const sim = freekickGameV8(data?.level, data?.freekickRev);
    return {
      ...sim,
      draw: (ctx: CanvasRenderingContext2D, s: Fk8State, size: CanvasSize) => {
        // The stage stops asking for input once the round ends, so the finished state is first seen here: the footer
        // greys out ("Round over") on the next task, never inside a draw.
        if (s.phase === FK8_OVER && !overSeen.current) {
          overSeen.current = true;
          setTimeout(() => setOver(true), 0);
        }
        drawingLive(() => drawFreekickV8(ctx, s, size, typeof performance === "undefined" ? 0 : performance.now(), lookRef.current));
      },
    };
  }, [data?.level, data?.freekickRev, lookRef]);

  const pick = (next: Mode) => {
    want.current = next;
    setMode(next);
  };

  return (
    <ArcadeCanvasStage
      diagKey="freekick"
      label={gameDisplayName("freekick")}
      background={FK8_ART.night}
      fitWorld
      // The world fills its slot to the controls, full width, on every phone (the camera fits the slot's height; display
      // only; Joe's review of #767: at 375 × 667 too, as #765's games do).
      portraitFill
      fillSlot
      renderAtCanvasSize
      // The signed gallery's 3D stadium (src/lib/three/games/freekick3d.ts) behind the 3D switch; the 2D renderer is the fallback.
      view3d="freekick"
      look3d={lookRef}
      scene={(ctx, view, s) => freekickScene(ctx, view, s as unknown as FreekickState)}
      sceneKey={(s) => freekickSceneKey(s as unknown as FreekickState)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={FK8_W}
      worldH={FK8_H}
      endHoldMs={() => FK8_END_HOLD_MS}
      game={game}
      sounds={freekickSounds as unknown as () => { frame: (state: Fk8State, running: boolean) => void; stop: () => void }}
      checkpoint={(s) => freekickCheckpoint(s as unknown as FreekickState)}
      interval={FREEKICK_CHECKPOINT_INTERVAL}
      encodeRun={encodeFreekickRun}
      discrete
      inputKind={ten ? FK8_INPUT_FLICK : FK8_INPUT_SHOT}
      discreteTick={(s) => {
        latest.current = s;
        // Dev builds only (the screenshot driver waits on the sim, not the wall clock); production drops it.
        if (import.meta.env.DEV) (window as unknown as { __DUELZ_FK8_STATE__?: Fk8State }).__DUELZ_FK8_STATE__ = s;
        if (s.phase === FK8_OVER) {
          if (!over) setOver(true);
          return null;
        }
        if (s.k !== kickSeen.current) {
          // A new kick starts on a direct shot.
          kickSeen.current = s.k;
          want.current = "direct";
          sent.current = "";
          fk8Stroke.pts = [];
          fk8Stroke.bendAt = null;
          drawing.current = null;
          finger.current = null;
          fk10Touch.on = false;
          setMode("direct");
        }
        // Dev builds only: while the screenshot audit's log (auditInput.ts) still has inputs to play, it picks each kick's
        // mode itself, so the footer follows the sim instead of sending its own choice back (production drops this).
        const auditLog = import.meta.env.DEV ? (window as unknown as { __DUELZ_AUDIT_INPUT__?: { events?: { t: number }[] } }).__DUELZ_AUDIT_INPUT__?.events : undefined;
        if (auditLog && auditLog.some((e) => e.t > s.tick)) {
          const m: Mode = s.mode === 1 ? "pass" : "direct";
          if (want.current !== m) pick(m);
          return null;
        }
        const wantMode = want.current === "pass" ? 1 : 0;
        const key = `${s.k}:${wantMode}`;
        if (s.phase === FK8_AIM && s.mode !== wantMode && sent.current !== key && drawing.current === null && finger.current === null) {
          sent.current = key;
          return { k: FK8_INPUT_MODE, a: wantMode, b: 0, c: 0, d: 0 };
        }
        return null;
      }}
      keys={(kind, key, send, s, event) => {
        // freekickRev 10: Space flicks a middling, lifted kick straight up the screen (the mouse flicks as a finger does).
        if (ten && key === " ") {
          if (kind === "down" && s.phase === FK8_AIM) send({ k: FK8_INPUT_FLICK, a: 0, b: 3400, c: fk10Pack(60, 0), d: 0 });
          return true;
        }
        if (key !== "Tab" || kind !== "down" || s.phase === FK8_OVER) return false;
        event.preventDefault();
        pick(want.current === "pass" ? "direct" : "pass");
        return true;
      }}
      cancelPointer={() => {
        finger.current = null;
        drawing.current = null;
        fk10Touch.on = false;
        fk8Stroke.pts = [];
      }}
      pointer={(kind, x, worldY, at) => {
        const s = latest.current;
        // The stage maps the pointer onto the nominal 390 × FK8_H box; the world as drawn is fk8View.h tall.
        const y = (worldY * fk8View.h) / FK8_H;
        if (ten) {
          // The finger's whole path, read as it lifts; the run-up starts as it lands (freekickV10.ts, fk10Read).
          if (!s || s.phase !== FK8_AIM) {
            finger.current = null;
            fk10Touch.on = false;
            return null;
          }
          const ball = fk8BallPx(s);
          if (kind === "down") {
            // Below the ball or on it: a flick through it can start short of it.
            if (Math.abs(x - ball.x) > 120 || y < ball.y - FK10_TOUCH) return null;
            finger.current = { pts: [{ x, y }] };
            meter.start(x, y, at);
            fk10Touch.on = true;
            return { k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 };
          }
          const f = finger.current;
          if (!f) return null;
          f.pts.push({ x, y });
          if (f.pts.length > 240) f.pts.splice(1, 1);
          meter.move(x, y, at);
          if (kind === "move") return null;
          finger.current = null;
          fk10Touch.on = false;
          const flick = meter.lift(at);
          const read = fk10Read(ball, f.pts);
          if (!flick || !read) return null;
          if (read.dy >= 0) return null;
          const dir = fk10Direction(s, read.dx, read.dy);
          const speed = Math.round((flick.speed / FK8_W) * 1000);
          if (speed < FK10_SPEED_MIN || Math.abs(dir) > FK10_DIR_MAX) return null;
          return { k: FK8_INPUT_FLICK, a: dir, b: Math.min(FK10_SPEED_MAX, speed), c: fk10Pack(read.low, read.side), d: read.curve };
        }
        if (kind === "down") {
          if (!s || s.phase !== FK8_AIM) return null;
          const ball = fk8BallPx(s);
          if (Math.hypot(x - ball.x, y - ball.y) > Math.max(40, ball.r * 4)) return null;
          drawing.current = [{ x: ball.x, y: ball.y }];
          fk8Stroke.pts = drawing.current.slice();
          fk8Stroke.bendAt = null;
          fk8Stroke.powerPct = 0;
          return null;
        }
        const pts = drawing.current;
        if (!pts) return null;
        const last = pts[pts.length - 1]!;
        if (Math.hypot(x - last.x, y - last.y) >= 3) pts.push({ x, y });
        if (pts.length > 160) pts.splice(1, 1);
        fk8Stroke.pts = pts.slice();
        const draft = s ? fk8StrokeShot(s, pts) : null;
        fk8Stroke.bendAt = draft?.bendAt ?? null;
        fk8Stroke.powerPct = draft?.powerPct ?? 0;
        if (kind === "move") return null;
        drawing.current = null;
        fk8Stroke.pts = [];
        fk8Stroke.bendAt = null;
        if (!draft) return null;
        const shot: PointerPayload = { k: draft.k, a: draft.a, b: draft.b, c: draft.c, d: draft.d };
        return shot;
      }}
      // freekickRev 10 (signed look, December 2026): the pitch fills the slot and the two plates stand on it.
      overlay={ten ? <FreekickPlates mode={mode} onPick={(v) => !over && pick(v)} /> : undefined}
      footer={ten ? undefined : () => (
        // design.md "Controls (phone)": a two-way switch (44 px targets) and one line of hint under it.
        <div data-game-controls="shot" className="flex w-full shrink-0 flex-col items-center gap-1.5 px-3 pt-2 pb-1">
          <Segmented
            label="Kick"
            radio
            value={mode}
            onChange={(v) => {
              if (!over) pick(v);
            }}
            options={[
              { value: "direct", label: "Direct shot", data: { "data-mode": "direct" } },
              { value: "pass", label: "Short pass", data: { "data-mode": "pass" } },
            ]}
            className="w-full max-w-[22rem]"
          />
          <p data-fk8-hint="" className="text-center text-xs text-muted-foreground">
            {over ? HINT.over : HINT[mode]}
          </p>
        </div>
      )}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
