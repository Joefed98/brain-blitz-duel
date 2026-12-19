/**
 * Outpost's run summary (Dec 2026; display only; the signed mockup's option B reveal, #752): what the run built and
 * fired, collected by watching the server's own replay of the stored log (replayOutpostRun's `observe`). Never read by
 * the sim; nothing is sent or stored.
 */
import { OP_HEARTS, OP_PATH_NAMES, OP_SPECIAL_NAMES, type OpState } from "./outpost";

export interface OpSummaryPad {
  pad: number;
  /** The tower (0 Bolt, 1 Frost, 2 Mortar) and its path at the end (−1 none). */
  tower: number;
  path: number;
  /** Specials this tower fired, and the orbs they hit (Chain, Barrage) or held (Freeze). */
  fired: number;
  hits: number;
}

export interface OpSummary {
  state: OpState;
  pads: OpSummaryPad[];
  towers: number;
  upgraded: number;
  specials: number;
  heartsLost: number;
}

/** Watches a replay: each special as it fires (the state's `fx`: tick, socket, tower, hits). */
export function opSummaryCollector(): { observe: (s: OpState) => void; finish: (s: OpState) => OpSummary } {
  const fired = new Map<number, { fired: number; hits: number }>();
  let seen = 0;
  return {
    observe(s) {
      if (s.specials > seen && s.fx.length >= 4 && s.fx[0] === s.tick) {
        const pad = s.fx[1]!;
        const at = fired.get(pad) ?? { fired: 0, hits: 0 };
        at.fired += 1;
        at.hits += s.fx[3]!;
        fired.set(pad, at);
      }
      seen = s.specials;
    },
    finish(s) {
      const pads: OpSummaryPad[] = [];
      s.tw.forEach((t, pad) => {
        if (t < 0) return;
        const f = fired.get(pad) ?? { fired: 0, hits: 0 };
        pads.push({ pad, tower: t, path: s.br[pad]!, fired: f.fired, hits: f.hits });
      });
      return {
        state: s,
        pads,
        towers: pads.length,
        upgraded: pads.filter((p) => p.path >= 0).length,
        specials: s.specials,
        heartsLost: OP_HEARTS - s.hearts,
      };
    },
  };
}

/** A tower's special in words: "Arc Chain ×2: 11 hit", "Freeze ×3: held 21". */
export function opSpecialWords(p: OpSummaryPad): string {
  const name = `${p.path >= 0 && p.tower !== 1 ? `${OP_PATH_NAMES[p.tower]![p.path]} ` : ""}${OP_SPECIAL_NAMES[p.tower]}`;
  return p.tower === 1 ? `${name} ×${p.fired}: held ${p.hits}` : `${name} ×${p.fired}: ${p.hits} hit`;
}

/** The two towers whose specials did the most (each kind once), most first. */
export function opTopSpecials(sum: OpSummary): OpSummaryPad[] {
  const best = new Map<number, OpSummaryPad>();
  for (const p of sum.pads) {
    if (p.fired === 0) continue;
    const b = best.get(p.tower);
    if (!b || p.hits > b.hits || (p.hits === b.hits && p.fired > b.fired)) best.set(p.tower, p);
  }
  return [...best.values()].sort((a, b) => b.hits - a.hits || a.pad - b.pad).slice(0, 2);
}

/** The strip's words: "8 towers, 6 upgraded, 5 specials" and "1 heart lost". */
export function opSummaryWords(sum: OpSummary): { left: string; right: string } {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return {
    left: `${n(sum.towers, "tower", "towers")}, ${sum.upgraded} upgraded, ${n(sum.specials, "special", "specials")}`,
    right: sum.heartsLost === 0 ? "no hearts lost" : `${n(sum.heartsLost, "heart", "hearts")} lost`,
  };
}
