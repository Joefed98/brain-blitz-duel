import { devWarp } from "@/lib/arcade/devWarp";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  homerunCheckpoint,
  homerunGameFor,
  HOMERUN_BG,
  HOMERUN_CHECKPOINT_INTERVAL,
  HOMERUN_INPUT_MODE,
  HOMERUN_INPUT_SWING,
  HOMERUN_MODE_CONTACT,
  HOMERUN_MODE_POWER,
  HOMERUN_REV_3,
  HOMERUN_REV_4,
  HOMERUN_REV_DEALT,
  HOMERUN_INPUT_SPOT,
  HOMERUN_INPUT_TAP,
  HOMERUN_V4_TAP_EARLY,
  homerunV4SpotOk,
  homerunSwingStartPx,
  homerunCurrent,
  homerunViewHFor,
  type HomerunState,
  HOMERUN_WORLD_H,
  HOMERUN_WORLD_W,
} from "@/lib/arcade/homerun";
import { drawHomerunArt, homerunScene, homerunSceneV4, homerunV4ViewToWorld, homerunV5Ui, hr7View } from "@/lib/arcade/homerun.renderer";
import { hrSwipeAim, hrSwipeDown, hrSwipeMove, hrSwipeSpeed, type HrSwipe } from "@/lib/arcade/homerunSwipe";
import { hr5Fence, HOMERUN_REV_5, HOMERUN_REV_7, HOMERUN_REV_8, HOMERUN_REV_9, HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, HR7_VIEW_H, HR5_AIM_MAX, HR5_CHOICE, HR5_FOUL, HR5_HOMER, HR5_INPUT_SWING, HR5_OUT_CAUGHT, HR5_SINGLE, HR5_SWING_EARLY, HR5_WHIFF, type Hr5Inn } from "@/lib/arcade/homerunInnings";
import { Dot, LAND_SVG_STYLE, RevealLegend, RevealStats, useLandInTurn } from "@/components/puzzles/SportsRevealParts";
import { gameFx } from "@/lib/fx/kit";
import { encodeHomerunRun, replayHomerunRun } from "@/lib/duel/homerun";
import { HOMERUN_TIME_MS, type HomerunPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { homerunSounds } from "@/lib/fx/homerunSounds";
import { useMemo, useRef, useState } from "react";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** Fixed intro still: the night park from behind the plate, the batter in his stance, a pitch on its way. */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 200 150" width={200} height={150} aria-hidden="true" style={{ background: HOMERUN_BG, borderRadius: 10 }}>
        <defs>
          <linearGradient id="hr-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#03050C" />
            <stop offset="1" stopColor="#111A33" />
          </linearGradient>
          <radialGradient id="hr-bloom">
            <stop offset="0" stopColor="#FFF6DC" stopOpacity="0.9" />
            <stop offset="1" stopColor="#FFE6B4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="60" fill="url(#hr-sky)" />
        <circle cx="40" cy="14" r="18" fill="url(#hr-bloom)" />
        <circle cx="160" cy="14" r="18" fill="url(#hr-bloom)" />
        <rect x="30" y="10" width="20" height="7" fill="#FFF8E6" />
        <rect x="150" y="10" width="20" height="7" fill="#FFF8E6" />
        <rect y="30" width="200" height="28" fill="#141A2A" />
        <rect y="40" width="200" height="2" fill="#2B6CD8" />
        <rect x="70" y="47" width="26" height="7" fill="#1A160C" stroke="#F2C75C" strokeWidth="0.8" />
        <rect y="57" width="200" height="7" fill="#1F4A33" />
        <rect y="57" width="200" height="1" fill="#E8C547" />
        <rect x="8" y="34" width="1.6" height="30" fill="#FFE15A" />
        <rect x="190" y="34" width="1.6" height="30" fill="#FFE15A" />
        <rect y="64" width="200" height="86" fill="#245C33" />
        <ellipse cx="104" cy="74" rx="34" ry="4" fill="#7A5638" />
        <path d="M103 72 l-2 -11 l3 -2 l3 2 l-2 11 Z" fill="#8C2C36" />
        <circle cx="104" cy="57" r="2.2" fill="#C69C7A" />
        <path d="M0 110 Q100 92 200 110 L200 150 L0 150 Z" fill="#7A5638" />
        <rect x="112" y="96" width="30" height="32" fill="none" stroke="#fff" strokeOpacity="0.35" strokeDasharray="3 3" />
        <circle cx="126" cy="106" r="2.6" fill="#F4F3EE" />
        <path d="M120 140 L134 140 L137 146 L127 150 L117 146 Z" fill="#F5F6F2" />
        <path d="M48 148 L56 120 L52 104 L66 104 L70 120 L74 148 L66 148 L62 124 L58 148 Z" fill="#1B1B22" />
        <path d="M50 104 L48 82 Q60 76 72 82 L70 104 Z" fill="#121218" stroke="#F2C75C" strokeWidth="0.8" />
        <path d="M61 84 l-3 7 h3 l-2 7 l5 -9 h-3 l2 -5 Z" fill="#F2C75C" />
        <circle cx="61" cy="74" r="7" fill="#1B1B22" stroke="#F2C75C" strokeWidth="0.8" />
        <ellipse cx="68" cy="74" rx="4" ry="1.2" fill="#6FE3FF" />
        <circle cx="70" cy="84" r="2.6" fill="#F2C75C" />
        <path d="M70 84 L84 44 L87 45 L73 85 Z" fill="#C08A52" />
        <circle cx="40" cy="70" r="2.4" fill="#E0473E" />
        <circle cx="104" cy="66" r="2.4" fill="#E0473E" />
        <circle cx="168" cy="70" r="2.4" fill="#E0473E" />
        <rect x="150" y="84" width="5" height="5" transform="rotate(45 152.5 86.5)" fill="#FFE7A3" />
        <circle cx="146" cy="84" r="2.6" fill="#121218" stroke="#F2C75C" strokeWidth="0.7" />
        <rect x="4" y="4" width="70" height="20" rx="6" fill="rgba(6,9,18,0.85)" />
        <text x="11" y="18.5" fill="#F2C75C" fontSize="12" fontWeight="900" fontFamily="Archivo, sans-serif">2</text>
        <text x="22" y="18" fill="#F3F1EC" fontSize="7" fontWeight="800" fontFamily="Archivo, sans-serif">RUNS</text>
        <text x="46" y="18" fill="#F3F1EC" fontSize="8" fontWeight="800" fontFamily="Archivo, sans-serif">1–2</text>
      </svg>
      <p className="text-center text-xs text-muted-foreground">
        Read the pitch, then swipe the way you want to hit it as it reaches you: find the gaps and bring your runners home.
      </p>
    </div>
  );
}

/**
 * The sound observer, also handing each drawn frame's swing choice to the Contact / Power buttons (homerunRev 3) and
 * the drawn state to the tap handler (homerunRev 4: a tap is a spot before the pitch, a swing once it is coming).
 */
function homerunObserver(onMode: (mode: number) => void, onLive?: (live: boolean) => void, onState?: (state: HomerunState) => void) {
  return () => {
    const inner = homerunSounds();
    return {
      frame: (state: HomerunState, running: boolean) => {
        onState?.(state);
        onMode(state.mode);
        // The pitch is live from its release until it is decided (the sim moves on to the next pitch then); homerunRev 5
        // from just before the release (a swipe is a swing from then) until it is decided, and after the innings ends.
        if (state.inn) onLive?.(state.inn.endAt > 0 || state.tick >= state.inn.release - HR5_SWING_EARLY);
        else {
          const cur = homerunCurrent(state);
          onLive?.(cur !== null && state.tick >= cur.release);
        }
        inner.frame(state, running);
      },
      stop: () => inner.stop(),
    };
  };
}

const MODE_BUTTON =
  "h-[48px] flex-1 rounded-xl border-2 px-3 text-[15px] font-extrabold tracking-wide hover:bg-background/40";

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: HomerunPuzzleData | null = puzzle.type === "homerun" ? puzzle : null;
  // homerunRev 3: the Contact / Power choice under the field (the sim's own choice lights its button).
  const innings = (data?.homerunRev ?? 1) >= HOMERUN_REV_5;
  const choose = (data?.homerunRev ?? 1) === HOMERUN_REV_3 || innings;
  const [mode, setMode] = useState(HOMERUN_MODE_CONTACT);
  const shown = useRef(HOMERUN_MODE_CONTACT);
  // The row hides (a quick fade) from the pitch's release until the hit or miss is decided: the choice is locked on
  // the release tick, so nothing is lost, and the plate and the batter are clear while the ball comes in.
  const [live, setLive] = useState(false);
  const liveShown = useRef(false);
  const drawn = useRef<HomerunState | null>(null);
  const sounds = useRef(
    homerunObserver(
      (m) => {
        if (m === shown.current) return;
        shown.current = m;
        setMode(m);
      },
      (l) => {
        if (l === liveShown.current) return;
        liveShown.current = l;
        setLive(l);
      },
      (st) => {
        drawn.current = st;
        // Dev builds only (the screenshot driver waits on the sim, not the wall clock); production drops it.
        if (import.meta.env.DEV) (window as unknown as { __DUELZ_HR_STATE__?: HomerunState }).__DUELZ_HR_STATE__ = st;
      },
    ),
  );
  const pick = (m: number): PointerPayload => ({ k: HOMERUN_INPUT_MODE, a: m, b: 0, c: 0 });
  // homerunRev 4: one tap does both jobs. Before the pitch is near it moves the spot (inside the field and stands);
  // from HOMERUN_V4_TAP_EARLY ticks before the release until the pitch is decided it swings, wherever it lands.
  const spotGame = (data?.homerunRev ?? 1) >= HOMERUN_REV_4;
  const tapKind = (x: number, y: number): PointerPayload | null => {
    const st = drawn.current;
    const cur = st ? homerunCurrent(st) : null;
    if (st && cur && st.tick >= cur.release - HOMERUN_V4_TAP_EARLY) return { k: HOMERUN_INPUT_TAP, a: 0, b: 0, c: 0 };
    // The view is drawn through homerunRev 4's warp (display only): the tap goes back to the sim's world px first.
    const w = homerunV4ViewToWorld(x, y);
    const a = Math.round(w.x);
    const b = Math.round(w.y);
    return homerunV4SpotOk(a, b) ? { k: HOMERUN_INPUT_SPOT, a, b, c: 0 } : null;
  };
  // devWarp: development review shots only (scripts/shots/homerun-tuning-shots.ts); production returns the game as is.
  const game = useMemo(() => ({ ...devWarp("homerun", homerunGameFor(data?.homerunRev, data?.level)), draw: drawHomerunArt }), [data?.homerunRev, data?.level]);
  // homerunRev 5: the aim held on a computer (← pulls to left field, → pushes to right; none: straightaway).
  const keyAim = useRef(0);
  // The swipe: where the finger went down, and whether this swipe has already started the swing.
  const start = useRef<{ x: number; y: number; sent: boolean } | null>(null);
  // homerunRev 2 reads the swipe over a longer chord (18 px, rev 1 12 px) so its angle, the aim, is steadier.
  const startPx = homerunSwingStartPx(data?.homerunRev);
  // The Contact / Power choice for the next pitch; the lit one is the sim's. Only the buttons take a touch.
  const swingRow = (send: (payload: PointerPayload) => void, below: boolean) => (
    <div
      data-game-controls="swing"
      aria-hidden={live || undefined}
      className={`${below ? "flex shrink-0 px-1" : "pointer-events-none absolute inset-x-1 flex"} h-[52px] items-center gap-2 transition-opacity duration-150 ${live ? "opacity-0" : "opacity-100"}`}
      style={below ? undefined : { bottom: "max(0px, calc(env(safe-area-inset-bottom, 0px) - 4px))" }}
    >
      {[
        { m: HOMERUN_MODE_CONTACT, label: "Contact", hint: innings ? "wider timing, shorter hits" : "easier timing" },
        { m: HOMERUN_MODE_POWER, label: "Power", hint: innings ? "tight timing, goes further" : "goes further" },
      ].map(({ m, label, hint }) => (
        <ArcadeControlButton
          key={m}
          type="button"
          aria-label={`${label} swing`}
          aria-pressed={mode === m}
          disabled={locked || live}
          data-swing-mode={m === HOMERUN_MODE_POWER ? "power" : "contact"}
          className={`${MODE_BUTTON} ${live ? "pointer-events-none" : "pointer-events-auto"} ${
            mode === m
              ? "border-primary bg-primary/20 text-primary shadow-[0_0_12px_rgba(245,184,46,0.3)] hover:bg-primary/20 active:bg-primary/30"
              : "border-foreground/25 bg-background/40 text-foreground/80 active:bg-foreground/15"
          }`}
          onPressStart={(event) => {
            send(pick(m));
            // The press registering (#422's kit: a sink and spring, its tick; never a haptic).
            gameFx("tap", event.currentTarget);
          }}
        >
          <span className="flex flex-col items-center leading-tight">
            <span>{label}</span>
            <span className="text-[10px] font-semibold opacity-75">{hint}</span>
          </span>
        </ArcadeControlButton>
      ))}
    </div>
  );

  // homerunRev 7 (comebacks build 2, the signed gallery): a Contact | Power switch (44 px targets) beside a swipe pad,
  // "Swipe to swing", and the hint under them. The pad takes the swipe (its direction the aim, its moment the timing);
  // a swipe on the field still swings too.
  const v7 = (data?.homerunRev ?? 1) >= HOMERUN_REV_7;
  const padStart = useRef<{ x: number; y: number; sent: boolean } | null>(null);

  // homerunRev 9: the swipe is the swing. Its first 18 px start the bat; its direction and speed are read
  // HR9_TRIAL.readTicks later (discreteTick), or as the finger lifts. One swipe at a time, on the pad or the field.
  const v9 = (data?.homerunRev ?? 1) >= HOMERUN_REV_9;
  const swipe = useRef<HrSwipe | null>(null);
  /** A started swing waiting to be read: ticks since its start, and a keyboard swing's own direction and speed. */
  const reading = useRef<{ ticks: number; swipe: HrSwipe | null; aim: number; speed: number } | null>(null);
  const clock = () => (typeof performance === "undefined" ? 0 : performance.now());
  const swingStart = (aim: number): PointerPayload => {
    homerunV5Ui.aim = aim;
    homerunV5Ui.at = clock();
    setTimeout(() => {
      if (clock() - homerunV5Ui.at >= 380) homerunV5Ui.aim = null;
    }, 400);
    return { k: HR9_INPUT_START, a: aim, b: 0, c: 0 };
  };
  /** The finger that is swiping: a pointer's id on the pad, "field" on the canvas (which follows one finger itself). */
  const finger = useRef<number | "field" | null>(null);
  const swipeDown = (id: number | "field", x: number, y: number, at: number) => {
    if (swipe.current && !swipe.current.lifted) return;
    finger.current = id;
    swipe.current = hrSwipeDown(x, y, at);
  };
  const swipeMove = (id: number | "field", x: number, y: number, at: number): PointerPayload | null => {
    const s = swipe.current;
    if (!s || finger.current !== id || !hrSwipeMove(s, x, y, at, startPx)) return null;
    reading.current = { ticks: 0, swipe: s, aim: 0, speed: 0 };
    return swingStart(hrSwipeAim(s));
  };
  const swipeUp = (id: number | "field") => {
    if (swipe.current && finger.current === id) swipe.current.lifted = true;
  };
  const readSwipe = (state: HomerunState): PointerPayload | null => {
    const r = reading.current;
    if (!r) return null;
    r.ticks += 1;
    // The start goes in on the first of these ticks; the reading follows it.
    if (r.ticks < 2) return null;
    // Too early for this pitch: the start was no swing, so there is nothing to read.
    if (!state.inn || state.inn.st < 0) {
      reading.current = null;
      return null;
    }
    if (r.ticks <= HR9_TRIAL.readTicks && !(r.swipe?.lifted)) return null;
    reading.current = null;
    return r.swipe ? { k: HR9_INPUT_SWING, a: hrSwipeAim(r.swipe), b: hrSwipeSpeed(r.swipe), c: 0 } : { k: HR9_INPUT_SWING, a: r.aim, b: r.speed, c: 0 };
  };
  /** Older revisions send nothing of their own on a tick. */
  const noSwipe = () => null;
  const keyFull = useRef(false);
  /** The pad's px in the play view's (390 across), so a swipe is as fast on the pad as on the field. */
  const padScale = (el: HTMLElement) => {
    const w = el.closest("[data-arcade-play]")?.querySelector<HTMLElement>("[data-game-arena]")?.offsetWidth ?? 0;
    return w > 0 ? HOMERUN_WORLD_W / w : 1;
  };
  const swingRow7 = (send: (payload: PointerPayload) => void) => (
    <div data-game-controls="swing" className="flex shrink-0 flex-col gap-1 px-2 pb-1 pt-1">
      <div className="flex items-stretch gap-2">
        {v9 ? null : <div className="flex w-[76px] shrink-0 flex-col gap-1" role="group" aria-label="Swing choice">
          {[
            { m: HOMERUN_MODE_CONTACT, label: "Contact" },
            { m: HOMERUN_MODE_POWER, label: "Power" },
          ].map(({ m, label }) => (
            <ArcadeControlButton
              key={m}
              type="button"
              aria-label={`${label} swing`}
              aria-pressed={mode === m}
              disabled={locked}
              data-swing-mode={m === HOMERUN_MODE_POWER ? "power" : "contact"}
              className={`h-[44px] rounded-lg text-[13px] font-extrabold ${mode === m ? "bg-foreground text-background hover:bg-foreground" : "bg-transparent text-foreground/80 hover:bg-foreground/10"}`}
              onPressStart={(event) => {
                send(pick(m));
                gameFx("tap", event.currentTarget);
              }}
            >
              {label}
            </ArcadeControlButton>
          ))}
        </div>}
        <div
          data-swing-pad=""
          role="button"
          aria-label="Swipe to swing"
          className={`flex min-h-[92px] flex-1 touch-none select-none flex-col items-center justify-center gap-1 rounded-xl border-2 bg-[var(--jz-surface-2)] text-foreground ${live ? "border-primary" : "border-transparent"}`}
          onPointerDown={(e) => {
            if (locked) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            if (v9) {
              const k = padScale(e.currentTarget);
              return swipeDown(e.pointerId, e.clientX * k, e.clientY * k, e.timeStamp);
            }
            padStart.current = { x: e.clientX, y: e.clientY, sent: false };
          }}
          onPointerMove={(e) => {
            if (v9) {
              const k = padScale(e.currentTarget);
              const payload = locked ? null : swipeMove(e.pointerId, e.clientX * k, e.clientY * k, e.timeStamp);
              if (payload) send(payload);
              return;
            }
            const s = padStart.current;
            if (!s || s.sent) return;
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            if (dx * dx + dy * dy < startPx * startPx) return;
            s.sent = true;
            // Up is straightaway, up-left pulls to left field, up-right pushes to right (as the field's swipe).
            const aim = Math.max(-HR5_AIM_MAX, Math.min(HR5_AIM_MAX, Math.round((Math.atan2(-dx, -dy) * 1800) / Math.PI)));
            homerunV5Ui.aim = aim;
            homerunV5Ui.at = typeof performance === "undefined" ? 0 : performance.now();
            send({ k: HR5_INPUT_SWING, a: aim, b: 0, c: 0 });
          }}
          onPointerUp={(e) => {
            swipeUp(e.pointerId);
            padStart.current = null;
          }}
          onPointerCancel={(e) => {
            swipeUp(e.pointerId);
            padStart.current = null;
          }}
        >
          <svg width="44" height="18" viewBox="0 0 44 18" aria-hidden="true">
            <path d="M4 16 C 12 2, 30 0, 38 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M32 3 L39 9 L31 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[14px] font-extrabold">Swipe to swing</span>
        </div>
      </div>
      <p className="text-center text-[11px] font-semibold text-foreground/75">{v9 ? "Swipe faster to hit further. Leave it alone to take." : "Swipe towards a gap to aim. Leave it alone to take."}</p>
    </div>
  );

  return (
    <ArcadeCanvasStage
      diagKey="homerun"
      label={gameDisplayName("homerun")}
      background={HOMERUN_BG}
      fitWorld
      // homerunRev 7: the park fills its slot to the controls, full width, on every phone (Joe's review of #767, as #765's
      // games do): drawn at the canvas's size, the plate at the bottom; the signed gallery's 3D park behind the 3D switch.
      portraitFill={v7}
      fillSlot={v7}
      renderAtCanvasSize={v7}
      view3d={v7 ? "homerun" : undefined}
      scene={spotGame ? homerunSceneV4 : homerunScene}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={HOMERUN_WORLD_W}
      worldH={homerunViewHFor(data?.homerunRev)}
      game={game}
      sounds={choose || spotGame ? sounds.current : homerunSounds}
      checkpoint={homerunCheckpoint}
      interval={HOMERUN_CHECKPOINT_INTERVAL}
      encodeRun={encodeHomerunRun}
      discrete
      inputKind={HOMERUN_INPUT_SWING}
      pointer={(kind, x, y, at) => {
        // homerunRev 7 fills its slot (portraitFill): the stage maps the pointer onto the nominal 390 × HR7_VIEW_H box; the
        // view as drawn is hr7View.h tall, so a swipe's direction is taken in the drawn view's own px.
        if (v7) y = (y * hr7View.h) / HR7_VIEW_H;
        if (v9) {
          if (kind === "down") swipeDown("field", x, y, at);
          else if (kind === "up") swipeUp("field");
          else return swipeMove("field", x, y, at);
          return null;
        }
        if (innings) {
          // homerunRev 5: one swipe swings. It starts once the finger has moved startPx; its direction is the aim (up is
          // straightaway, up-left pulls to left field, up-right to right field; more than 45° off the line is foul).
          if (kind === "down") {
            start.current = { x, y, sent: false };
            return null;
          }
          const s = start.current;
          if (kind === "up") {
            start.current = null;
            return null;
          }
          if (!s || s.sent) return null;
          const dx = x - s.x;
          const dy = y - s.y;
          if (dx * dx + dy * dy < startPx * startPx) return null;
          s.sent = true;
          const aim = Math.max(-HR5_AIM_MAX, Math.min(HR5_AIM_MAX, Math.round((Math.atan2(-dx, -dy) * 1800) / Math.PI)));
          homerunV5Ui.aim = aim;
          homerunV5Ui.at = typeof performance === "undefined" ? 0 : performance.now();
          setTimeout(() => {
            if ((typeof performance === "undefined" ? 0 : performance.now()) - homerunV5Ui.at >= 380) homerunV5Ui.aim = null;
          }, 400);
          return { k: HR5_INPUT_SWING, a: aim, b: 0, c: 0 };
        }
        if (spotGame) return kind === "down" ? tapKind(x, y) : null;
        if (kind === "down") {
          // homerunRev 3's view runs below the world (display only): a touch there starts no swing.
          start.current = y <= HOMERUN_WORLD_H ? { x, y, sent: false } : null;
          return null;
        }
        y = Math.min(HOMERUN_WORLD_H, y);
        const s = start.current;
        if (kind === "up") {
          start.current = null;
          return null;
        }
        if (!s || s.sent) return null;
        const dx = x - s.x;
        const dy = y - s.y;
        if (dx * dx + dy * dy < startPx * startPx) return null;
        // The swing starts now: height from where the swipe began, angle from its direction (0 = level toward the
        // pitcher's side, + = upward = pulled to left field); a swipe the wrong way is a foul.
        s.sent = true;
        const angle = Math.round((Math.atan2(-dy, -dx) * 1800) / Math.PI);
        return { k: HOMERUN_INPUT_SWING, a: Math.round(s.y), b: Math.max(-900, Math.min(900, angle)), c: 0 };
      }}
      discreteTick={v9 ? readSwipe : noSwipe}
      keys={(kind, key, send) => {
        // homerunRev 9: ← / → held aim, ↑ held is a full swing, Space swings.
        if (v9) {
          if (key === "ArrowLeft" || key === "ArrowRight") {
            keyAim.current = kind === "down" ? (key === "ArrowLeft" ? 250 : -250) : 0;
            return true;
          }
          if (key === "ArrowUp") {
            keyFull.current = kind === "down";
            return true;
          }
          if (key !== " " && key !== "Spacebar") return false;
          if (kind === "down" && !reading.current) {
            reading.current = { ticks: 0, swipe: null, aim: keyAim.current, speed: keyFull.current ? HR9_TRIAL.full : HR9_TRIAL.smooth };
            send(swingStart(keyAim.current));
          }
          return true;
        }
        // homerunRev 5: C (or 1) Contact, P (or 2) Power, ← / → held aim, Space swings (or a mouse swipe).
        if (innings) {
          const k = key.length === 1 ? key.toLowerCase() : key;
          if (k === "ArrowLeft" || k === "ArrowRight") {
            keyAim.current = kind === "down" ? (k === "ArrowLeft" ? 250 : -250) : 0;
            return true;
          }
          if (k === " " || k === "Spacebar") {
            if (kind === "down") send({ k: HR5_INPUT_SWING, a: keyAim.current, b: 0, c: 0 });
            return true;
          }
          const m = k === "c" || k === "1" ? HOMERUN_MODE_CONTACT : k === "p" || k === "2" ? HOMERUN_MODE_POWER : -1;
          if (m < 0) return false;
          if (kind === "down") send(pick(m));
          return true;
        }
        // homerunRev 4: Space swings (a click does too; a click before the pitch moves the spot).
        if (spotGame) {
          if (key !== " " && key !== "Spacebar") return false;
          const st = drawn.current;
          const cur = st ? homerunCurrent(st) : null;
          if (kind === "down" && st && cur && st.tick >= cur.release - HOMERUN_V4_TAP_EARLY) send({ k: HOMERUN_INPUT_TAP, a: 0, b: 0, c: 0 });
          return true;
        }
        // homerunRev 3: C (or 1) Contact, P (or 2) Power; the swing itself is the mouse drag.
        if (!choose) return false;
        const k = key.toLowerCase();
        const m = k === "c" || k === "1" ? HOMERUN_MODE_CONTACT : k === "p" || k === "2" ? HOMERUN_MODE_POWER : -1;
        if (m < 0) return false;
        if (kind === "down") send(pick(m));
        return true;
      }}
      overlay={
        // homerunRev 3: the swing choice over the bottom of the field (below the plate), drawn in the arena so the world
        // reaches the bottom and lifted by the home bar.
        choose && !innings ? (send) => swingRow(send, false) : undefined
      }
      footer={
        // homerunRev 5 (Joe, 16 Nov 2026): the same row below the play area, as every other arcade game's controls, in
        // rooms and Practice alike; it keeps its height while it fades for the pitch, so the field never moves.
        v7 ? swingRow7 : innings ? (send) => swingRow(send, true) : undefined
      }
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** homerunRev 5's reveal picture: the field from above, every batted ball where it came down. */
function InningsField({ inn }: { inn: Hr5Inn }) {
  const land = useLandInTurn();
  const S = 0.55;
  const PX = 180;
  const PY = 288;
  const at = (spray: number, feet: number) => {
    const a = (spray / 10) * (Math.PI / 180);
    return { x: PX - Math.sin(a) * feet * S, y: PY - Math.cos(a) * feet * S };
  };
  const fence: string[] = [];
  for (let sp = -450; sp <= 450; sp += 30) {
    const p = at(sp, hr5Fence(sp));
    fence.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const left = at(450, 330);
  const right = at(-450, 330);
  const base = (n: number) => at([0, -450, 0, 450][n]!, [0, 90, 127, 90][n]!);
  const bases = [base(1), base(2), base(3)];
  const marks = inn.hits.filter((h) => h.st >= 0 && h.out !== HR5_WHIFF && h.out !== HR5_FOUL);
  return (
    <svg viewBox="0 18 360 282" className="w-full" style={{ maxWidth: 420, maxHeight: "34vh" }} role="img" aria-label="Where each batted ball landed">
      <path d={`M${PX},${PY} L${right.x},${right.y} L${fence.join(" L")} L${left.x},${left.y} Z`} fill="var(--jz-surface-2)" stroke="var(--jz-line)" strokeWidth={1.5} />
      <polyline points={fence.join(" ")} fill="none" stroke="var(--jz-text-3)" strokeWidth={3} />
      <path d={`M${PX},${PY} L${bases[0]!.x},${bases[0]!.y} L${bases[1]!.x},${bases[1]!.y} L${bases[2]!.x},${bases[2]!.y} Z`} fill="var(--jz-surface-3)" stroke="var(--jz-text-3)" strokeWidth={1.2} />
      {[...bases, { x: PX, y: PY }].map((b, i) => (
        <rect key={i} x={b.x - 3.5} y={b.y - 3.5} width={7} height={7} transform={`rotate(45 ${b.x} ${b.y})`} fill="var(--jz-white)" />
      ))}
      {marks.map((h, i) => {
        const p = h.out === HR5_HOMER ? at(h.spray, Math.max(h.feet, hr5Fence(h.spray) + 22)) : at(h.spray, Math.max(25, h.feet));
        const out = h.out === HR5_OUT_CAUGHT || h.out === HR5_CHOICE;
        // homerunRev 7: a hit into a lit gap is cyan.
        const colour = h.out === HR5_HOMER ? "var(--jz-gold)" : out ? "var(--jz-red)" : h.gap ? "var(--jz-cyan)" : "var(--jz-white)";
        return (
          <circle
            key={i}
            ref={land(i)}
            data-reveal-mark=""
            style={LAND_SVG_STYLE}
            cx={p.x}
            cy={p.y}
            r={h.out === HR5_HOMER ? 6.5 : 5.5}
            fill={out ? "none" : colour}
            stroke={colour}
            strokeWidth={2.4}
          />
        );
      })}
    </svg>
  );
}

function InningsReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "homerun") return null;
  const result = replayHomerunRun(puzzle.seed, myAnswer ?? "", puzzle.homerunRev, puzzle.level);
  const inn = result.state.inn;
  if (!inn) return null;
  const hits = inn.hits.filter((h) => h.out >= HR5_SINGLE && h.out <= HR5_HOMER).length;
  const longest = result.longest;
  if ((puzzle.homerunRev ?? 1) >= HOMERUN_REV_7) {
    // homerunRev 7 (the gallery's reveal): the spray chart, then home runs, gap hits and good takes.
    return (
      <div className="flex w-full flex-col items-center justify-start gap-2" data-homerun-reveal>
        <InningsField inn={inn} />
        <RevealLegend
          items={[
            { mark: <Dot colour="var(--jz-gold)" />, label: "Home run" },
            { mark: <Dot colour="var(--jz-cyan)" />, label: "Gap hit" },
            { mark: <Dot colour="var(--jz-white)" />, label: "Hit" },
            { mark: <Dot colour="var(--jz-red)" hollow />, label: "Caught" },
          ]}
        />
        <RevealStats
          stats={(puzzle.homerunRev ?? 1) >= HOMERUN_REV_8 ? [
            // homerunRev 8: what scores (runs, hits and walks).
            { label: inn.runs === 1 ? "Run" : "Runs", value: inn.runs, gold: true },
            { label: hits === 1 ? "Hit" : "Hits", value: hits },
            { label: (inn.onBase ?? 0) - hits === 1 ? "Walk" : "Walks", value: Math.max(0, (inn.onBase ?? 0) - hits) },
          ] : [
            { label: result.homers === 1 ? "Home run" : "Home runs", value: result.homers, gold: true },
            { label: (inn.gaps ?? 0) === 1 ? "Gap hit" : "Gap hits", value: inn.gaps ?? 0 },
            { label: inn.eye === 1 ? "Good take" : "Good takes", value: inn.eye },
          ]}
        />
      </div>
    );
  }
  return (
    <div className="flex w-full flex-col items-center justify-start gap-2" data-homerun-reveal>
      <InningsField inn={inn} />
      <RevealLegend
        items={[
          { mark: <Dot colour="var(--jz-gold)" />, label: "Home run" },
          { mark: <Dot colour="var(--jz-white)" />, label: "Hit" },
          { mark: <Dot colour="var(--jz-red)" hollow />, label: "Caught" },
        ]}
      />
      <RevealStats
        stats={[
          { label: "Hits", value: hits, gold: true },
          { label: "Runs", value: inn.runs },
          { label: "Longest", value: longest, unit: "ft" },
        ]}
      />
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  const { puzzle, myAnswer } = props;
  if (puzzle.type !== "homerun") return null;
  if ((puzzle.homerunRev ?? 1) >= HOMERUN_REV_5) return <InningsReveal {...props} />;
  const result = replayHomerunRun(puzzle.seed, myAnswer ?? "", puzzle.homerunRev, puzzle.level);
  // What the run did, part by part (the points are the stored score's, shown by the arcade reveal above).
  const lines = result.parts.map((part) => `${part.label}: ${part.detail}`);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.homers} home run{result.homers === 1 ? "" : "s"} · longest {result.longest} ft
      </p>
      {lines.map((line) => (
        <p key={line} className="shrink-0 text-center font-mono text-sm text-foreground">
          {line}
        </p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
        {(puzzle.homerunRev ?? 1) >= HOMERUN_REV_4 ? "Same ten pitches and fielders for everyone" : "Same ten pitches for everyone"}
      </p>
    </div>
  );
}

/** The seed is dealt on the server from the proved deal; every run is replayed there for scoring. */
export const homerunPuzzle: PuzzleDefinition = {
  key: "homerun",
  name: gameDisplayName("homerun"),
  category: "arcade",
  timeLimitMs: HOMERUN_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "homerun", seed: 1, homerunRev: HOMERUN_REV_DEALT }) satisfies HomerunPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
};
