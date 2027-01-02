/**
 * Blockzone versus on the phone: a finger or a key to a press, with Blockzone's own gestures (src/puzzles/blockfall.tsx):
 * drag across moves, a tap turns, a drag down drops softly, a flick down drops, the reserve holds and the top right button
 * turns back. Coordinates are the well's own (BF_VIEW, 390 × 790); `now` is any ms clock. Input mapping only.
 */
import { BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_TURN, type BfState } from "@/lib/arcade/blockfall";
import { BF_VIEW } from "@/lib/arcade/blockfall.renderer";
import { createSoftDrop, type SoftDrop } from "@/lib/arcade/blockfallSoftDrop";
import { blockzoneLayout, blockzonePadAt, type BlockzoneLayout } from "@/lib/arcade/blockzoneNeon.renderer";

export interface BlockzonePress {
  k: number;
  a: number;
}

/** Where Blockzone's own look stands its well, reserve and turn-back mark. */
const LAYOUT = blockzoneLayout(BF_VIEW.width, BF_VIEW.height);
/** Blockzone's own gesture sizes, well px and ms: a column dragged for every column drawn (`layout.s`). */
const TAP_MOVE = 10;
const FLICK_SPEED = 0.7;
const FLICK_MIN = 40;
const TRAIL_MS = 120;

interface Drag {
  x: number;
  y: number;
  cols: number;
  moved: boolean;
  pad: "hold" | "back" | null;
  soft: boolean;
  lastY: number;
  trail: { y: number; at: number }[];
}

export class BlockzoneHands {
  private drag: Drag | null = null;
  private readonly soft: SoftDrop = createSoftDrop();

  /** `send` takes each press as it is made. `layout`: where the well being played on stands (BF_VIEW's, if it isn't said); it may change with the screen. */
  constructor(private readonly send: (press: BlockzonePress) => void, public layout: BlockzoneLayout = LAYOUT) {
    // A piece that locks mid-drag: the next soft drop is measured down from where the finger is.
    this.soft.onLockedMidDrag = () => {
      if (this.drag) Object.assign(this.drag, { soft: false, y: this.drag.lastY });
    };
  }

  private softly(on: boolean, by: "drag" | "key"): void {
    const press = on ? this.soft.on(by) : this.soft.off();
    if (press) this.send({ k: press.k, a: press.a });
  }

  down(x: number, y: number, now: number): void {
    this.drag = { x, y, cols: 0, moved: false, pad: blockzonePadAt(this.layout, x, y), soft: false, lastY: y, trail: [{ y, at: now }] };
  }

  move(x: number, y: number, now: number): void {
    const d = this.drag;
    if (!d) return;
    const dx = x - d.x;
    const dy = y - d.y;
    if (Math.abs(dx) > TAP_MOVE || Math.abs(dy) > TAP_MOVE) d.moved = true;
    d.lastY = y;
    d.trail.push({ y, at: now });
    while (d.trail.length > 2 && now - d.trail[0]!.at > TRAIL_MS) d.trail.shift();
    if (d.pad) return;
    const cols = Math.trunc(dx / this.layout.s);
    if (cols !== d.cols && Math.abs(dx) >= Math.abs(dy) * 0.7) {
      this.send({ k: BF_INPUT_MOVE, a: cols - d.cols });
      d.cols = cols;
      return;
    }
    const down = dy > this.layout.s * 0.6 && dy > Math.abs(dx);
    if (down !== d.soft) {
      d.soft = down;
      this.softly(down, "drag");
    }
  }

  up(x: number, y: number, now: number): void {
    const d = this.drag;
    if (!d) return;
    this.move(x, y, now);
    this.drag = null;
    this.soft.lifted();
    if (d.pad) {
      if (blockzonePadAt(this.layout, x, y) === d.pad) this.send(d.pad === "hold" ? { k: BF_INPUT_HOLD, a: 0 } : { k: BF_INPUT_TURN, a: -1 });
      return;
    }
    if (!d.moved) return this.send({ k: BF_INPUT_TURN, a: 1 });
    const dy = y - d.y;
    const first = d.trail[0]!;
    if (dy > FLICK_MIN && dy > Math.abs(x - d.x) && (y - first.y) / Math.max(1, now - first.at) > FLICK_SPEED) return this.send({ k: BF_INPUT_DROP, a: 0 });
    this.softly(false, "drag");
  }

  /** The finger was taken away (a cancelled touch): nothing is pressed. */
  cancel(): void {
    this.drag = null;
    this.soft.lifted();
  }

  /** Arrows, Up or X, Z, Space, Shift or C. True when the key is Blockzone's. */
  key(key: string, down: boolean, repeat = false): boolean {
    if (key === "ArrowDown") {
      if (!repeat) this.softly(down, "key");
      return true;
    }
    const press: BlockzonePress | undefined = {
      ArrowLeft: { k: BF_INPUT_MOVE, a: -1 }, ArrowRight: { k: BF_INPUT_MOVE, a: 1 }, ArrowUp: { k: BF_INPUT_TURN, a: 1 }, x: { k: BF_INPUT_TURN, a: 1 }, z: { k: BF_INPUT_TURN, a: -1 },
      " ": { k: BF_INPUT_DROP, a: 0 }, Shift: { k: BF_INPUT_HOLD, a: 0 }, c: { k: BF_INPUT_HOLD, a: 0 },
    }[key];
    if (!press) return false;
    // Held down, only the sideways keys repeat.
    if (down && (!repeat || press.k === BF_INPUT_MOVE)) this.send(press);
    return true;
  }

  /** Every frame, with the well as this phone sees it: ends a soft drop nothing holds any more. */
  tick(well: Pick<BfState, "pieces" | "soft">): void {
    const press = this.soft.tick(well);
    if (press) this.send({ k: press.k, a: press.a });
  }
}
