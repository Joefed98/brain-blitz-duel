/**
 * How an attack looks, the same in every live game that has one (docs/live/attack/README.md "Trade"): a player's own two walls light
 * to the height of what is coming and drain as its warning runs out; what they send flies to the rival; what they take off breaks
 * away from the walls; what lands flashes where it comes in. A game says where its walls stand (`AttackGate`) and draws what
 * arrives itself. Display only: it reads the lane (attack.ts) and the moments (attackWatch.ts).
 */
import { glow, neon, starburst } from "@/lib/arcade/retroGlow.renderer";
import { ATTACK, type AttackLane, type AttackRules } from "./attack";
import { lastOf, type AttackMoment } from "./attackWatch";

/** Where a player's walls stand, px. */
export interface AttackGate {
  /** The walls' middles, and the floor they rise from. */
  left: number;
  right: number;
  foot: number;
  /** One of what is sent is this high on them. */
  unit: number;
  /** How wide each is. */
  wide: number;
  /** This player's colour, and the one who attacks them. */
  you: string;
  them: string;
}
export interface Spot {
  x: number;
  y: number;
}
export const ATTACK_INKS = { you: "#22E4FF", them: "#FF8657" } as const;
const LATE = "#FF4A4F";
const UNLIT = "#7A331A";
const TIP = "#FFE3D6";
const GAP = "#12060C";

/** What is sent takes this long to cross, and the walls light as it arrives. */
export const FLY_MS = 430;
const CANCEL_MS = 400;
const LAND_MS = 370;
const HIT_MS = 270;
const BURST_MS = 230;
const SHAKE_MS = 230;

const square = (c: CanvasRenderingContext2D, x: number, y: number, q: number, ink: string, a: number): void => {
  glow(c, x, y, q * 1.9, ink, 0.55 * a);
  c.globalAlpha = a;
  c.fillStyle = ink;
  c.fillRect(x - q / 2, y - q / 2, q, q);
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.fillRect(x - q * 0.24, y - q * 0.24, q * 0.48, q * 0.48);
  c.globalAlpha = 1;
};

/** The walls: what is coming from the floor up, oldest lowest. `tick` may have a fraction. */
export function drawAttackWalls(c: CanvasRenderingContext2D, g: AttackGate, lane: Pick<AttackLane, "waiting" | "rested">, tick: number, still = false, rules: AttackRules = ATTACK): void {
  const fly = still ? 0 : (FLY_MS * 60) / 1000;
  let y = g.foot;
  for (const hit of lane.waiting) {
    const h = hit.n * g.unit;
    const left = Math.max(0, Math.max(hit.at, lane.rested) - tick);
    // Until it has arrived its height is kept, unlit.
    if (left <= rules.warn - fly) {
      const on = left === 0 ? h : h * Math.min(1, left / (rules.warn - fly));
      const ink = left === 0 && !still && Math.floor(tick / 6) % 2 === 0 ? "#FFFFFF" : left < 60 ? LATE : g.them;
      for (const x of [g.left, g.right]) {
        c.fillStyle = UNLIT;
        c.fillRect(x - g.wide / 2, y - h, g.wide, h);
        neon(c, (p) => {
          p.moveTo(x, y);
          p.lineTo(x, y - on);
        }, ink, g.wide * 0.9, { core: null, cap: "butt" });
        c.fillStyle = ink;
        c.fillRect(x - g.wide / 2, y - on, g.wide, on);
        // A square for each one of them, and a line over the last.
        c.fillStyle = GAP;
        for (let i = 1; i < hit.n; i++) c.fillRect(x - g.wide, y - i * g.unit - 1, g.wide * 2, 2);
        c.fillStyle = TIP;
        c.fillRect(x - g.wide * 0.9, y - h - 1.2, g.wide * 1.8, 2.4);
      }
    }
    y -= h;
  }
}

/** What was taken off breaking away from the walls, and the flash of what has come in over `across`. */
export function drawAttackHits(c: CanvasRenderingContext2D, g: AttackGate, moments: readonly AttackMoment[], now: number, still = false): void {
  for (const m of moments) {
    const age = now - m.at;
    if (m.k === "cancel" && age < CANCEL_MS) {
      const k = age / CANCEL_MS;
      const base = g.foot - m.left * g.unit;
      for (let i = 0; i < m.n; i++)
        for (const [x, way] of [[g.left, 1], [g.right, -1]] as const) {
          const y = base - (i + 0.5) * g.unit;
          glow(c, x, y, g.unit * 1.6, g.you, 1 - k);
          if (!still) square(c, x + way * k * g.unit * 1.25, y - k * g.unit * 0.9 - i * 4, g.unit * 0.42 * (1 - k * 0.6), g.you, 1 - k);
        }
    } else if (m.k === "land" && age < LAND_MS) {
      const k = age / LAND_MS;
      const h = m.n * g.unit;
      const [x, w] = [g.left + g.wide / 2, g.right - g.left - g.wide];
      c.globalAlpha = 0.55 * (1 - k);
      c.fillStyle = g.them;
      c.fillRect(x, g.foot - h, w, h);
      c.globalAlpha = 1;
      neon(c, (p) => {
        p.moveTo(x, g.foot - h);
        p.lineTo(x + w, g.foot - h);
      }, g.them, 4, { a: 1 - k });
    }
  }
}

/** Whether anything is in the air: the layer over the whole screen is drawn only then. */
export const attackFlies = (moments: readonly AttackMoment[], now: number): boolean => moments.some((m) => (m.k === "send" && now - m.at < FLY_MS + HIT_MS) || (m.k === "coming" && now - m.at < FLY_MS));

/**
 * What is crossing: what this player sent, from where they earned it to `rival`; and what the rival sent, from there to both walls.
 * `big`: the size of one of them as it is sent.
 */
export function drawAttackFlights(c: CanvasRenderingContext2D, g: AttackGate, moments: readonly AttackMoment[], now: number, { from, rival, big }: { from: readonly Spot[]; rival: Spot; big: number }): void {
  for (const m of moments) {
    if (m.k !== "send" && m.k !== "coming") continue;
    const mine = m.k === "send";
    const age = now - m.at;
    const count = Math.min(8, m.n);
    for (let i = 0; i < count; i++) {
      const t = (age - i * 25) / FLY_MS;
      if (t < 0 || t > 1) continue;
      for (const side of mine ? [0] : [-1, 1]) {
        const start = mine ? (from[i % Math.max(1, from.length)] ?? rival) : rival;
        const end = mine ? rival : { x: side < 0 ? g.left : g.right, y: g.foot - (i + 0.5) * g.unit };
        const e = mine ? t * t : 1 - (1 - t) ** 2;
        const bend = Math.sin(t * Math.PI) * (mine ? 30 : side * 24);
        square(c, start.x + (end.x - start.x) * e + bend, start.y + (end.y - start.y) * e, big * (mine ? 0.62 - 0.34 * e : 0.3 + 0.2 * e), mine ? g.you : g.them, 1);
      }
    }
    const hit = (age - FLY_MS) / HIT_MS;
    if (mine && hit > 0 && hit < 1) starburst(c, rival.x, rival.y, 30, 1 - hit, g.you);
  }
}

/** How far the whole table gives as a hit lands, px. */
export function attackShake(moments: readonly AttackMoment[], now: number, still = false): number {
  const hit = lastOf(moments, "land");
  const k = hit && !still ? 1 - (now - hit.at) / SHAKE_MS : 0;
  return k > 0 ? Math.sin(k * 12) * -5 * k : 0;
}
/** Whose side of the header lights: this player's as they send, the rival's as what they sent lands. */
export function attackFlash(moments: readonly AttackMoment[], now: number): "me" | "them" | null {
  const m = [...moments].reverse().find((x) => (x.k === "send" || x.k === "land") && now - x.at < BURST_MS + 100);
  return m ? (m.k === "send" ? "me" : "them") : null;
}
