import type { PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { FR_W, FR_H, FR_RACK_X, FR_RACK_Y, FR_INPUT } from "@/lib/arcade/fragile";
import { fragileFit } from "@/lib/arcade/fragile.renderer";
import { thumbPointer, type ThumbField } from "./thumbField";

type Place = { x: number; y: number };
type Sample = { kind: "down" | "move" | "up"; point: PointerPayload };
const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

/**
 * fragileInputRev 1. One finger, one place per sim tick. Taking only the
 * latest pointer event loses an entire stroke on a slow frame. Preserve the
 * two edges and the movement between them. While dragging, replace only the
 * unconsumed movement so a high-rate pen never builds up a trail of old aim.
 * No assistance from the rack, flying glass or ring. The server still gets
 * the same ordinary k=7 positions, on the ticks where they actually applied.
 */
export function fragileControls(field: ThumbField) {
  const map = thumbPointer(field, { w: FR_W, h: FR_H, input: FR_INPUT, past: 0, fit: fragileFit });
  const samples: Sample[] = [];
  const held = new Set<string>();
  let visible = false;
  let ticks = 0;
  let pressing = false;
  let last: PointerPayload | null = null;
  const cursor: Place = { x: FR_RACK_X, y: FR_RACK_Y };
  const sample = (kind: Sample["kind"], point: PointerPayload) => {
    const prev = samples.at(-1);
    if (kind === "move" && prev?.kind === "move") prev.point = point;
    else samples.push({ kind, point });
    return point;
  };
  const place = (down: boolean) => ({ k: FR_INPUT, a: cursor.x, b: cursor.y, c: down ? 1 : 0 });

  function pointer(kind: Sample["kind"], x: number, y: number) {
    const p = map(kind, x, y);
    if (!p) return null;
    if (kind === "down") {
      held.clear();
      visible = false;
      if (pressing) sample("up", place(false));
      pressing = false;
      // Don't replay a long burst of old gestures after a stalled frame.
      if (samples.length > 3) samples.splice(0, samples.length - 1);
    }
    cursor.x = p.a;
    cursor.y = p.b;
    if (kind === "up" && last && (last.a !== p.a || last.b !== p.b)) {
      // Some devices deliver the last motion only in pointerup. The rack
      // needs a moving contact before release to see the upward stroke.
      sample("move", { ...p, c: 1 });
    }
    last = kind === "up" ? null : p;
    return sample(kind, p);
  }

  function keys(kind: "down" | "up", key: string) {
    if (field.down || !(arrows.includes(key) || key === " ")) return false;
    visible = true;
    if (kind === "down") held.add(key);
    else held.delete(key);
    if (key === " " && pressing !== held.has(" ")) {
      pressing = !pressing;
      ticks = 0;
      sample(pressing ? "down" : "up", place(pressing));
    }
    return true;
  }

  function tickInput(): PointerPayload | null {
    if (samples.length) return samples.shift()!.point;
    if (!visible) return null;
    const dx = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    const dy = Number(held.has("ArrowDown")) - Number(held.has("ArrowUp"));
    ticks = dy ? ticks + 1 : 0;
    if (!dx && !dy) return null;
    cursor.x = Math.max(0, Math.min(FR_W, cursor.x + dx * (pressing && dy ? 7 : 10)));
    cursor.y = Math.max(
      0,
      Math.min(FR_H, cursor.y + dy * (pressing ? Math.min(25, 4 + ticks * 3) : 12)),
    );
    return pressing ? place(true) : null;
  }

  function cancel() {
    held.clear();
    samples.length = 0;
    if (pressing || field.down) sample("up", place(false));
    pressing = visible = field.down = false;
    last = null;
    ticks = 0;
  }

  return { pointer, tickInput, keys, cancel, cursor: () => (visible ? cursor : null) };
}
