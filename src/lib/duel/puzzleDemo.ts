/**
 * Puzzle intro demos (non-engine games): an action list played over the
 * game's fixed intro example by driving its real Stage component.
 *
 * Positions are fractions (0–1) of the play area recorded with the demo, so
 * the same list lands on the same cells at any scale.
 */

/** Which fixed intro example a demo belongs to. Bump to re-roll every example. */
export const INTRO_EXAMPLE_ID = "intro-1";
export const INTRO_EXAMPLE_SEED = 0x1d7e0001;
/**
 * Banked games whose fixed intro example is the live deal at the example seed, not the bank's first board, so it carries
 * the stamps rooms deal: Skid, Chroma Lines and Tessellate (puzzle polish, 3 Nov 2026) and Lamplighter (the Logic
 * overhaul's intro demo, 15 Nov 2026: the bank's board had no notesRev), and Polypotions (22 Dec 2026: the bank's board is the one before
 * tubesRev 4, whose demo the intro stops).
 */
export const LIVE_INTRO_EXAMPLE_TYPES: ReadonlySet<string> = new Set(["iceslide", "flow", "blockparty", "lightup", "tubes"]);
/** The solved state holds this long before the loop restarts. */
export const PUZZLE_DEMO_HOLD_MS = 1500;
export const PUZZLE_DEMO_MAX_CHARS = 400_000;

export type DemoPoint = { x: number; y: number };

export type DemoAction =
  | { t: number; action: "tap"; args: { at: DemoPoint } }
  | { t: number; action: "hold"; args: { at: DemoPoint; ms: number } }
  /** path: [x, y, msSinceDown] samples between from and to. */
  | { t: number; action: "drag"; args: { from: DemoPoint; to: DemoPoint; ms: number; path?: [number, number, number][] } }
  | { t: number; action: "type"; args: { text: string } }
  | { t: number; action: "select"; args: { option: string } };

export interface DemoVerdict {
  valid: boolean;
  points?: number;
  word?: string;
  reason?: string;
  groupIndex?: number;
  theme?: string;
}

export interface PuzzleDemoLog {
  actions: DemoAction[];
  /** Play-area size (CSS px) the positions were recorded against. */
  w: number;
  h: number;
  /** Server word/group verdicts in the order the run asked for them. */
  verdicts?: DemoVerdict[];
  /** ArrowPad mode the run used (true = joystick). */
  joystick?: boolean;
  /** In-game column layout revision the run was recorded against (absent = original layout). */
  layout?: number;
  /**
   * The game frame the run was played in (Polish 2, 24 Oct 2026; recorded since 15 Nov 2026): the play shell's data
   * attributes, which style the stage (`[data-puzzle-play] …`), and the frame's goal line, which held the stage's own
   * progress line. The demo player draws the stage the same way, so the recorded touches land where they were made.
   * Absent: a run recorded outside the frame (every older demo), drawn as before.
   */
  frame?: { attrs: Record<string, string> };
  /**
   * 1: recorded in the puzzle frame's layout (14 Dec 2026, PuzzleFrame.tsx: the board group centred in the play area,
   * the big figure's room kept above it). The demo player draws the practice screen with the same frame, so the board
   * sits where it was. Absent: recorded before the frame (drawn as before). Demos recorded on the practice screen
   * (numberDemoRev) always take the frame: the practice screen has it.
   */
  frameLayout?: number;
}

/** The play shell's attributes a stage's look depends on (PhoneShell), kept with a demo recorded in the frame. */
export const DEMO_FRAME_ATTRS = ["data-category", "data-puzzle-surface", "data-puzzle-screen", "data-puzzle-play", "data-board-fill", "data-particle-shape"] as const;

/** The frame attributes of the play shell around `el`, or null outside a framed puzzle round. */
export function demoFrameOf(el: Element): PuzzleDemoLog["frame"] | null {
  const shell = el.closest("[data-puzzle-play]");
  if (!shell) return null;
  const attrs: Record<string, string> = {};
  for (const name of DEMO_FRAME_ATTRS) {
    const value = shell.getAttribute(name);
    if (value !== null) attrs[name] = value;
  }
  return { attrs };
}

/**
 * Current in-game column layout revision. 1: top-anchored arena, controls 12px
 * below. 2 (13 Oct 2026): spare height splits evenly above and below the arena,
 * so it sits centred between the top bar and the bottom controls
 * (.game-column-centred). 3 (14 Oct 2026): per-game bottom-clearance lifts
 * (.game-column-lifted, src/polish-layout/bottom.css) raise some boards and
 * their bottom controls. Older demos replay on the layout they were recorded on.
 */
export const GAME_COLUMN_LAYOUT = 3;

const round3 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
const TAP_SPAN = 0.025;
const TAP_MS = 400;

/** Captures one practice run's real touches inside the play area. */
export class DemoRecorder {
  private actions: DemoAction[] = [];
  private verdicts: DemoVerdict[] = [];
  private down: { id: number; t0: number; pts: [number, number, number][] } | null = null;
  private typing: { t: number; text: string } | null = null;
  private detach: (() => void) | null = null;
  private w = 0;
  private frame: PuzzleDemoLog["frame"] | null = null;
  private framed = false;
  private h = 0;

  constructor(private readonly startedAt: number) {}

  attach(el: HTMLElement): void {
    this.detach?.();
    const rect = () => el.getBoundingClientRect();
    const r0 = rect();
    this.w = Math.round(r0.width);
    this.h = Math.round(r0.height);
    this.frame = demoFrameOf(el);
    // The puzzle frame places the board in this play area (its figure slot lives in the game region).
    this.framed = el.querySelector(":scope > [data-figure-slot-box]") !== null || el.hasAttribute("data-frame-placed");
    const norm = (e: PointerEvent): [number, number] => {
      const r = rect();
      return [round3((e.clientX - r.left) / r.width), round3((e.clientY - r.top) / r.height)];
    };
    const onDown = (e: PointerEvent) => {
      if (!e.isTrusted || this.down) return;
      this.flushTyping();
      const [x, y] = norm(e);
      this.down = { id: e.pointerId, t0: Date.now(), pts: [[x, y, 0]] };
    };
    const onMove = (e: PointerEvent) => {
      const d = this.down;
      if (!e.isTrusted || !d || e.pointerId !== d.id) return;
      const dt = Date.now() - d.t0;
      const last = d.pts[d.pts.length - 1]!;
      if (dt - last[2] < 30) return;
      const [x, y] = norm(e);
      d.pts.push([x, y, dt]);
    };
    const onUp = (e: PointerEvent) => {
      const d = this.down;
      if (!e.isTrusted || !d || e.pointerId !== d.id) return;
      const [x, y] = norm(e);
      d.pts.push([x, y, Date.now() - d.t0]);
      this.down = null;
      this.finishPress(d);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!e.isTrusted) return;
      const key = e.key === "Enter" ? "\n" : e.key === "Backspace" ? "\b" : e.key.length === 1 ? e.key : null;
      if (key === null) return;
      if (!this.typing) this.typing = { t: Date.now() - this.startedAt, text: "" };
      this.typing.text += key;
    };
    el.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
    el.addEventListener("keydown", onKey, true);
    this.detach = () => {
      el.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      el.removeEventListener("keydown", onKey, true);
    };
  }

  verdict(value: DemoVerdict): void {
    this.verdicts.push(JSON.parse(JSON.stringify(value)) as DemoVerdict);
  }

  private flushTyping(): void {
    if (this.typing?.text) this.actions.push({ t: this.typing.t, action: "type", args: { text: this.typing.text } });
    this.typing = null;
  }

  private finishPress(d: { t0: number; pts: [number, number, number][] }): void {
    const t = d.t0 - this.startedAt;
    const first = d.pts[0]!;
    const last = d.pts[d.pts.length - 1]!;
    const ms = last[2];
    const span = Math.max(...d.pts.map((p) => Math.hypot(p[0] - first[0], p[1] - first[1])));
    const at = { x: first[0], y: first[1] };
    if (span < TAP_SPAN) {
      this.actions.push(ms < TAP_MS ? { t, action: "tap", args: { at } } : { t, action: "hold", args: { at, ms } });
      return;
    }
    this.actions.push({
      t,
      action: "drag",
      args: { from: at, to: { x: last[0], y: last[1] }, ms, path: d.pts.slice(1, -1).slice(0, 120) },
    });
  }

  finish(): PuzzleDemoLog {
    this.flushTyping();
    // A press still down when the round ends is the one that finished it (a stage that solves on pointerdown, such as
    // Topsy-Turvy's last tilt, submits before the finger lifts): keep it, or the demo would stop one move short.
    const open = this.down;
    if (open) {
      this.down = null;
      const last = open.pts[open.pts.length - 1]!;
      open.pts.push([last[0], last[1], Math.max(last[2], Date.now() - open.t0)]);
      this.finishPress(open);
    }
    this.detach?.();
    this.detach = null;
    let joystick: boolean | undefined;
    try {
      joystick = window.localStorage.getItem("duelz-arrow-control") === "joystick";
    } catch {
      joystick = undefined;
    }
    return {
      actions: [...this.actions].sort((a, b) => a.t - b.t),
      w: this.w,
      h: this.h,
      verdicts: this.verdicts,
      layout: GAME_COLUMN_LAYOUT,
      ...(this.frame ? { frame: this.frame } : {}),
      ...(this.framed ? { frameLayout: 1 } : {}),
      ...(joystick === undefined ? {} : { joystick }),
    };
  }
}

/** Low-level events the player dispatches, in time order. */
export type DemoEvent =
  | { t: number; kind: "down" | "move" | "up"; x: number; y: number; tap?: boolean }
  | { t: number; kind: "type"; text: string }
  | { t: number; kind: "select"; option: string };

export function expandActions(actions: DemoAction[]): DemoEvent[] {
  const out: DemoEvent[] = [];
  for (const a of actions) {
    if (a.action === "tap") {
      out.push({ t: a.t, kind: "down", ...a.args.at }, { t: a.t + 90, kind: "up", ...a.args.at, tap: true });
    } else if (a.action === "hold") {
      out.push({ t: a.t, kind: "down", ...a.args.at }, { t: a.t + a.args.ms, kind: "up", ...a.args.at });
    } else if (a.action === "drag") {
      out.push({ t: a.t, kind: "down", ...a.args.from });
      const path = a.args.path?.length
        ? a.args.path
        : Array.from({ length: 8 }, (_, i): [number, number, number] => {
            const f = (i + 1) / 9;
            return [
              a.args.from.x + (a.args.to.x - a.args.from.x) * f,
              a.args.from.y + (a.args.to.y - a.args.from.y) * f,
              a.args.ms * f,
            ];
          });
      for (const [x, y, dt] of path) out.push({ t: a.t + dt, kind: "move", x, y });
      out.push({ t: a.t + a.args.ms, kind: "move", ...a.args.to }, { t: a.t + a.args.ms, kind: "up", ...a.args.to });
    } else if (a.action === "type") {
      out.push({ t: a.t, kind: "type", text: a.args.text });
    } else {
      out.push({ t: a.t, kind: "select", option: a.args.option });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export function isPuzzleDemoLog(value: unknown): value is PuzzleDemoLog {
  const v = value as PuzzleDemoLog | null;
  return Boolean(v && Array.isArray(v.actions) && v.actions.length > 0 && v.w > 0 && v.h > 0);
}
