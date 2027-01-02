import { useEffect, useMemo, useRef, useState } from "react";
import { devWarp } from "@/lib/arcade/devWarp";

import { Segmented } from "@/design/components/Segmented";
import { playTone } from "@/lib/sound";

import { useGameLookRef } from "@/lib/skins/equipped";
import { lookKey } from "@/lib/arcade/skins/look";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  minigolfCheckpoint,
  minigolfGameFor,
  minigolfStdParts,
  MG_AIM,
  MG_INPUT_CHIP,
  MG_INPUT_PUTT,
  MG_POWER_MAX,

  MINIGOLF_HOLES,
  MINIGOLF_REV,
  MINIGOLF_REV_SIG,
  MINIGOLF_RUN_TICKS_V3,
  MINIGOLF_W,
  type MinigolfState,
} from "@/lib/arcade/minigolf";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import type { ArenaSceneView } from "@/lib/arcade/arenaScene.renderer";
import { MG5_END_HOLD_MS, MG5_FINISH_MS, MG_PRESENT, MG_PRESENT_TIP, drawMinigolfV5, mg5Aims, mg5OnMapButton, mg5Outcome, mg5PlanRect, mg5Reset, mg5SceneDusk, mg5SkipSweep, mg5SweepHolds } from "@/lib/arcade/minigolfV5.renderer";
import { drawMinigolfCourse, drawMinigolfFinish, drawMinigolfPlay, minigolfShowsFinish, minigolfCamera, minigolfSceneFor, noteMinigolfHud, MINIGOLF_BG, MINIGOLF_VIEW_H, type MinigolfAim } from "@/lib/arcade/minigolf.renderer";
import { courseArtKey } from "@/lib/arcade/skins/minigolfCourse";
import { SPORTS_CHECKPOINT_INTERVAL } from "@/lib/arcade/sportsKit";
import { withArcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { MINIGOLF_FX } from "@/lib/arcade/sportsFx.renderer";
import { encodeMinigolfRun, minigolfCourseOf, replayMinigolfPuzzle } from "@/lib/duel/minigolf";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { MinigolfPuzzleData } from "@/lib/duel/types";
import { minigolfAimTick, minigolfSounds } from "@/lib/fx/gameSounds";

import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { golfAimOfKey, golfPull, golfShotFields } from "@/lib/arcade/golfAim";
import { UPRIGHT_ON_TURNED, withUprightText } from "@/lib/arcade/uprightText";
import { withUprightSprites } from "@/lib/arcade/uprightSprites";

import { MinigolfBox } from "./minigolfBox";
import { GolfControls } from "./minigolfSigns";
import { MinigolfReveal } from "./minigolfReveal";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/**
 * Fixed intro still, in the signed pier look from above (Dec 2026): the hole's striped felt in its cream kerb on the
 * pier's boards, the windmill with its red and navy sails, a stone-edged pond, the flag, and the ball in the gold power
 * ring with the short white line ahead and the steel putter behind.
 */
function IntroExample() {
  const sail = (turn: number, fill: string) => (
    <g key={turn} transform={`rotate(${turn} 104 44)`}>
      <rect x="101" y="20" width="6" height="21" fill={fill} stroke="#FFF0D6" strokeWidth="1" />
      <path d="M101 27 H107 M101 34 H107" stroke="#FFF0D6" strokeWidth="0.8" />
    </g>
  );
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg viewBox="0 0 195 110" width={195} height={110} aria-hidden="true" style={{ background: "#7C4F40", borderRadius: 10 }}>
        <path d="M0 14 H195 M0 32 H195 M0 50 H195 M0 68 H195 M0 86 H195 M0 104 H195" stroke="#4A2622" strokeWidth="1.2" />
        <rect x="12" y="8" width="171" height="94" rx="12" fill="#3C9A3A" stroke="#F2D9C0" strokeWidth="5" />
        <path d="M38 11 H64 V99 H38 Z M90 11 H116 V99 H90 Z M142 11 H168 V99 H142 Z" fill="#2F8431" />
        {/* The pond in its ring of stones. */}
        <ellipse cx="134" cy="80" rx="19" ry="12" fill="#CDA08C" />
        <ellipse cx="134" cy="80" rx="15" ry="8.6" fill="#2A5F9A" />
        <path d="M125 78 q 5 -3 10 0 t 9 0" fill="none" stroke="#A9D3F2" strokeWidth="1" />
        {/* The windmill, seen from above, and its red-capped wall. */}
        <rect x="102" y="58" width="4" height="42" rx="2" fill="#C32A38" stroke="#FFF0D6" strokeWidth="0.8" />
        <rect x="92" y="32" width="24" height="24" rx="3" fill="#F5E2CC" />
        <path d="M94 32 h5 v24 h-5 z M109 32 h5 v24 h-5 z" fill="#C32A38" />
        {[24, 204].map((a) => sail(a, "#C32A38"))}
        {[114, 294].map((a) => sail(a, "#22346F"))}
        <circle cx="104" cy="44" r="4" fill="#B8742C" stroke="#7A4614" strokeWidth="1" />
        {/* The cup and its navy flag. */}
        <circle cx="160" cy="34" r="5" fill="#0B0E14" stroke="#FFFFFF" strokeWidth="1.4" />
        <line x1="160" y1="34" x2="163" y2="15" stroke="#FFF6E4" strokeWidth="1.6" />
        <path d="M163 14 L177 17 L163 23 Z" fill="#1D2A5C" />
        {/* The ball in its power ring, the line ahead of it and the putter behind. */}
        <path d="M47.6 61.6 L82 44 L49.6 65.6 Z" fill="#FFFFFF" />
        <circle cx="38" cy="68" r="11" fill="none" stroke="#1F5A24" strokeWidth="3.4" />
        <path d="M41.8 78.3 A11 11 0 1 1 33.4 58" fill="none" stroke="#F2C24A" strokeWidth="3.4" />
        <circle cx="38" cy="68" r="5" fill="#FFFFFF" />
        <g transform="rotate(-29 38 68)">
          <rect x="20" y="58" width="6" height="20" rx="3" fill="#B9C0CC" stroke="#6F7787" strokeWidth="0.8" />
          <rect x="21.6" y="62" width="2.6" height="12" rx="1.3" fill="#1D2A5C" />
        </g>
      </svg>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: MinigolfPuzzleData | null = puzzle.type === "minigolf" ? puzzle : null;
  const aim = useRef<MinigolfAim | null>(null);
  const anchor = useRef<{ x: number; y: number; three: boolean } | null>(null);
  const pars = data?.pars;
  // golfRev 3 (the Crazy Golf overhaul): a putt or a lofted chip, chosen on the switch under the course.
  const v3 = (data?.golfRev ?? 1) >= 3 && (data?.holes?.length ?? 0) === MINIGOLF_HOLES;
  const [shotKind, setShotKind] = useState<"putt" | "chip">("putt");
  const chipRef = useRef(false);
  chipRef.current = v3 && shotKind === "chip";
  // golfRev 5 (the signed Sports redesign, gallery #715): the 3D view when its switch is on, the signed HUD and the map.
  const v5 = v3 && (data?.golfRev ?? 1) >= MINIGOLF_REV_SIG;
  const [mapOpen, setMapOpen] = useState(false);
  MG_PRESENT_TIP.chip = shotKind === "chip";
  useEffect(() => {
    if (!v5) return;
    mg5Reset();
    return () => mg5Reset();
  }, [v5, data?.seed, data?.holes?.join(",")]);
  const toneStep = useRef(-1);
  // The landscape board (lane F, desktop size PR 3b; lib/gameFrame/landscape.ts): the course drawn turned in the rotor.
  // The stage's pointer already arrives in the world's own points (ArcadeCanvasStage, tapMapping.ts arenaPointer); the
  // text is drawn upright, the HUD goes to the panel, and the power pill's backing turns back to lie flat.
  const turnedRef = useRef(false);
  const rotate = useDesktopPresentation().rotate;
  turnedRef.current = rotate;
  // The player's own equipped skin and world theme (wave 2; display only, src/lib/skins/equipped.ts).
  const [look, lookRef] = useGameLookRef("minigolf");
  // `deck` is drawn under the 2D world too, which takes a loss's dusk itself; the scene beside it takes the same.
  const deck = useMemo(() => minigolfSceneFor(look, v5), [look, v5]);
  const scene = useMemo(
    () => (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => {
      deck(ctx, view);
      if (v5) mg5SceneDusk(ctx, view.left, view.top, view.right, view.bottom);
    },
    [deck, v5],
  );
  // The game the stage runs: the stored pars' sim, drawn with the aim the finger is holding (presentation only).
  const game = useMemo<ArcadeGame<MinigolfState, ArcadeInputEvent | null>>(() => {
    // devWarp: development only (review shots, scripts/shots/minigolf-v5-shots.ts); production plays the game as is.
    const base = devWarp("minigolf", minigolfGameFor(pars ?? undefined, data?.golfRev, minigolfCourseOf(data)));
    // The live view (3 Nov 2026, display only): the hole under its fixed camera with its effects, the HUD unzoomed.
    // golfRev 3's rubber band reaches the finger: its point (view px) is carried into the hole's own world px here.
    const aimIn = (s: MinigolfState): MinigolfAim | null => {
      const a = aim.current;
      const turn = turnedRef.current ? UPRIGHT_ON_TURNED : 0;
      if (!a || a.hx === undefined || a.hy === undefined) return a && turn ? { ...a, turn } : a;
      const cam = minigolfCamera(s);
      return { ...a, hx: (a.hx - cam.x) / cam.k, hy: (a.hy - cam.y) / cam.k, ...(turn ? { turn } : null) };
    };
    const world = withArcadeFx(MINIGOLF_FX, (ctx, s) => drawMinigolfCourse(ctx, s, aimIn(s), lookRef.current));
    if ((data?.golfRev ?? 1) >= MINIGOLF_REV_SIG)
      return {
        ...base,
        // golfRev 5 in 2D (the 3D view off): the course art from above with the pads, the signed HUD and plan.
        draw: (ctx, s) => {
          // Turned (the landscape board): every text upright, and the chips' values noted for the panel as golfRev 3's.
          const turned = turnedRef.current;
          noteMinigolfHud(s);
          withUprightSprites(turned ? UPRIGHT_ON_TURNED : 0, () =>
            withUprightText(ctx, turned ? UPRIGHT_ON_TURNED : 0, () =>
              drawMinigolfV5(ctx, s, performance.now(), () => deck(ctx, { worldW: MINIGOLF_W, worldH: MINIGOLF_VIEW_H, left: 0, top: 0, right: MINIGOLF_W, bottom: MINIGOLF_VIEW_H, scale: 1 }), MINIGOLF_VIEW_H, lookRef.current),
            ),
          );
        },
      };
    return {
      ...base,
      draw: (ctx, s, size) => {
        const turned = turnedRef.current;
        // Turned: every text upright (uprightText.ts), and the HUD's values noted for the panel, never drawn in the world.
        withUprightSprites(turned ? UPRIGHT_ON_TURNED : 0, () =>
          withUprightText(ctx, turned ? UPRIGHT_ON_TURNED : 0, () => drawMinigolfPlay(ctx, s, () => world(ctx, s, size), MINIGOLF_VIEW_H, lookRef.current, turned)),
        );
        // Stage 12 F6 (5 Dec 2026): the scorecard, drawn upright on its own (never through the upright-text patch).
        if (minigolfShowsFinish(s)) drawMinigolfFinish(ctx, s, MINIGOLF_VIEW_H, turned);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pars?.join(","), data?.golfRev, data?.holes?.join(","), data?.level, scene]);

  /** The pull from the touch-down point to the finger: the putt goes the other way. */
  const pullOf = (x: number, y: number) => golfPull(anchor.current, x, y, chipRef.current);
  /**
   * golfRev 5 in 3D: the finger's point turned about the touch-down point through the low camera (up the screen is the
   * view's way on, MG_PRESENT.forward), so a drag straight down putts straight up the view; the input stays the same
   * world aim. Elsewhere the point as it is.
   */
  const viewPoint = (x: number, y: number): [number, number] => {
    const a = anchor.current;
    // A pull keeps the view it began in: the 3D course can arrive, or go, under a finger already pulling.
    if (!v5 || !a || !a.three) return [x, y];
    const f = MG_PRESENT.forward;
    const sx = x - a.x;
    const sy = y - a.y;
    return [a.x - f.y * sx - f.x * sy, a.y + f.x * sx - f.y * sy];
  };

  /** golfRev 3: a soft tone rising with the pull's power, sounded at each twelfth of the way (presentation only). */
  const toneFor = (power: number | null) => {
    if (!v3 || power === null) {
      toneStep.current = -1;
      return;
    }
    const step = Math.round(power * 12);
    if (step === toneStep.current) return;
    toneStep.current = step;
    // Joe's aim tick, pitched by the same steps, once its file is loaded; the synthesised tone until then.
    if (!minigolfAimTick(power)) playTone(240 + power * 620, 45, "sine", 0.05);
  };
  const shotPayload = (a: { dx: number; dy: number; power: number }): PointerPayload =>
    golfShotFields(a, chipRef.current, { putt: MG_INPUT_PUTT, chip: MG_INPUT_CHIP }, MG_POWER_MAX);

  /** golfRev 5's map: a tap on the MAP button opens the plan; any tap while it is open closes it (display only). */
  const setMap = (open: boolean) => {
    MG_PRESENT.mapOpen = open;
    setMapOpen(open);
  };

  /** The finger is off the ball: nothing is held, nothing is drawn. */
  const letDown = () => {
    anchor.current = null;
    aim.current = null;
    MG_PRESENT.aim = null;
    MG_PRESENT.pull = null;
    toneFor(null);
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      letDown();
      const st = MG_PRESENT.state;
      if (v5 && MG_PRESENT.mapOpen) {
        setMap(false);
        return null;
      }
      // A touch on the hole ends its opening sweep, and is the start of the pull.
      if (v5 && st && MG_PRESENT.three) mg5SkipSweep(st);
      if (v5 && st && !MG_PRESENT.three && !MG_PRESENT.mapEl && mg5OnMapButton(x, y) && mg5PlanRect(st)?.mode === "button") {
        setMap(true);
        return null;
      }
      anchor.current = { x, y, three: MG_PRESENT.three };
      return null;
    }
    const held = () => pullOf(...viewPoint(x, y));
    const pull = held();
    // golfRev 5 on: what is drawn is what is played. A finger already down pulls from the moment the ball lies still.
    const aims = !v5 || !MG_PRESENT.state || mg5Aims(MG_PRESENT.state, performance.now());
    if (kind === "move") {
      aim.current = pull;
      if (v5 && anchor.current) MG_PRESENT.pull = held;
      toneFor(aims ? (pull?.power ?? null) : null);
      return null;
    }
    letDown();
    if (!pull || !aims) return null;
    if (!pull.chip) MG_PRESENT.lastPower = pull.power;
    return shotPayload(pull);
  };

  return (
    <div data-stage-column="2" className="flex min-h-0 w-full flex-1 flex-col">
      <ArcadeCanvasStage
        diagKey="minigolf"
        label={gameDisplayName("minigolf")}
        background={MINIGOLF_BG}
        fitWorld
        scene={scene}
        sceneKey={() => `${lookKey(lookRef.current)}${courseArtKey()}:${MG_PRESENT.dusk}`}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={MINIGOLF_W}
        worldH={MINIGOLF_VIEW_H}
        game={game}
        // The landscape board is the flat course: the 3D camera stands behind the ball, so turning its picture would lay the whole scene on its side.
        view3dOff={rotate}
        view3d={v5 ? "minigolf" : undefined}
        look3d={lookRef}
        view3dFill={v5 && !rotate}
        overlayBelowWorld={v5}
        startHold={v5 ? (s) => mg5SweepHolds(s, performance.now()) : undefined}
        endHoldMs={() => (v5 ? MG5_END_HOLD_MS : finishPlaqueHoldMs("minigolf"))}
        sounds={minigolfSounds}
        checkpoint={minigolfCheckpoint}
        interval={SPORTS_CHECKPOINT_INTERVAL}
        encodeRun={encodeMinigolfRun}
        discrete
        inputKind={MG_INPUT_PUTT}
        pointer={(kind, x, y) => pointer(kind, x, y)}
        // The phone took the touch: the pull is let down, never played.
        cancelPointer={letDown}
        keys={(kind, key, send, state) => {
          // Desktop: Left / Right turn the aim, Up / Down set the power, Space plays the shot; golfRev 3: C switches putt / chip.
          if (state.phase !== MG_AIM) return false;
          const cur = aim.current ?? { dx: 0, dy: -1, power: 0.4, chip: chipRef.current };
          if (kind !== "down") return ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", ...(v3 ? ["c", "C"] : [])].includes(key);
          if (v3 && (key === "c" || key === "C")) {
            const next = shotKind === "chip" ? "putt" : "chip";
            setShotKind(next);
            chipRef.current = next === "chip";
            aim.current = { ...cur, chip: next === "chip" };
            return true;
          }
          const stepped = golfAimOfKey(cur, key);
          if (stepped) aim.current = stepped;
          if (stepped && v5) MG_PRESENT.aim = { dx: stepped.dx, dy: stepped.dy, power: stepped.power, chip: chipRef.current };
          else if (key === " " && aim.current) {
            const a = aim.current;
            aim.current = null;
            send(shotPayload(a));
          } else return false;
          return true;
        }}
        overlay={
          v5 && !rotate ? (
            // The signed look: a sign for each shot in the bottom corners and the round map button (the landscape board
            // keeps its switch under the board, upright, as golfRev 3).
            <GolfControls
              shot={shotKind}
              onShot={(v) => {
                setShotKind(v);
                chipRef.current = v === "chip";
              }}
              mapOpen={mapOpen}
              onMap={setMap}
            />
          ) : undefined
        }
        footer={
          v3 && (!v5 || rotate)
            ? () => (
                // golfRev 3: putt or chip, one tap, under the course (never over the tee, the ball or the aim).
                <div data-game-controls="shot" className="flex shrink-0 justify-center px-3 pt-2">
                  <Segmented
                    label="Shot"
                    radio
                    value={shotKind}
                    onChange={(v) => {
                      setShotKind(v);
                      chipRef.current = v === "chip";
                    }}
                    options={[
                      { value: "putt", label: "Putt", data: { "data-shot": "putt" } },
                      { value: "chip", label: "Chip", data: { "data-shot": "chip" } },
                    ]}
                  />
                </div>
              )
            : undefined
        }
        onSubmit={onSubmit}
        onDraftAnswer={onDraftAnswer}
      />
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "minigolf") return null;
  return <MinigolfReveal puzzle={puzzle} answer={myAnswer ?? ""} />;
}

/** The box's line in the signed words, from the stored counts. */
function golfResultLine({ extra }: StoredRun): string | null {
  if (extra["flagged"]) return null;
  const pars = extra["pars"];
  const holes = Array.isArray(pars) ? pars.length : 0;
  if (holes > 0 && extra["holed"] === holes) return extra["atPar"] !== holes ? "Five holed" : extra["birdies"] ? "Five at par or better" : "Five at par";
  const ended = Number(extra["endedSeconds"]);
  if (ended >= MINIGOLF_RUN_TICKS_V3 / TICKS_PER_SECOND) return "Out of time";
  const taken = extra["taken"];
  return Array.isArray(taken) && taken.length === holes && Number(taken[holes - 1]) > 0 ? "Out of strokes" : null;
}

/** The course is dealt on the server (a proven bank course and its pars); every run is replayed there for scoring. */
export const minigolfPuzzle: PuzzleDefinition = {
  key: "minigolf",
  name: gameDisplayName("minigolf"),
  category: "arcade",
  // golfRev 3 runs 90 s (the Crazy Golf overhaul; golfRev 1 and 2 rounds were 120 s and still replay to their length).
  timeLimitMs: (MINIGOLF_RUN_TICKS_V3 / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "minigolf", seed: 1, golfRev: MINIGOLF_REV, pars: [2, 3, 3, 3, 3] }) satisfies MinigolfPuzzleData,
  check: () => false,
  revealHeading: "Your round",
  IntroExample,
  Stage,
  Reveal,
  // The round's end (December 2026): the finish plays on the last hole itself, then the scorecard.
  roundEnd: arcadeRoundEnd<MinigolfState>({
    outcome: (s) => {
      const out = mg5Outcome(s);
      return out.win ? { result: "win" } : { result: "loss", cause: out.limit ? "strokes" : "clock" };
    },
    finishMs: MG5_FINISH_MS,
    Box: MinigolfBox,
    line: golfResultLine,
  }),
};
