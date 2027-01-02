import { registerEndPicture } from "@/lib/roundEnd/playPicture";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { demoCut } from "@/lib/arcade/demoFeed";
import { auditEventAt } from "@/lib/arcade/auditInput";
import {
  inputAt,
  recordInput,
  ARCADE_INPUT_DRAG,
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import type { ArenaAmbient, ArenaSceneView } from "@/lib/arcade/arenaScene.renderer";
import { arcadeWorldPoint, arenaPointer, arenaSize, isRotatedArena } from "@/components/puzzles/tapMapping";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { useGameKeys } from "@/lib/desktop";
import { slowCanvasRatio } from "@/lib/arcade/slowFrames";
import { arenaFrame, cancelArenaFrame, canvasRatio } from "@/lib/battery";
import { startCanWait } from "@/components/moments/startGate";
import type { GameLook } from "@/lib/arcade/skins/look";
import { withCharacter } from "@/lib/arcade/cast/cast";
import { useCharacterRef } from "@/lib/squad/useCharacter";
import { threeConditionsHold, threeViewWanted } from "@/lib/three/gate";
import { THREE_BUILD_WAIT_MS, THREE_FIRST_WAIT_MS, useArenaThreeView } from "./useArenaThreeView";
import { takeHud, withHudInWorld } from "@/lib/arcade/hudPlacement";
import { ARENA_HUD_IN_PANEL, useArenaMount } from "@/lib/gameFrame/arena";
import { hudCut } from "@/lib/gameFrame/hudBands";
import { withArcadeFxInset } from "@/lib/arcade/arcadeFx.renderer";
import { arenaPanelsHidden } from "@/lib/gameFrame/screenMode";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { useLiveScore } from "@/components/puzzles/useLiveScore";
import { liveScoreWanted, publishLiveScore } from "@/lib/rated/liveScore";
import type { GhostReading } from "@/lib/live/liveGhost";
import { useLiveGhostPublisher } from "@/lib/live/useLiveGhostPublisher";
import type { RivalRead } from "@/lib/live/rival/rules";
import { usePublishRival } from "@/lib/live/rival/usePublishRival";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { clearLiveHud, offerLiveHud } from "@/lib/rated/liveHud";
import { arcadeRunTiming } from "@/lib/arcade/runTiming";
import { ControlSchemeContext } from "@/lib/gameControls";
import { holdRoundEnd } from "@/lib/roundEnd/run";
import { TAP_SLIP_PX } from "./touch";
import { LiveDriveContext } from "@/components/puzzles/liveDrive";

/**
 * Checks only (desktop-fairness-check): when a page sets `window.__duelzWorldPoints` to an array, every
 * pointer position the stage maps is pushed onto it, so a check can compare the world points a phone
 * and the desktop presentation give for the same gesture. Never set by the app.
 */
function probeInput(point: { x: number; y: number } | null): void {
  const list = typeof window !== "undefined" ? (window as unknown as { __duelzWorldPoints?: unknown[] }).__duelzWorldPoints : undefined;
  if (Array.isArray(list)) list.push(point);
}

/** Checks only, as probeInput: every payload a pointer gesture queues, onto `window.__duelzPayloads`. */
function probePayload(payload: PointerPayload): void {
  const list = typeof window !== "undefined" ? (window as unknown as { __duelzPayloads?: unknown[] }).__duelzPayloads : undefined;
  if (Array.isArray(list)) list.push({ ...payload });
}

export interface PointerPayload {
  /** Event kind for the pointer/tick path (default 7, a drag); discrete games use inputKind. */
  k?: number;
  a: number;
  b: number;
  c: number;
  /** The event's fourth field (default 0; discrete games only): Cue Ball poolRev 2's spin dot, Curl Champ curlRev 2's start. */
  d?: number;
}

interface Props<S, C> {
  diagKey: string;
  label: string;
  background: string;
  seed: number;
  enabled: boolean;
  locked: boolean;
  worldW: number;
  worldH: number;
  /**
   * Arcade games: size the arena to the world's aspect at the largest uniform scale
   * that fits (ArcadeArenaSlot), so the world is never stretched or cropped.
   */
  fitWorld?: boolean;
  /** A responsive renderer that projects into the entire portrait slot. */
  fillSlot?: boolean;
  /**
   * The game's own fixed world, where `worldW`/`worldH` are only its view of this screen's shape (Minefield's play area, Orbit's
   * upright phone): what the slot declares, the same on every device. The arena is still laid out by the view.
   */
  playWorld?: { w: number; h: number } | undefined;
  /**
   * The game's own scenery beyond the world on the arcade play screen (fitWorld only;
   * display only, painted once per size and per sceneKey, never per frame).
   */
  scene?: (ctx: CanvasRenderingContext2D, view: ArenaSceneView, state: S) => void;
  /** Repaints the scene when this changes (e.g. the level, whose ground the scene meets). */
  sceneKey?: (state: S) => string | number;
  /** The scene runs under the game header too (ArcadeArenaSlot's `sceneUnderHeader`; Gemstone, Minefield). */
  sceneUnderHeader?: boolean;
  /** With fitWorld: centre the world vertically in its box instead of top-anchoring it (Tilt; display only). */
  centreWorld?: boolean;
  /** With fitWorld and a scene: the game's slow moving fill beyond the world (arenaFills.renderer.ts; display only). */
  ambient?: ArenaAmbient;
  /** Opt in when the renderer must preserve circular geometry in screen pixels. */
  renderAtCanvasSize?: boolean;
  /** A responsive portrait world draws to its slot, retaining uniform fit on desktop. */
  portraitFill?: boolean;
  game: ArcadeGame<S, ArcadeInputEvent | null>;
  checkpoint: (state: S) => C;
  interval: number;
  encodeRun: (run: {
    seed: number;
    claimedScore: number;
    events: ArcadeInputEvent[];
    endTick: number;
    checkpoints: C[];
  }) => string;
  /**
   * Maps a pointer event (world coordinates) to the k = 7 payload the sim should
   * receive. Returning null on "down" ignores that pointer altogether.
   */
  /** Event kind recorded (default 7, a drag). */
  inputKind?: number;
  /** Discrete gestures: every payload is queued and sent once, one per tick. */
  discrete?: boolean;
  /** Called every tick; a non-null payload replaces the pointer's wanted payload. */
  tickInput?: (state: S) => PointerPayload | null;
  /**
   * Discrete stages only (3 Nov 2026, Blockzone's soft drop): called every tick before the queue is read;
   * a non-null payload joins the queue like a gesture's (tickInput is not read in discrete mode). `endsAt`: when the tick about
   * to run ends, on performance.now()'s clock, for a game that places a press inside its tick (Charge & Bank, bankRev 4).
   */
  discreteTick?: (state: S, endsAt: number) => PointerPayload | null;
  /** The game's own completion cue when it fires as the run ends (state: the last frame), else null; see completeFx. */
  completeCue?: (state: S) => string | null;
  /** Render-side sound observer, created per run and stopped on teardown. */
  sounds?: () => { frame: (state: S, running: boolean) => void; stop: () => void };
  /**
   * The desktop rotate mode only (31 Oct 2026; Cue Ball): HUD chips drawn upright on their own strip above the
   * turned world, `height` CSS px tall, in world px `worldW` wide centred (the game leaves them off its turned
   * canvas). Never drawn anywhere else: on a phone the game draws its HUD on its canvas exactly as before.
   */
  hud?: { height: number; worldW: number; draw: (ctx: CanvasRenderingContext2D, state: S) => void };
  /**
   * The landscape board (lane F, desktop size PR 3c; lib/gameFrame/landscape.ts): while the world is turned the canvas HUD is
   * never drawn in it, even with the panels hidden: its values go to the panel, or the corner under the timer. Opt-in per
   * game (Orbit); every other game draws as before.
   */
  hudOutWhenTurned?: boolean;
  /** Controls drawn over the canvas (absolute), never shrinking the play area; a function gets the same `send` as `footer`. */
  overlay?: ReactNode | ((send: (payload: PointerPayload) => void) => ReactNode);
  /**
   * The overlay may reach below the world into the arena slot's spare height (3 Nov 2026, Curl Champ's In / Out /
   * Throw row between the hog line and the house drawn by the scene): the world box stops clipping its children.
   * The slot itself still clips, and the canvas is the world box's own size, so nothing else changes.
   */
  overlayBelowWorld?: boolean;
  /** Controls below the canvas which can enqueue the same recorded inputs as pointer gestures. */
  footer?: ((send: (payload: PointerPayload) => void) => ReactNode) | undefined;
  /**
   * The landscape board (lane F, desktop size PR 3c; lib/gameFrame/landscape.ts): the footer used in place of `footer` while the
   * world is turned, so a control that sits in the world's corner on the upright board (Orbit's SET CHECKPOINT) is an upright
   * button outside the rotor instead. Drawn after `footer`, which a game gives only for revisions that never run live. Absent:
   * nothing is added.
   */
  turnedFooter?: ((send: (payload: PointerPayload) => void) => ReactNode) | undefined;
  /** Opt in to discarding an interrupted gesture instead of treating it as a release. */
  cancelPointer?: () => PointerPayload | null | void;
  /**
   * Touches anywhere in the arena slot reach `pointer`, not only those on the world box (Cue Ball, poolRev 9: a view that
   * fills the slot is aimed and pulled from anywhere in it, and a pull runs on past its foot). Points are then neither
   * clamped to the world nor rounded to its px, so a slow drag loses nothing. Input mapping only.
   */
  wholeSlot?: boolean;
  /** A second finger while the first is down (Cue Ball's pinch), in the same world points; it never queues an input. */
  secondPointer?: (kind: "down" | "move" | "up", x: number, y: number, at: number) => void;
  /**
   * A second thumb that lands while the first is still down (2 Jan 2027, the fault hunt: it was thrown away, so quick two-thumb
   * play lost every other tap). `each`: every finger's touches reach `pointer`, told apart by its `finger`, for games of taps
   * and buttons. `next`: the newest finger is the one that plays; the one before it is let go of (a tap it had just made
   * still counts), for games read one gesture at a time. `taps`: as `next`, but a finger already dragging something keeps the
   * board, for cards and tiles. Left out, only the first finger plays. Input mapping only.
   */
  fingers?: "each" | "next" | "taps" | undefined;
  /** A finger whose press says nothing yet (the game isn't ready for it) is still followed, so its moves count once it is. */
  followsAll?: boolean;
  /** `at` is the touch's own time (ms, on performance.now()'s clock), for a gesture whose speed matters; `finger` tells two apart (`fingers`). */
  pointer: (kind: "down" | "move" | "up", x: number, y: number, at: number, finger: number) => PointerPayload | null;
  /**
   * A mouse moving over the canvas with no button held (computer layout; Bastion's aim follows the mouse). Never
   * called for touch or pen, and never while a pointer is down (that is `pointer`'s "move").
   */
  hover?: (x: number, y: number) => PointerPayload | null;
  /**
   * Desktop keys (src/lib/desktop.ts useGameKeys): each key down/up with `send`, the very
   * queue pointer gestures feed, and the current state; return true when the key was used.
   * Never called while the stage is locked, submitted or over.
   */
  keys?: (kind: "down" | "up", key: string, send: (payload: PointerPayload) => void, state: S, event: KeyboardEvent) => boolean;
  onSubmit: (answer: string) => void;
  onDraftAnswer?: ((answer: string) => void) | undefined;
  /**
   * Display only: how long (ms) to keep drawing an ended run before submitting it, so an end animation
   * plays out (Orbit's out-of-fuel sputter). The answer is the run as it ended; 0 or absent submits at once.
   */
  endHoldMs?: (state: S) => number;
  /**
   * Display only: true while a run waits for its first tick (Crazy Golf's opening sweep over the first hole). Asked only
   * before anything has ticked; the run, its input log and its own clock start when it says false. Absent: at once.
   */
  startHold?: ((state: S) => boolean) | undefined;
  /** The points this run would lose if it went wrong now, for the room's TV (Charge & Bank's unbanked charge). Display only. */
  liveRisk?: ((state: S) => number) | undefined;
  /** Display only: the ticks the shown clock has used, where a sim's own time can stand still (Curl Champ's red throws); absent: the sim's tick. */
  clockTick?: ((state: S) => number) | undefined;
  /**
   * A course game's ghost reading (stage 3 PR 4, src/lib/live/courseGhosts.ts): published while a room's live feed asks, so the
   * other players see this run as a ghost. Display only; read, never written back.
   */
  ghost?: (state: S) => GhostReading | null;
  /** A ranked race's own place (src/lib/live/rival/reads.ts), published while the room asks. Display only; read, never written back. */
  rival?: RivalRead;
  /** What the header and the rivals see while the run is on, in place of the whole running score (Landing Lights: its
   * landings only). Display only. */
  liveScore?: (state: S) => number;
  /**
   * The 3D engine (14 Dec 2026; display only): the game id whose 3D view (lib/three/gate.ts THREE_VIEWS) draws the world
   * when its switch is on and the device allows; the sim, input log and pointer mapping are unchanged either way.
   */
  view3d?: string | undefined;
  /** The flat picture for now, the 3D view back when this clears (Crazy Golf on the landscape board). */
  view3dOff?: boolean;
  /**
   * With view3d on the arcade play screen: the 3D canvas fills the play area from the world box's slot down to the
   * screen's foot, full width (Apex, the Sports redesign, Dec 2026). It is laid into the play screen under the game
   * column (like the scene), takes no touches, and carries the world box's place in it as `data-box="x,y"` (CSS px).
   * The world box, its 2D canvas and the pointer mapping are unchanged.
   */
  view3dFill?: boolean;
  /** The player's equipped look for the 3D view (display only; src/lib/skins/equipped.ts useGameLookRef's ref). */
  look3d?: { readonly current: GameLook } | undefined;
}

/**
 * The canvas loop shared by the finger-driven arcade games: fixed 60 Hz ticks,
 * at most one k = 7 event a tick (only when the payload changes), checkpoints,
 * drafts every 500 ms and an automatic submit when the sim says it is over.
 */
/** The view3dFill views that take the canvas as they are given it (Crazy Golf, Home Run and Curl Champ set their own width). */
const COLUMN_FILLS: ReadonlySet<string> = new Set(["racing"]);
const givenFill = (node: HTMLElement): boolean => node.dataset["threeFill"] !== undefined && COLUMN_FILLS.has(node.dataset["threeView"] ?? "");
/** Whether this 3D fill canvas is laid over the computer layout's play area (placeThreeFill). */
const columnFill = (host: HTMLElement | null, node: HTMLElement): boolean => host?.dataset["layout"] === "desktop" && givenFill(node);

/**
 * Lays the 3D fill canvas (view3dFill) over the play screen from the world's slot to the screen's foot, full width, and
 * notes the world box's place in it (data-box). Writes only when the geometry changes. Display only.
 */
function placeThreeFill(host: HTMLElement, world: HTMLElement | null): void {
  const node = host.querySelector<HTMLCanvasElement>(":scope > canvas[data-three-fill]");
  if (!node || !world) return;
  const hostBox = host.getBoundingClientRect();
  const slot = world.closest<HTMLElement>("[data-arena-slot]") ?? world;
  const slotBox = slot.getBoundingClientRect();
  const worldBox = world.getBoundingClientRect();
  // The framed game screen (lib/deskFrame/): the fill is the framed board's own box, never the window behind the frame. The
  // place is a margin and a greatest width, because the 3D views themselves hold a fill at left 0 and width 100 %.
  const framed = host.hasAttribute("data-desk-frame");
  const left = framed ? Math.round(slotBox.left - hostBox.left) : 0;
  const top = Math.round(slotBox.top - hostBox.top);
  const height = Math.max(1, Math.round((framed ? slotBox.bottom : hostBox.bottom) - slotBox.top));
  const css = framed ? `${top}|${height}|${left}|${Math.round(slotBox.width)}` : `${top}|${height}`;
  if (node.dataset["fillAt"] !== css) {
    node.dataset["fillAt"] = css;
    node.style.top = `${top}px`;
    node.style.height = `${height}px`;
    node.style.marginLeft = framed ? `${left}px` : "";
    node.style.maxWidth = framed ? `${Math.round(slotBox.width)}px` : "";
  }
  // On a computer's plain arena (24 Dec 2026) the picture fills the play area between the rail and the room panel (the play screen's own
  // padding), so a camera centred on the canvas is centred on the world. Only for a view that doesn't place its own canvas; the framed
  // board keeps its own box (above), and a phone's is as before.
  let columnLeft = 0;
  if (!framed && columnFill(host, node)) {
    const key = `${Math.round(hostBox.width)}|${Math.round(worldBox.left)}`;
    if (node.dataset["columnAt"] !== key) {
      node.dataset["columnAt"] = key;
      const pad = getComputedStyle(host);
      const from = Math.round(parseFloat(pad.paddingLeft) || 0);
      node.style.left = `${from}px`;
      node.style.width = `${Math.max(1, Math.round(hostBox.width - from - (parseFloat(pad.paddingRight) || 0)))}px`;
    }
    columnLeft = parseFloat(node.style.left) || 0;
  } else if (node.dataset["columnAt"] !== undefined) {
    // The window or its layout changed: back to the whole width.
    delete node.dataset["columnAt"];
    node.style.left = "0px";
    node.style.width = "100%";
  }
  const box = `${Math.round(worldBox.left - hostBox.left - columnLeft) - left},${Math.round(worldBox.top - slotBox.top)}`;
  if (node.dataset["box"] !== box) node.dataset["box"] = box;
}

/** The touch layer over the whole arena slot (`wholeSlot`): the same handlers as the canvas, past the world box's edges. */
function SlotTouch({ touch }: { touch: React.HTMLAttributes<HTMLElement> }) {
  const node = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = node.current;
    const arena = el?.parentElement;
    const slot = el?.closest<HTMLElement>("[data-arena-slot]");
    if (!el || !arena || !slot) return;
    const fit = () => {
      // A turned arena keeps to its own box: the slot's sides are not its sides there.
      if (isRotatedArena(arena)) {
        el.style.inset = "0px";
        return;
      }
      const a = arena.getBoundingClientRect();
      const s = slot.getBoundingClientRect();
      const out = (d: number) => `${Math.min(0, Math.round(d))}px`;
      el.style.inset = `${out(s.top - a.top)} ${out(a.right - s.right)} ${out(a.bottom - s.bottom)} ${out(s.left - a.left)}`;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(fit);
    seen.observe(arena);
    seen.observe(slot);
    return () => seen.disconnect();
  }, []);
  return <div ref={node} data-slot-touch="" aria-hidden="true" className="absolute inset-0" style={{ touchAction: "none" }} {...touch} />;
}

/** Touches kept while earlier ones are still to be played, one a tick: a phone that stutters still plays them all. */
const GESTURES_KEPT = 12;
/** `fingers: "next"`: a finger down for less than this when the next one lands had just tapped. */
const TAP_STILL_COUNTS_MS = 300;

export function ArcadeCanvasStage<S, C>(props: Props<S, C>) {
  // Game controls (lib/gameControls.ts): "Click and drag" turns hover aiming off; input mapping only.
  const hoverAims = useContext(ControlSchemeContext) !== "drag";
  const { game, seed, enabled } = props;
  // A live race (docs/live/races.md): the ticks and the run come from it. Null in every other round.
  const drive = useContext(LiveDriveContext);
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const hudCanvas = useRef<HTMLCanvasElement | null>(null);
  const rotated = useDesktopPresentation().rotate;
  const rotatedRef = useRef(rotated);
  rotatedRef.current = rotated;
  const frameTiming = useArcadeFrameTiming(canvas);
  // Built once: as a plain `useRef` argument it was built again on every render and thrown away (Night Shift's floor takes 100 ms).
  const [firstState] = useState(() => (drive ? (drive.state() as unknown as S) : game.init(seed)));
  const state = useRef<S>(firstState);
  const events = useRef<ArcadeInputEvent[]>([]);
  // Who the player's Captain is (display only): named for this stage's draws and nothing else.
  const character = useCharacterRef(props.diagKey);
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current, state: state.current }));
  const checkpoints = useRef<C[]>([]);
  const wanted = useRef<PointerPayload | null>(null);
  const queue = useRef<PointerPayload[]>([]);
  const sent = useRef<string>("");
  const pointerId = useRef<number | null>(null);
  const secondId = useRef<number | null>(null);
  /** `fingers`: the other fingers down (`each`), and where and when the playing one landed and was last seen (`next`). */
  const others = useRef(new Set<number>());
  const touchAt = useRef({ x: 0, y: 0, since: 0, from: { x: 0, y: 0 }, dragged: false });
  /** A drag game's press and lift, each still to be sent: a move in the same frame must not stand in for them. */
  const edges = useRef<PointerPayload[]>([]);
  const submitted = useRef(false);
  const [, forceRedraw] = useState(0);
  const [sceneKey, setSceneKey] = useState<string | number | undefined>(undefined);
  const sceneKeyRef = useRef<string | number | undefined>(undefined);
  useNoTouchScroll(wrap);
  const view3dGame = props.view3dOff ? undefined : props.view3d;
  // The 3D fill's host: the play screen (view3dFill; null elsewhere, where the 3D canvas stays in the world box).
  // Undefined until looked for (the 3D canvas waits for it, so the view is built on the canvas it keeps).
  const [fillHost, setFillHost] = useState<HTMLElement | null | undefined>(props.view3dFill || !view3dGame ? undefined : null);
  const fillHostRef = useRef<HTMLElement | null>(null);
  fillHostRef.current = fillHost ?? null;
  // The fill's canvas is the one the view is built on: asked for once its place is known.
  const three = useArenaThreeView<S>(props.view3dFill && fillHost === undefined ? undefined : view3dGame, enabled, state);
  const threeRef = useRef(three);
  threeRef.current = three;
  // While the 3D fill draws, the 2D scene and moving fill under it (laid into the same play screen) are hidden.
  useEffect(() => {
    if (!fillHost || !three.shown) return;
    const under = [...fillHost.querySelectorAll<HTMLElement>(":scope > [data-arena-scene], :scope > [data-arena-ambient]")];
    for (const node of under) node.style.visibility = "hidden";
    return () => {
      for (const node of under) node.style.visibility = "";
    };
  }, [fillHost, three.shown]);
  useEffect(() => {
    const found = props.view3dFill ? (wrap.current?.closest<HTMLElement>("[data-arcade-play]") ?? null) : view3dGame ? null : undefined;
    if (found !== fillHost) setFillHost(found);
  });
  const liveScore = useLiveScore(() => game.score(state.current), enabled && !props.locked);
  const ghostRead = props.ghost;
  useLiveGhostPublisher(enabled && ghostRead && !drive ? () => ghostRead(state.current) : null);
  usePublishRival(props.rival, state, enabled && !props.locked);
  // A rated room's header (wave 3, W3c) shows this run's own running score: published once a second, only while a rated
  // header asks for it (src/lib/rated/liveScore.ts). Display only: it reads the sim's score and never writes to it.
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (liveScoreWanted()) publishLiveScore((props.liveScore ?? game.score)(state.current), propsRef.current.liveRisk?.(state.current) ?? null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  // The desktop rotate mode turns the world's box (data-arena-rotor, desktop-layout.css): the hidden live score goes
  // beside it, not inside, so no text sits in the turned world (desktop-layout-check); screen readers hear it the same.
  const [liveScoreHost, setLiveScoreHost] = useState<HTMLElement | null>(null);
  // Runs after every render (the rotor can appear later), so it sets only on a change: an unconditional set of the same
  // element still schedules a render when the fiber has a stale lane, and in a 3D round's steady commits those count up to
  // React's "Maximum update depth exceeded" dev warning (Home Run and Top Bins, comebacks 2).
  useEffect(() => {
    const found = (wrap.current?.closest("[data-arena-rotor]")?.parentElement as HTMLElement | null) ?? null;
    if (found !== liveScoreHost) setLiveScoreHost(found);
  });

  const propsRef = useRef(props);
  // Only called at submission if the browser already cleared the play
  // canvas. No extra drawing, readback or allocation in the frame loop.
  useEffect(() => {
    if (!enabled) return;
    return registerEndPicture(props.diagKey, seed, () => {
      const picture = document.createElement("canvas");
      const { worldW, worldH, renderAtCanvasSize } = propsRef.current;
      const width = (picture.width = (renderAtCanvasSize && canvas.current?.width) || worldW);
      const height = (picture.height = (renderAtCanvasSize && canvas.current?.height) || worldH);
      const ctx = picture.getContext("2d");
      if (!ctx) throw new Error("No picture context");
      game.draw(ctx, state.current, { width, height });
      return { canvas: picture, width, height };
    });
  }, [enabled, game, seed, props.diagKey]);
  // The arena (the Cabinet, polish plan B1): read in the draw loop through a ref, never a per-frame hook.
  const arenaMount = useArenaMount();
  const arenaRef = useRef(arenaMount.arena);
  arenaRef.current = arenaMount.arena;
  const hudBandRef = useRef(arenaMount.hudBand);
  hudBandRef.current = arenaMount.hudBand;
  propsRef.current = props;

  const encode = (): string => {
    const score = game.score(state.current);
    return appendClientCounters(
      propsRef.current.encodeRun({
        seed,
        claimedScore: score,
        events: events.current,
        endTick: (state.current as { tick: number }).tick,
        checkpoints: checkpoints.current,
      }),
      arcadeCounters(props.diagKey, state.current, score),
    );
  };

  useEffect(() => {
    state.current = drive ? (drive.state() as unknown as S) : game.init(seed);
    events.current = [];
    checkpoints.current = [];
    wanted.current = null;
    edges.current = [];
    queue.current = [];
    sent.current = "";
    pointerId.current = null;
    secondId.current = null;
    submitted.current = false;
    forceRedraw((n) => n + 1);
  }, [game, seed, drive]);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let turn = -1;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({
      game: props.diagKey,
      completeCue: (s) => propsRef.current.completeCue?.(s as S) ?? null,
    });
    const sounds = propsRef.current.sounds?.();
    const tickOf = () => (state.current as { tick: number }).tick;

    // A 3D game's run in Practice (24 Dec 2026; never in a room, whose clock is running): its first frame, which GO comes on, is the 3D world's. Until that view is up nothing is
    // drawn or stepped, then it is drawn twice at tick 0 under the count's picture: the phone builds its scene there, not
    // in the round's first second, which the sim would then have run through unseen.
    const since = performance.now();
    let opened = tickOf() > 0 || !startCanWait() || !view3dGame || !threeViewWanted(view3dGame);
    let warmed = 0;

    // The arcade wall-clock trial (13 Nov 2026, log only; lib/arcade/runTiming.ts): the run's time on this phone's
    // clock from its first tick to its end, the time hidden in between, sent once as `arcade_run_timed`.
    let runStartedAt: number | null = null;
    let hiddenSince: number | null = null;
    let hiddenMs = 0;
    let timed = false;
    const onVisibility = () => {
      if (runStartedAt === null || timed) return;
      if (document.visibilityState === "hidden") hiddenSince ??= performance.now();
      else if (hiddenSince !== null) {
        hiddenMs += performance.now() - hiddenSince;
        hiddenSince = null;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    const sendTiming = () => {
      if (drive || timed || runStartedAt === null) return;
      timed = true;
      const now = performance.now();
      if (hiddenSince !== null) hiddenMs += now - hiddenSince;
      const timing = arcadeRunTiming({ wallMs: now - runStartedAt, hiddenMs, runTicks: tickOf() });
      const game = propsRef.current.diagKey;
      void import("@/lib/analytics/clientEvents").then(({ trackClientEvent }) =>
        trackClientEvent("arcade_run_timed", { game, props: { ...timing } }),
      );
    };

    // An end hold (endHoldMs): the run's answer is fixed when it ends and sent once the hold is over (or at once
    // if the stage goes away first).
    let held: { answer: string; timer: ReturnType<typeof setTimeout> } | null = null;
    // How long an over arena keeps drawing before it parks (battery.ts): through the end hold while a 3D view plays
    // its finish in it (Apex's chequered flag and time-out run past the default 2 s).
    let keepDrawingMs: number | undefined;
    const send = () => {
      if (!held) return;
      clearTimeout(held.timer);
      const { answer } = held;
      held = null;
      propsRef.current.onSubmit(answer);
    };
    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      if (drive) {
        // The race's record is the answer. The finish is drawn to its end, as ever.
        keepDrawingMs = (propsRef.current.endHoldMs?.(state.current) ?? 0) + 250;
        return;
      }
      sendTiming();
      const answer = encode();
      const hold = holdRoundEnd(state.current, propsRef.current.endHoldMs?.(state.current) ?? 0);
      if (hold <= 0) {
        propsRef.current.onSubmit(answer);
        return;
      }
      // The finished run is the draft meanwhile (a reload or time-out in the hold keeps all of it).
      propsRef.current.onDraftAnswer?.(answer);
      held = { answer, timer: setTimeout(send, hold) };
      // A 3D view's finish, or a signed 2D finish longer than the old end holds (2.6 s): drawn to its last frame.
      if (threeRef.current.view.current || hold > 2_600) keepDrawingMs = hold + 250;
    };

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop, keepDrawingMs);
      let warming = false;
      if (!opened && !propsRef.current.locked) {
        if (!threeRef.current.settled.current && performance.now() - since < (threeRef.current.building.current ? THREE_BUILD_WAIT_MS : THREE_FIRST_WAIT_MS)) {
          last = time;
          return;
        }
        if (threeRef.current.view.current && warmed < 2) {
          warmed++;
          warming = true;
        } else opened = true;
      }
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as S;
        events.current = [];
        queue.current = [];
        wanted.current = null;
        edges.current = [];
        sent.current = "";
        submitted.current = false;
        // A demo's run is never timed: the feed is already off when the intro closes, so it is settled here.
        timed = true;
      }
      // A race can take a finish back (the server never had this phone's last press): the run is on again.
      if (drive && game.isOver(state.current) && !game.isOver(drive.state() as unknown as S)) {
        state.current = drive.state() as unknown as S;
        submitted.current = false;
        keepDrawingMs = undefined;
      }
      // Somebody else's run, looked at: the race plays it, and this stage only draws it.
      if (drive && propsRef.current.locked) state.current = drive.state() as unknown as S;
      const waiting = warming || !drive && runStartedAt === null && tickOf() === 0 && (propsRef.current.startHold?.(state.current) ?? false);
      if (!game.isOver(state.current) && !propsRef.current.locked && !waiting) {
        if (runStartedAt === null) runStartedAt = time;
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        if (drive) {
          ticks = drive.ticks(time);
          state.current = drive.state() as unknown as S;
          // Taps before the start are nobody's, and what is held is said again to a race that has just begun for this player.
          if (!ticks && tickOf() === 0) queue.current = [];
          if (turn !== drive.turn) sent.current = "";
          turn = drive.turn;
          events.current = [];
        }
        for (let i = 0; i < ticks; i++) {
          if (propsRef.current.discrete) {
            const extra = propsRef.current.discreteTick?.(state.current, time - accumulator - (ticks - 1 - i) * TICK_MS);
            if (extra && queue.current.length < 4) queue.current.push(extra);
            const next = queue.current.shift();
            if (next) {
              recordInput(
                events.current,
                { t: tickOf() + 1, k: next.k ?? propsRef.current.inputKind ?? ARCADE_INPUT_DRAG, a: next.a, b: next.b, c: next.c, d: next.d ?? 0 },
                game.inputRanges,
              );
            }
          }
          const fromTick = propsRef.current.tickInput?.(state.current);
          if (fromTick) {
            wanted.current = fromTick;
            edges.current.length = 0;
          }
          const target = propsRef.current.discrete ? null : (edges.current.shift() ?? wanted.current);
          if (target) {
            const kind = target.k ?? ARCADE_INPUT_DRAG;
            const key = `${kind},${target.a},${target.b},${target.c}`;
            if (key !== sent.current) {
              sent.current = key;
              recordInput(
                events.current,
                { t: tickOf() + 1, k: kind, a: target.a, b: target.b, c: target.c, d: 0 },
                game.inputRanges,
              );
            }
          }
          // The dev audit's bot log (auditInput.ts; never in a production build).
          const audit = auditEventAt(tickOf() + 1);
          if (audit) recordInput(events.current, audit, game.inputRanges);
          const input = inputAt(events.current, tickOf() + 1);
          state.current = drive ? (drive.step(input) as unknown as S) : game.step(state.current, input);
          if (drive) events.current = [];
          else if (tickOf() % propsRef.current.interval === 0) {
            checkpoints.current.push(propsRef.current.checkpoint(state.current));
          }
          if (game.isOver(state.current)) break;
        }
      }
      const key = propsRef.current.sceneKey?.(state.current);
      if (key !== undefined && key !== sceneKeyRef.current) {
        sceneKeyRef.current = key;
        setSceneKey(key);
      }
      if (!warming) {
        reportArcadeTick(propsRef.current.clockTick?.(state.current) ?? tickOf(), game.isOver(state.current));
        feedback(state.current as object, game.isOver(state.current));
        sounds?.frame(state.current, !game.isOver(state.current) && !propsRef.current.locked);
      }
      frameTiming.draw();
      const size = sizeCanvas();
      if (size) {
        const ctx = canvas.current?.getContext("2d");
        if (ctx) {
          const { worldW, worldH } = propsRef.current;
          // The 3D view (useArenaThreeView): the world on its own canvas, then this canvas cleared for the 2D layer.
          let view3d = threeRef.current.view.current;
          if (view3d && !threeConditionsHold()) {
            threeRef.current.fallback();
            view3d = null;
          }
          if (view3d && fillHostRef.current) placeThreeFill(fillHostRef.current, wrap.current);
          if (view3d) {
            try {
              bleedThree(size);
              if (propsRef.current.look3d) view3d.setLook?.(propsRef.current.look3d.current);
              withCharacter(character.current, () => view3d!.draw(state.current, size, canvasRatio(), time));
            } catch {
              threeRef.current.fallback();
              view3d = null;
            }
          }
          if (view3d) ctx.clearRect(0, 0, size.width, size.height);
          ctx.save();
          // The Cabinet (polish plan B1): on the arena the panels can draw the canvas HUD's values (ARENA_HUD_IN_PANEL);
          // the painters read the flag for this draw only (hudPlacement.ts), so replays, reveals and checks are untouched.
          // With the HUD band cut (hudBands.ts), the success layer's frame effects follow the visible edge.
          const cut = hudCut(Boolean(arenaRef.current && ARENA_HUD_IN_PANEL), hudBandRef.current, worldH, arenaPanelsHidden());
          const outTurned = Boolean(propsRef.current.hudOutWhenTurned && rotatedRef.current); // Orbit turned: its HUD values go to the panel even with panels hidden
          withHudInWorld(!(arenaRef.current && ARENA_HUD_IN_PANEL) && !outTurned || arenaPanelsHidden() && !outTurned && !(cut.top || cut.bottom), () => withArcadeFxInset(cut.top, cut.bottom, () => withCharacter(character.current, () => {
            if (view3d) {
              view3d.overlay(ctx, state.current, size);
            } else if (propsRef.current.renderAtCanvasSize) {
              game.draw(ctx, state.current, size);
            } else {
              ctx.scale(size.width / worldW, size.height / worldH);
              game.draw(ctx, state.current, { width: worldW, height: worldH });
            }
          })));
          ctx.restore();
          if (view3d || edgesOn.current) mirrorEdges(Boolean(view3d) && game.isOver(state.current));
          shadeScene(view3d?.finishShade?.() ?? 0);
          // The value channel: on the arena, the values this draw's HUD painters noted go to the panel's store
          // (src/lib/rated/liveHud.ts, at most 4 times a second and only when they changed). Display only.
          if (arenaRef.current) offerLiveHud(takeHud(), performance.now());
        }
      }
      // The upright HUD strip beside a turned world (the desktop rotate mode only).
      const hud = propsRef.current.hud;
      const strip = hudCanvas.current;
      if (hud && strip && strip.clientWidth > 0) {
        const ratio = arcadeCanvasRatio();
        const w = strip.clientWidth;
        const h = strip.clientHeight;
        if (strip.width !== Math.round(w * ratio) || strip.height !== Math.round(h * ratio)) {
          strip.width = Math.round(w * ratio);
          strip.height = Math.round(h * ratio);
        }
        const hctx = strip.getContext("2d");
        if (hctx) {
          hctx.setTransform(1, 0, 0, 1, 0, 0);
          hctx.clearRect(0, 0, strip.width, strip.height);
          const k = Math.min(1.25, w / hud.worldW);
          hctx.setTransform(ratio * k, 0, 0, ratio * k, ratio * (w - hud.worldW * k) / 2, ratio * (h - 32 * k) / 2);
          hud.draw(hctx, state.current);
        }
      }
      frameTiming.rendered();
      if (warming) return frameTiming.end();

      if (!drive && !submitted.current && time - draftAt >= 500) {
        draftAt = time;
        propsRef.current.onDraftAnswer?.(encode());
      }
      if (game.isOver(state.current)) finish();
      frameTiming.end();
    };
    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      clearLiveHud();
      send();
      // A run cut short (the round's time-out took its draft, or the stage went away) is timed to here.
      sendTiming();
      document.removeEventListener("visibilitychange", onVisibility);
      sounds?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, game, seed, drive]);

  /**
   * The 3D view past the world box (Joe's review of #762, 18 Dec 2026; display only): on a phone screen narrower than
   * the world's aspect (375 × 667), the 3D canvas runs on to the play screen's sides, as the 2D renderer's side fill
   * does, and the host widens the frustum by the same amount (host.ts `render`), so the world box is drawn exactly as
   * before. Never with a desktop layout or a turned arena. Once the run is over, the two side strips copy the 2D layer's
   * edge columns (the finish's dim, a gallery brush's backdrop) as gradients, so the finish has no seam at the box's edge.
   */
  const bleedKey = useRef("");
  const shadeL = useRef<HTMLDivElement | null>(null);
  const shadeR = useRef<HTMLDivElement | null>(null);
  const edgesOn = useRef(false);
  const mirrorEdges = (over: boolean) => {
    const l = shadeL.current, r = shadeR.current, node = canvas.current;
    if (!l || !r || !node) return;
    const wide = Number(threeRef.current.canvas?.current?.dataset["bleedL"] ?? 0) > 0 || Number(threeRef.current.canvas?.current?.dataset["bleedR"] ?? 0) > 0;
    if (!over || !wide) {
      if (edgesOn.current) {
        l.style.background = "";
        r.style.background = "";
        edgesOn.current = false;
      }
      return;
    }
    const ctx = node.getContext("2d");
    const w = node.width, h = node.height;
    if (!ctx || w < 4 || h < 4) return;
    const column = (x: number): string => {
      const d = ctx.getImageData(x, 0, 1, h).data;
      const stops: string[] = [];
      for (let i = 0; i <= 15; i++) {
        const k = Math.min(h - 1, Math.round((i * (h - 1)) / 15)) * 4;
        stops.push(`rgba(${d[k]},${d[k + 1]},${d[k + 2]},${(d[k + 3]! / 255).toFixed(3)}) ${((i * 100) / 15).toFixed(1)}%`);
      }
      return `linear-gradient(to bottom, ${stops.join(", ")})`;
    };
    l.style.background = column(1);
    r.style.background = column(w - 2);
    edgesOn.current = true;
  };
  /**
   * The scenery beyond the world box dims with a 3D view's finish (ThreeView.finishShade), so a finish's dim has no seam
   * at the box's bottom edge (Iron Wall's brick wall carried on below the world). Written only when it changes.
   */
  const sceneShade = useRef(0);
  const shadeScene = (a: number) => {
    const k = Math.round(Math.max(0, Math.min(1, a)) * 100) / 100;
    if (k === sceneShade.current) return;
    sceneShade.current = k;
    const node = wrap.current?.closest<HTMLElement>("[data-arcade-play]")?.querySelector<HTMLCanvasElement>("canvas[data-arena-scene]");
    if (node) node.style.filter = k > 0 ? `brightness(${(1 - k).toFixed(2)})` : "";
  };
  const bleedThree = (size: CanvasSize) => {
    const node = threeRef.current.canvas?.current;
    const box = wrap.current;
    // The fill (view3dFill) already spans the play screen: clearing its left and width here let it grow to its buffer's size.
    if (!node || !box || fillHostRef.current) return;
    const host = box.closest<HTMLElement>("[data-arcade-play]:not([data-layout])");
    const turned = Boolean(box.closest("[data-arena-rotor]"));
    const hostW = host?.clientWidth ?? 0;
    const key = `${size.width}x${size.height}:${hostW}:${turned ? 1 : 0}`;
    if (key === bleedKey.current) return;
    bleedKey.current = key;
    let l = 0, r = 0;
    if (host && !turned && hostW <= 600) {
      const s = host.getBoundingClientRect();
      const w = box.getBoundingClientRect();
      l = Math.max(0, Math.round(w.left - s.left));
      r = Math.max(0, Math.round(s.right - w.right));
      if (l > 160 || r > 160) l = r = 0;
    }
    node.dataset["bleedL"] = String(l);
    node.dataset["bleedR"] = String(r);
    // A fill canvas already covers the screen's width: clearing its own left it 2:1, 1584 px on a 390 px phone (Apex, 24 Dec 2026).
    if (!givenFill(node)) {
      node.style.left = l ? `${-l}px` : "";
      node.style.width = l || r ? `calc(100% + ${l + r}px)` : "";
    }
    node.style.borderRadius = l || r ? "0" : "";
    box.style.overflow = l || r || propsRef.current.overlayBelowWorld ? "visible" : "";
    if (shadeL.current) shadeL.current.style.width = `${l}px`;
    if (shadeR.current) shadeR.current.style.width = `${r}px`;
  };

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    // The arena's own size (a rotated arena's screen box is turned; tapMapping.ts arenaSize).
    const box = arenaSize(wrap.current);
    if (!node || !box || box.width < 1 || box.height < 1) return null;
    const { diagKey } = propsRef.current;
    const ratio = diagKey === "freekick" || diagKey === "stampede"
      ? slowCanvasRatio(node, arcadeCanvasRatio())
      : arcadeCanvasRatio();
    const width = Math.round(box.width);
    const height = Math.round(box.height);
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
    }
    // In a slot the page itself scales (the computer's framed Apex, desktop-layout.css `--df-scale`) the box measured is already the
    // scaled one, on screen, so the page's scaling is undone on the canvas; until 27 Dec 2026 it was enlarged twice.
    const own = wrap.current?.offsetWidth ?? 0;
    const undo = own > 0 && Math.abs(box.width - own) > 1 ? `scale(${own / box.width})` : "";
    if (undo !== (node.dataset["unscale"] ?? "")) {
      node.dataset["unscale"] = undo;
      node.style.transformOrigin = undo ? "0 0" : "";
      node.style.transform = undo;
    }
    const ctx = node.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  };

  /** Screen point to world point, or null outside the drawn play area. */
  const worldPoint = (clientX: number, clientY: number, clamp: boolean) => {
    const { worldW, worldH } = propsRef.current;
    // Through the arena's own box: a rotated arena (desktop rotate mode) maps back through the turn.
    const at = arenaPointer(wrap.current, clientX, clientY);
    const point =
      propsRef.current.wholeSlot && at.box && at.box.width >= 1
        ? // To 1/64 of a world px: finer than a screen can say, without the box's own fractions.
          { x: Math.round(((at.x - at.box.left) / at.box.width) * worldW * 64) / 64, y: Math.round(((at.y - at.box.top) / at.box.height) * worldH * 64) / 64 }
        : arcadeWorldPoint(at.box, at.x, at.y, worldW, worldH, clamp);
    probeInput(point);
    return point;
  };

  const push = (payload: PointerPayload, edge = false) => {
    probePayload(payload);
    if (props.discrete) {
      if (queue.current.length < GESTURES_KEPT) queue.current.push(payload);
      return;
    }
    wanted.current = payload;
    if (edge && edges.current.length < GESTURES_KEPT) edges.current.push(payload);
  };

  const blocked = () => props.locked || submitted.current || game.isOver(state.current);

  const release = (event: React.PointerEvent<HTMLElement>) => {
    if (secondId.current === event.pointerId) {
      secondId.current = null;
      const p = worldPoint(event.clientX, event.clientY, true);
      if (p) props.secondPointer?.("up", p.x, p.y, event.timeStamp);
      return;
    }
    if (others.current.delete(event.pointerId)) {
      if (event.type !== "pointerup" && props.cancelPointer) {
        const lost = props.cancelPointer();
        if (lost) push(lost, true);
        return;
      }
      const at = worldPoint(event.clientX, event.clientY, true);
      const payload = at && !blocked() ? props.pointer("up", at.x, at.y, event.timeStamp, event.pointerId) : null;
      if (payload) push(payload, true);
      return;
    }
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    const cancelled = event.type !== "pointerup" && props.cancelPointer;
    const point = cancelled ? null : worldPoint(event.clientX, event.clientY, true);
    if (point && !blocked()) {
      const payload = props.pointer("up", point.x, point.y, event.timeStamp, event.pointerId);
      if (payload) push(payload, true);
    } else {
      const lost = props.cancelPointer?.();
      if (lost && !blocked()) push(lost, true);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  useGameKeys((kind, key, event) => {
    const handler = propsRef.current.keys;
    if (!handler || blocked()) return false;
    return handler(kind, key, push, state.current, event);
  }, enabled && Boolean(props.keys));

  const touch = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      event.preventDefault();
      if (!blocked() && pointerId.current !== null && secondId.current === null && props.secondPointer) {
        const second = worldPoint(event.clientX, event.clientY, true);
        if (!second) return;
        secondId.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        props.secondPointer("down", second.x, second.y, event.timeStamp);
        return;
      }
      const busy = pointerId.current !== null || secondId.current !== null;
      if (blocked() || (busy && !props.fingers)) return;
      if (busy && props.fingers === "taps" && touchAt.current.dragged) return;
      const point = worldPoint(event.clientX, event.clientY, false);
      if (!point) return;
      if (busy && props.fingers !== "each") {
        const was = touchAt.current;
        // A game of holds and steering is told the old finger lifted; a game of taps only when that was a tap.
        const tapped = !props.discrete || event.timeStamp - was.since < TAP_STILL_COUNTS_MS ? props.pointer("up", was.x, was.y, event.timeStamp, pointerId.current!) : null;
        if (tapped) push(tapped, true);
        pointerId.current = null;
      }
      const payload = props.pointer("down", point.x, point.y, event.timeStamp, event.pointerId);
      if (!payload && !props.discrete && !props.followsAll) return;
      if (pointerId.current === null) pointerId.current = event.pointerId;
      else others.current.add(event.pointerId);
      touchAt.current = { x: point.x, y: point.y, since: event.timeStamp, from: { x: event.clientX, y: event.clientY }, dragged: false };
      event.currentTarget.setPointerCapture(event.pointerId);
      if (payload) push(payload, true);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (secondId.current === event.pointerId) {
        const second = worldPoint(event.clientX, event.clientY, true);
        if (second) props.secondPointer?.("move", second.x, second.y, event.timeStamp);
        return;
      }
      if (pointerId.current === null && props.hover && hoverAims && event.pointerType === "mouse" && !blocked()) {
        const at = worldPoint(event.clientX, event.clientY, false);
        const payload = at ? props.hover(at.x, at.y) : null;
        if (payload) push(payload);
        return;
      }
      const playing = pointerId.current === event.pointerId;
      if (blocked() || !(playing || others.current.has(event.pointerId))) return;
      const point = worldPoint(event.clientX, event.clientY, true);
      if (!point) return;
      if (playing) {
        const at = touchAt.current;
        touchAt.current = { ...at, x: point.x, y: point.y, dragged: at.dragged || Math.hypot(event.clientX - at.from.x, event.clientY - at.from.y) > TAP_SLIP_PX };
      }
      const payload = props.pointer("move", point.x, point.y, event.timeStamp, event.pointerId);
      if (payload) push(payload);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: props.cancelPointer ? release : undefined,
  };

  const arena = (
    <div
      ref={wrap}
      data-play-area=""
      data-fill-slot={props.fillSlot ? "" : undefined}
      data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden"
      style={{ ...(props.playWorld ? { ["--arena-w" as string]: props.worldW, ["--arena-h" as string]: props.worldH } : null), ...NO_SCROLL_STYLE, WebkitTouchCallout: "none", ...(props.overlayBelowWorld ? { overflow: "visible" } : null) }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {three.canvas && fillHost
        ? createPortal(
            <canvas
              ref={three.canvas}
              data-three-view={props.view3d}
              data-three-fill=""
              aria-hidden="true"
              className="pointer-events-none block"
              style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", zIndex: 0, visibility: three.shown ? "visible" : "hidden" }}
            />,
            fillHost,
          )
        : null}
      {three.canvas && fillHost === null ? (
        <canvas
          ref={three.canvas}
          data-three-view={props.view3d}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full rounded-xl"
          style={{ visibility: three.shown ? "visible" : "hidden" }}
        />
      ) : null}
      {three.canvas ? (
        <>
          <div ref={shadeL} data-three-edge="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-full" style={{ width: 0 }} />
          <div ref={shadeR} data-three-edge="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-full" style={{ width: 0 }} />
        </>
      ) : null}
      <canvas role="img"
        ref={canvas}
        className={three.canvas ? "puzzle-board relative block h-full w-full rounded-xl" : "puzzle-board block h-full w-full rounded-xl"}
        data-three-shown={three.shown ? "" : undefined}
        style={{ background: three.shown ? "transparent" : props.background, touchAction: "none" }}
        aria-label={props.label}
        {...touch}
      />
      {props.wholeSlot ? <SlotTouch touch={touch} /> : null}
      {typeof props.overlay === "function" ? props.overlay(push) : props.overlay}
      {liveScoreHost ? null : <p ref={liveScore} data-arcade-live-score="" className="sr-only" aria-live="polite" />}
      {liveScoreHost ? createPortal(<p ref={liveScore} data-arcade-live-score="" className="sr-only" aria-live="polite" />, liveScoreHost) : null}
    </div>
  );

  return (
    <>
    {rotated && props.hud ? (
      <canvas ref={hudCanvas} data-arena-hud="" aria-hidden="true" className="block w-full shrink-0" style={{ height: props.hud.height }} />
    ) : null}
    {props.fitWorld ? (
      <ArcadeArenaSlot
        width={props.worldW}
        height={props.worldH}
        playWorld={props.playWorld}
        portraitFill={props.portraitFill}
        centre={props.centreWorld}
        ambient={props.ambient}
        sceneUnderHeader={props.sceneUnderHeader}
        scene={props.scene ? (ctx, view) => propsRef.current.scene?.(ctx, view, state.current) : undefined}
        sceneKey={sceneKey ?? props.sceneKey?.(state.current)}
      >
        {arena}
      </ArcadeArenaSlot>
    ) : arena}
    {props.footer?.(push)}
    {rotated && props.turnedFooter ? props.turnedFooter(push) : null}
    </>
  );
}
