/**
 * A Swerve player who reads the field off the screen (swerveRev 5, 26 Dec 2026): it knows nothing of the line the field was
 * laid out round. Every few tenths of a second it looks at the rocks coming in the next second and a bit, tries places it
 * could fly to and picks the best by its own judgement: a touch costs most, a close pass is worth its near miss, a rock the
 * gun will break and a shard cloud are worth their shards, and with the Lance charged (or nearly) a line of teal rocks is
 * worth the beam. Its hand moves a reaction later, off by its pointing error. `dodge` is the safe way to play: it keeps clear
 * of every rock, takes the shards it happens on and never presses the Lance. On swerveRev 4 the same player holds Fire.
 */
import {
  SV4, SV5, SV_BLAST, SV_BOX_X, SV_BOX_Y, SV_CHARGE, SV_CLOUD_R, SV_INPUT_LANCE, SV_INPUT_STEER, SV_IRON, SV_LANCE_R, SV_LANCE_RANGE, SV_LEVELS, SV_SHIP_R, SV_STEER, SV_V, SWERVE_REV_AUTO,
  svLanceLine, svLevelName, svRockAt, svShipZ, type SvRock, type SvState,
} from "../../../src/lib/arcade/swerve2";
import { driveEvents, type BotCtx, type BotResult } from "../bot";

const P = 256;
const WORLD_PER_PX = 0.9;
/** How far ahead (ticks) it plans, and the grid of places it tries (u). */
const LOOK = 64;
const STEP = 9;
const REACH = 10;

/** How bold each skill is: what a near miss is worth to it, and how many rocks in line it waits for before it spends a beam. */
const NERVE: Readonly<Record<string, { graze: number; beam: number; wait: number }>> = {
  weak: { graze: 0.4, beam: 0.3, wait: 1 }, average: { graze: 0.8, beam: 0.5, wait: 2 }, good: { graze: 1.2, beam: 0.8, wait: 3 }, great: { graze: 1.4, beam: 1, wait: 4 }, near: { graze: 1.4, beam: 1, wait: 4 }, elite: { graze: 1.4, beam: 1, wait: 4 }, perfect: { graze: 1.4, beam: 1, wait: 4 },
};

export function swerveReader({ game, seed, human }: Pick<BotCtx, "game" | "seed" | "human">, dodge = false): BotResult {
  const init = game.init(seed) as SvState;
  const L = SV_LEVELS[svLevelName(init)];
  const auto = init.rev >= SWERVE_REV_AUTO;
  const nerve = NERVE[human.tier]!;
  // The hand's error on a drag: the finger's px through the drag's gain, a part of it corrected by eye.
  const err = () => human.aim(WORLD_PER_PX, 0.55);
  let thinkAt = 20;
  let next: { a: number; b: number; at: number } | null = null;
  let held = { a: 0, b: 0, c: 0 };
  let pressAt = -1;
  const nearFull = auto ? SV5.nearFull : SV4.nearFull;
  const every = Math.round(10 + 12 * human.p.thinkScale);

  const plan = (s: SvState, t0: number): { a: number; b: number } => {
    const z = svShipZ(s.tick);
    const live: { r: SvRock; at: number; x: number; y: number }[] = [];
    const far: SvRock[] = [];
    const take = (r: SvRock) => {
      if (r.z <= z || r.z > z + SV_LANCE_RANGE + LOOK * SV_V) return;
      const at = Math.ceil(r.z / SV_V);
      if (at <= s.tick + LOOK) {
        const p = svRockAt(r, at);
        live.push({ r, at, x: p.x / P, y: p.y / P });
      } else far.push(r);
    };
    for (let i = s.next; i < s.setup.rocks.length && s.setup.rocks[i]!.z <= z + SV_LANCE_RANGE + LOOK * SV_V; i++) if (!s.gone[i]) take(s.setup.rocks[i]!);
    for (const e of s.extra) if (!e.gone) take(e);
    // Where the ship will be when the hand moves: still on its way to the last place it was sent.
    const slide = Math.max(0, t0 - s.tick) * SV_STEER;
    const x0 = s.x / P + Math.max(-slide, Math.min(slide, held.a - s.x / P));
    const y0 = s.y / P + Math.max(-slide, Math.min(slide, held.b - s.y / P));
    let best = { a: held.a, b: held.b };
    let bestV = -Infinity;
    // What a near miss is worth now: a part's points until the part is full, and a part of the charge until that is.
    // On its last shield it flies wider.
    const graze = nerve.graze * ((s.near < nearFull ? 1 : 0) + (s.charge < SV_CHARGE ? 0.4 : 0)) * (s.shields > 1 ? 1 : 0.5);
    const teal = [...live.map((q) => ({ r: q.r, ahead: q.r.z - z })), ...far.map((r) => ({ r, ahead: r.z - z }))].filter((q) => q.r.kind !== SV_BLAST).sort((p, q) => p.ahead - q.ahead);
    for (let i = -REACH; i <= REACH; i++) {
      for (let j = -REACH; j <= REACH; j++) {
        const a = Math.round(Math.max(-SV_BOX_X, Math.min(SV_BOX_X, x0 + i * STEP)));
        const b = Math.round(Math.max(-SV_BOX_Y, Math.min(SV_BOX_Y, y0 + j * STEP)));
        const arrive = t0 + Math.max(Math.abs(a - x0), Math.abs(b - y0)) / SV_STEER;
        let v = -0.0035 * Math.hypot(a, b) - 0.004 * Math.hypot(a - held.a, b - held.b);
        let shots = 0;
        // The Lance's line from there: teal rocks until standing iron (iron on the move will clear).
        let line = 0;
        if (!dodge && s.charge >= SV_CHARGE - 1) {
          for (const q of teal) {
            if (q.ahead < 60 || q.ahead > SV_LANCE_RANGE + 240) continue;
            const p = svRockAt(q.r, s.tick + 20);
            if (Math.hypot(p.x / P - a, p.y / P - b) >= q.r.r + SV_LANCE_R - 2) continue;
            if (q.r.kind === SV_IRON) {
              if (q.r.vx || q.r.vy) continue;
              break;
            }
            line++;
          }
          v += nerve.beam * [0, 1, 3, 6, 10][Math.min(4, line)]! * (s.charge >= SV_CHARGE ? 1 : 0.4);
        }
        const beam = s.charge >= SV_CHARGE && line >= nerve.wait;
        for (const q of live) {
          if (q.at <= t0) continue;
          const go = Math.max(0, q.at - t0) * SV_STEER;
          const sx = x0 + Math.max(-go, Math.min(go, a - x0));
          const sy = y0 + Math.max(-go, Math.min(go, b - y0));
          const d = Math.hypot(sx - q.x, sy - q.y);
          const m = d - q.r.r - SV_SHIP_R;
          // What the beam will have cut by then.
          if (beam && q.r.kind !== SV_IRON && q.at - arrive > 6 && q.at - t0 > 18 && Math.hypot(a - q.x, b - q.y) < q.r.r + SV_LANCE_R - 2) continue;
          // What the gun will have broken by then: a teal or orange rock on the line, a shot each quarter of a second.
          if (q.r.kind !== SV_IRON && !q.r.vx && !q.r.orbit && Math.hypot(a - q.x, b - q.y) < q.r.r + 1 && q.at - arrive > 26 + shots * 15) {
            shots++;
            v += 0.55 * (q.r.kind === SV_BLAST ? 3 : 1);
            continue;
          }
          // A place that leads through a rock is out, the sooner the surer; a margin thinner than its own hand is a gamble.
          const slack = dodge ? L.band + 5 : 3.4 + 0.4 * human.p.aimSdPx;
          const soon = q.at - t0 < every + 14 ? 1 : 0.75;
          if (m < 1) v -= 40 * soon;
          else if (m < slack) v -= (dodge ? 4 : 6) * soon * (1 - m / slack);
          if (!dodge && m >= 0 && m <= L.band) v += graze * (1 - Math.abs(m - L.band * 0.55) / L.band);
        }
        for (const c of s.clouds) {
          const go = Math.max(0, Math.ceil(c.z / SV_V) - t0) * SV_STEER;
          const sx = x0 + Math.max(-go, Math.min(go, a - x0));
          const sy = y0 + Math.max(-go, Math.min(go, b - y0));
          if (Math.hypot(sx - c.x / P, sy - c.y / P) < SV_CLOUD_R - 4) v += 0.28 * c.n;
        }
        v += human.p.judgement * 1.6 * human.normal();
        if (v > bestV) {
          bestV = v;
          best = { a, b };
        }
      }
    }
    return best;
  };

  return driveEvents(game as never, (s: SvState, t) => {
    if (!dodge && s.charge >= SV_CHARGE && pressAt < 0) {
      const line = svLanceLine(s);
      const ahead = line.length ? line[0]!.z - svShipZ(s.tick) : 0;
      if (line.length >= nerve.wait || (line.length >= 2 && ahead < 16 * SV_V) || (line.length >= 1 && human.chance(human.p.mistake * 0.05))) pressAt = t + Math.max(3, Math.round(human.reactTicks() * 0.6));
    }
    if (pressAt >= 0 && t >= pressAt) {
      pressAt = -1;
      if (s.charge >= SV_CHARGE && !human.slip()) return { k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 };
    }
    if (t >= thinkAt && !next) {
      const lag = Math.max(4, Math.round(human.reactTicks() * 0.7));
      const to = plan(s, t + lag);
      next = { a: Math.round(to.a + err()), b: Math.round(to.b + err()), at: t + lag };
      thinkAt = t + every;
    }
    if (next && t >= next.at) {
      const want = { a: Math.max(-SV_BOX_X, Math.min(SV_BOX_X, next.a)), b: Math.max(-SV_BOX_Y, Math.min(SV_BOX_Y, next.b)), c: auto ? 0 : 1 };
      next = null;
      if (want.a === held.a && want.b === held.b && want.c === held.c) return null;
      held = want;
      return { k: SV_INPUT_STEER, a: want.a, b: want.b, c: want.c, d: 0 };
    }
    return null;
  }, init as never);
}
