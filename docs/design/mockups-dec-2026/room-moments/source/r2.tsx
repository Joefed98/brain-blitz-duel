/**
 * Round 2, the combined set (Joe, 25 Dec 2026): Claude's moments on Codex's clean shared stage, drawn sharper, with
 * every player's card properly lit. Each scene runs the approved scene's own tick, so not one time has moved; only
 * where the light is, how bright a card stands and a few places are changed here.
 */
import type { ReactNode } from "react";
import {
  type Env,
  type Light,
  type Put,
  type Scene,
  type Tick,
  hit,
  mix,
  out5,
  seg,
} from "./engine";
import { P, ROUNDS, T, pcol } from "./parts";
import { PREPARE } from "./s-prepare";
import { RATED_SCENES } from "./s-rated";
import { RESULT_SCENES, turn } from "./s-results";
import { Lamps, ROUNDS_SCENES, lampX } from "./s-rounds";
import { PLAYERS } from "./players";
import { gameDisplayName } from "@/lib/duel/gameNames";

/** The category's word a step lighter than its colour, so it reads on the lit wall (Arcade's red most of all). */
const catInk = (r: number) =>
  `.lit [data-k="cat"]>span,.lit [data-k="cat"]>span *{color:color-mix(in srgb,${ROUNDS[r - 1]!.c} 72%,#fff)!important}`;
const old = (id: string) =>
  [...PREPARE, ...ROUNDS_SCENES, ...RESULT_SCENES, ...RATED_SCENES].find((s) => s.id === id)!;
/** The art on every card is lifted by a curve (the dark parts most), then lit from above. Still, so it is painted once. */
const LIT = `
.lit{display:contents}
.lit .jzcard-art{filter:url(#lift)}
.lit .jzcard-win::after,.lit .jzcard-step-window::before{content:"";position:absolute;inset:0;background:radial-gradient(120% 70% at 50% -8%,rgba(255,255,255,.3),rgba(255,255,255,0) 70%);pointer-events:none}
.lit .jzcard-fade{top:47%;background:linear-gradient(180deg,rgba(9,15,38,0),rgba(9,15,38,.66) 20%,rgba(9,15,38,.76) 60%,rgba(9,15,38,.72))}
.lit .jzcard-full :is(.jzcard-full-title,.jzcard-full-sig,.jzcard-con-game,.jzcard-number){color:#E3EBFA}
.lit .jzcard-step-name{background:#101B3B}
.lit .jzcard-step-name>.jzcard-name{color:#fff}
.lit .jzcard-mfade{background:linear-gradient(90deg,rgba(9,15,38,.72),rgba(9,15,38,.62) 45%,rgba(9,15,38,.2) 68%,rgba(9,15,38,0) 84%)!important}
.lit .jzcard-mini-title{color:#E3EBFA}
`;
/** A guest has no art, so their plain card takes their own room colour, as lit as everyone else's. */
const GUESTS = PLAYERS.map((g, i) =>
  g.look
    ? ""
    : `.lit [data-k="c${i}"] .jzcard-base,.lit [data-k="r${i}"] .jzcard-step-window{background:linear-gradient(180deg,color-mix(in srgb,${pcol(i)} 62%,#1B2A55),color-mix(in srgb,${pcol(i)} 22%,#131E42) 62%)}`,
).join("\n");
const Lit = ({ children, r }: { children: ReactNode; r: number }) => (
  <div className="lit">
    <style>{LIT + GUESTS + catInk(r)}</style>
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <filter id="lift" colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="gamma" amplitude="1.16" exponent="0.54" />
          <feFuncG type="gamma" amplitude="1.16" exponent="0.54" />
          <feFuncB type="gamma" amplitude="1.16" exponent="0.54" />
        </feComponentTransfer>
        <feColorMatrix type="saturate" values="1.35" />
      </filter>
    </svg>
    {children}
  </div>
);
type Fix = (e: Env, t: number, key: string, p: Put) => Put;
type Relight = (e: Env, l: Light, t: number, k: Tick) => void;
/** The approved scene again: `fix` changes a piece as it is placed, `relight` the finished light. */
const again = (
  id: string,
  from: string,
  name: string,
  o: { render?: (e: Env) => ReactNode; fix?: Fix; relight: Relight; n?: number[] },
): Scene => {
  const s = old(from);
  return {
    ...s,
    id,
    name,
    ...(o.n ? { n: o.n } : {}),
    render: (e) => <Lit r={from === "final-C" ? 6 : e.r}>{(o.render ?? s.render)(e)}</Lit>,
    tick: (e, k) => {
      const l = s.tick(e, {
        ...k,
        put: (key, p) => k.put(key, o.fix ? o.fix(e, k.t, key, p) : p),
      });
      l.stage = 1;
      l.haze = 0.25;
      o.relight(e, l, k.t, k);
      return l;
    },
  };
};
const soft = (l: Light, k: number) => l.beams.forEach((b) => (b.i *= k));
const up = (l: Light, k: number) => (l.dim = Math.min(1, l.dim * k));
/** Where the round marks stand on every screen: the same place, so the room feels like one place. */
const MARK = 0.055;

/* ------------------------------------------------------------------ */
const start = again("c-start", "start-A", "House lights down", {
  fix: (_e, _t, k, p) => (/^l\d/.test(k) ? { ...p, br: Math.max(1.3, p.br ?? 1) } : p),
  relight: (_e, l) => {
    up(l, 2.4);
    soft(l, 0.6);
  },
});

const prepare = again("c-prepare", "prepare-A", "Walk-on", {
  render: (e) => (
    <>
      <Lamps W={e.W} />
      {old("prepare-A").render(e)}
    </>
  ),
  fix: (e, t, k, p) => {
    if (k === "room") return { ...p, y: e.H * 0.955 };
    // A card is never drawn dark: it waits at half light, stands fully lit, and leaves by fading with its lamp.
    if (/^c\d/.test(k) && e.n === 2) {
      const i = Number(k[1]),
        off = [5200, 5420][i]!,
        on = [600, 1250][i]!;
      return {
        ...p,
        br: t < on ? 0.62 : Math.max(1, Math.min(1.5, p.br ?? 1)),
        o: (p.o ?? 1) * (1 - seg(t, off, off + 200)),
      };
    }
    if (/^c\d/.test(k)) return { ...p, br: Math.max(1, Math.min(1.45, p.br ?? 1)) };
    if (/^r\d/.test(k)) {
      const row = Math.floor(Number(k.slice(1)) / 4);
      return {
        ...p,
        br: Math.max(0.86, Math.min(1.4, p.br ?? 1)),
        o: (p.o ?? 1) * (1 - seg(t, 5150 + row * 130, 5330 + row * 130)),
      };
    }
    return p;
  },
  relight: (e, l, t, k) => {
    up(l, 1.62);
    soft(l, 0.55);
    const o = 0.24 * seg(t, 100, 500) * (1 - seg(t, 5300, 5600));
    for (let i = 0; i < 6; i++) k.put(`lamp${i}`, { x: lampX(e.W, i), y: e.H * MARK, sk: -18, o });
  },
});

/* ------------------------------------------------------------------ the round title, two ways */
const titleLight: Relight = (e, l, t) => {
  const c = ROUNDS[e.r - 1]!.c;
  up(l, 1.9);
  // The lamp for this round is the category's colour, and the only strong beam in the hall.
  l.beams.forEach((b, i) => {
    const me = i === e.r - 1;
    b.c = me ? c : "#9FC4FF";
    b.i *= me ? 1.05 : 0.3;
    if (me) b.w1 = 112;
  });
  l.tone = c;
  l.toneI = 0.35 + 1.05 * seg(t, 740, 1150);
  l.stage = 1;
};
const litNum = (e: Env) => {
  const c = ROUNDS[e.r - 1]!.c;
  return `[data-k="num"]>div{background:linear-gradient(180deg,#fff 30%,color-mix(in srgb,${c} 42%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent!important}`;
};
const title1 = again("c-title1", "title-A", "The number", {
  render: (e) => (
    <>
      <style>{litNum(e)}</style>
      {old("title-A").render(e)}
    </>
  ),
  fix: (e, t, k, p) => {
    if (/^lamp/.test(k)) return { ...p, y: e.H * MARK };
    if (k === "num") return { ...p, br: Math.min(1.1, p.br ?? 1) };
    void t;
    return p;
  },
  relight: titleLight,
});
const tileSize = (e: Env) => (e.H < 700 ? 204 : 248);
const title2 = again("c-title2", "title-A", "The game’s tile", {
  render: (e) => {
    const s = tileSize(e),
      c = ROUNDS[e.r - 1]!,
      img = (
        <img
          src={`/posters/${c.type}.webp`}
          width={s}
          height={s}
          alt=""
          style={{ display: "block", width: s, height: s, maxWidth: "none", borderRadius: 16 }}
        />
      );
    return (
      <>
        <Lamps W={e.W} />
        <P k="num" w={s} h={s}>
          <div
            style={{
              width: s,
              height: s,
              borderRadius: 16,
              boxShadow: `0 0 0 1.5px color-mix(in srgb,${c.c} 70%,#fff), 0 14px 34px rgba(4,8,22,.55)`,
            }}
          >
            {img}
            <span
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 16,
                background: "linear-gradient(180deg,rgba(6,8,15,0) 52%,rgba(6,8,15,.72))",
              }}
            />
            <span
              style={{
                position: "absolute",
                left: 16,
                bottom: 14,
                fontWeight: 900,
                fontSize: s * 0.115,
                fontStretch: "118%",
                lineHeight: 1,
                color: "#fff",
              }}
            >
              {gameDisplayName(c.type as never)}
            </span>
          </div>
          <div
            style={{
              position: "absolute",
              top: s + 7,
              transform: "scaleY(-1)",
              opacity: 0.26,
              WebkitMaskImage: "linear-gradient(0deg,#000,transparent 34%)",
            }}
          >
            {img}
          </div>
        </P>
        <T
          k="cat"
          size={e.H < 700 ? 34 : 38}
          stretch={118}
          c={`color-mix(in srgb,${c.c} 80%,#fff)`}
        >
          {c.name}
        </T>
        <T k="lab" size={e.H < 700 ? 20 : 22} weight={800} stretch={110}>{`Round ${e.r} of 6`}</T>
      </>
    );
  },
  fix: (e, t, k, p) => {
    const fy = e.H * 0.6,
      s = tileSize(e);
    if (/^lamp/.test(k)) return { ...p, y: e.H * MARK };
    if (k === "num") {
      // It lands where the number did, on the same beat, then goes to where the intro opens its board.
      const go = seg(t, 2450, 2850);
      return {
        ...p,
        y: mix(fy + 4 - s / 2, e.H * 0.391, go * go * (3 - 2 * go)),
        s: mix(1.16, 1, out5(seg(t, 230, 760))) * mix(1, 164 / s, go * go * (3 - 2 * go)),
        br: Math.max(0.5, Math.min(1.2, p.br ?? 1)),
      };
    }
    if (k === "cat") return { ...p, y: fy + (e.H < 700 ? 66 : 84) };
    if (k === "lab") return { ...p, y: fy + (e.H < 700 ? 102 : 126) };
    return p;
  },
  relight: titleLight,
});

/* ------------------------------------------------------------------ */
const final = again("c-final", "final-C", "The Captain calls it", {
  fix: (e, _t, k, p) => {
    if (/^f\d/.test(k)) {
      // Larger than before, stood on the same spot, and never under full light.
      const side = k === "f0" ? 1 : -1;
      return {
        ...p,
        br: Math.max(1.06, Math.min(1.45, p.br ?? 1)),
        s: 1.15,
        x: (p.x ?? 0) + side * 9,
        y: (p.y ?? 0) - 9,
      };
    }
    if (k === "ref") return { ...p, o: (p.o ?? 0) * 0.9 };
    void e;
    return p;
  },
  relight: (_e, l, t) => {
    up(l, 1.75);
    l.beams.forEach((b, i) => (b.i *= i ? 0.62 : 0.72));
    l.toneI = 0.5 + 0.7 * seg(t, 1600, 1720);
  },
});

const hand = again("c-hand", "hand-A", "Blackout", {
  relight: (e, l, t) => {
    l.dim = 0.62 * seg(t, 60, 330);
    l.floor = 1;
    l.wall = 0;
    l.tone = ROUNDS[e.r - 1]!.c;
    l.toneI = 0.7;
    l.line = { x: e.W / 2, hw: e.W, c: ROUNDS[e.r - 1]!.c, i: 0.5 * seg(t, 200, 360) };
  },
});

const lead = again("c-lead", "lead-A", "The light moves", {
  render: (e) => {
    const q = turn(e),
      gap = q.n1 - q.w1;
    return (
      <>
        <style>{`[data-k^="b"]{border-radius:3px 3px 0 0}`}</style>
        <Lamps W={e.W} />
        {old("lead-A").render(e)}
        <T k="margin" size={e.H < 700 ? 20 : 22} weight={800} stretch={112} c={pcol(q.now)}>
          {gap === 1 ? "1 point ahead" : `${gap} points ahead`}
        </T>
      </>
    );
  },
  fix: (e, t, k, p) => {
    void t;
    // Both players stay lit; the lamp, the glow and the height say who leads.
    if (/^[bc]\d/.test(k)) return { ...p, br: Math.max(1, Math.min(1.35, p.br ?? 1)) };
    if (/^t\d/.test(k)) return { ...p, br: 1, s: 1.08, y: (p.y ?? 0) + 2 };
    if (k === "head") return { ...p, y: e.H * 0.148 };
    return p;
  },
  relight: (e, l, t, k) => {
    const gone = seg(t, 1650, 1950),
      q = turn(e),
      sw = seg(t, 900, 1100);
    l.dim = mix(Math.min(1, l.dim * 1.45), 1, gone);
    l.stage = 1 - gone;
    soft(l, 0.85);
    l.glows.forEach((g) => (g.i *= 1.35));
    l.tone = sw > 0.5 ? pcol(q.now) : pcol(q.was);
    l.toneI = 0.55 * Math.abs(sw - 0.5) * 2 + 0.1;
    const o = seg(t, 0, 260) * (1 - gone);
    for (let i = 0; i < 6; i++)
      k.put(`lamp${i}`, {
        x: lampX(e.W, i),
        y: e.H * MARK,
        sk: -18,
        o: o * (i < 3 ? 1 : 0.24),
      });
    k.put("margin", {
      x: e.W / 2,
      y: e.H * 0.148 + (e.H < 700 ? 30 : 34),
      o: seg(t, 1040, 1120) * (1 - gone),
      s: 1 + 0.08 * hit(t, 1040, 260),
    });
  },
});

const seal = again("c-seal", "seal-A", "Sealed", {
  fix: (_e, t, k, p) => {
    // The cards keep their light until the hall narrows, then they go; they are never left standing in the dark.
    const go = 1 - seg(t, 2300, 2900);
    if (/^c\d/.test(k))
      return { ...p, br: Math.max(1, Math.min(1.35, p.br ?? 1)), o: (p.o ?? 1) * go };
    if (/^p\d/.test(k)) return { ...p, br: Math.max(1.05, p.br ?? 1), o: (p.o ?? 1) * go };
    return p;
  },
  relight: (_e, l, t) => {
    const gone = seg(t, 2950, 3400);
    l.dim = mix(Math.min(1, l.dim * 1.65), 1, gone);
    l.stage = 1 - gone;
    soft(l, 0.62);
  },
});

const found = again("c-found", "found-A", "Found you", {
  fix: (_e, _t, k, p) =>
    /^c\d/.test(k) ? { ...p, br: Math.max(1, Math.min(1.45, p.br ?? 1)) } : p,
  relight: (e, l, t) => {
    up(l, 1.32);
    l.floor = 1;
    l.tone = t < 600 ? "#22E4FF" : pcol(1);
    l.toneI = t < 600 ? 0.6 : 0.35 + 0.4 * hit(t, 600, 500);
    l.line = { x: e.W / 2, hw: e.W, c: "#22E4FF", i: 0.45 * Math.min(1, l.dim) };
  },
});

const rank = again("c-rank", "rank-A", "The forge", {
  fix: (_e, _t, k, p) => (/^m\d/.test(k) ? { ...p, br: Math.max(1, p.br ?? 1) } : p),
  relight: (_e, l, t) => {
    up(l, 1.35);
    soft(l, 0.72);
    l.tone = t < 1330 ? "#E2C07A" : "#5FE6F5";
    l.toneI = t < 1330 ? 0.18 + 0.3 * seg(t, 420, 1330) : 0.9;
  },
});
export const R2 = [start, prepare, title1, title2, final, hand, lead, seal, found, rank];
