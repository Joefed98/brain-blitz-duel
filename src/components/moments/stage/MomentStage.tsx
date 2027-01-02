/**
 * Plays one of the signed moments (engine.ts, scenes/) on the room's clock: at every frame it asks the scene for the
 * picture at `serverNow() - startedAt`, so every phone shows the same frame, a late phone joins in the middle and a
 * reload never replays the start. It keeps no time of its own.
 *
 * - Reduce Motion: only the scene's held states, each a still picture, with a 120 ms cross-fade into each.
 * - Battery saver (and a phone the arcade has marked slow): the lights rest at each held state and cross-fade over
 *   200 ms. Battery saver also draws no sparks, arcs, rings or flashes; the pieces still move
 *   (not in a scene marked `stillOnSaver`, which shows only its held states, as for Reduce Motion).
 * - No WebGL, or its context lost: the still backdrop the results screens use, with the same pieces, words and times.
 */
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { StageBackdrop } from "@/design/components/StageBackdrop";
import { LIFT } from "@/design/identity/card";
import { arenaFrame, cancelArenaFrame, canvasRatio, useBatterySaver } from "@/lib/battery";
import { serverNow } from "@/lib/duel/clock";
import { arcadeReducedLevel } from "@/lib/fx/lowEnd";
import { useReducedMotion } from "@/lib/motion";

import { type Cover, type Env, type Light, type Put, type Scene, clamp, frontCanvas, lerpLight, takeRig, warp } from "./engine";
import "./stage.css";

/** The clock every moment reads (a check or the compare page sets it to hold a frame still). */
export const stageClock: { now: () => number } = { now: serverNow };

/** The moment's own column on a tablet or a computer. */
export const STAGE_MAX_W = 480;
export const REDUCED_FADE_MS = 120;
export const REST_FADE_MS = 200;

const lengthOf = (scene: Scene<never>, short: boolean) => (short && scene.short ? scene.short[scene.short.length - 1]![0] : scene.ms);
const holdsOf = (scene: Scene<never>, short: boolean) => (short && scene.short && scene.shortHolds ? scene.shortHolds : scene.holds);
const stateAt = (holds: Scene<never>["holds"], t: number) => {
  let i = 0;
  while (i < holds.length - 1 && t >= holds[i + 1]![0]) i++;
  return i;
};

/** A moment that waits (Room starting, for the deal): it stops at `at` until `endsAt` is known, then plays its last part up to it. */
export interface MomentHold {
  at: number;
  /** Server clock; null while it isn't known yet. */
  endsAt: number | null;
}
export function momentTime(now: number, startedAt: number, length: number, hold?: MomentHold): { t: number; held: number } {
  const elapsed = Math.max(0, now - startedAt);
  if (!hold) return { t: Math.min(elapsed, length), held: 0 };
  const before = Math.min(elapsed, hold.at);
  const t = hold.endsAt === null ? before : clamp(length - (hold.endsAt - now), before, length);
  return { t, held: t <= hold.at ? Math.max(0, elapsed - hold.at) : 0 };
}

/** One drawing of the scene: its pieces and its front canvas. Two of them cross-fade under Reduce Motion. */
interface Layer {
  root: HTMLElement;
  put: (key: string, p: Put) => void;
  fx: ReturnType<typeof frontCanvas>;
  light: HTMLCanvasElement | null;
}
interface Piece {
  el: HTMLElement;
  dk: HTMLElement[];
  /** `most`: how bright its bright layer makes it at full strength (stage.css's grey for it). */
  lt: { el: HTMLElement; most: number }[];
  rf: { el: HTMLElement; o: number }[];
  last: Record<string, string>;
}
function makeLayer(root: HTMLElement, env: Env, ox: number, off: boolean | "still", few: boolean): Layer {
  const pieces = new Map<string, Piece>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-k]")) pieces.set(el.dataset["k"]!, { el, dk: [], lt: [], rf: [], last: {} });
  const owner = (el: HTMLElement) => pieces.get(el.closest<HTMLElement>("[data-k]")?.dataset["k"] ?? "");
  for (const el of root.querySelectorAll<HTMLElement>("[data-dk]")) owner(el)?.dk.push(el);
  for (const el of root.querySelectorAll<HTMLElement>("[data-lt]")) owner(el)?.lt.push({ el, most: Number(el.dataset["lt"]) });
  for (const el of root.querySelectorAll<HTMLElement>("[data-rf]")) owner(el)?.rf.push({ el, o: Number(el.dataset["rf"]) });
  const set = (p: Piece, el: HTMLElement, name: "opacity" | "visibility" | "transform" | "clipPath" | "letterSpacing", value: string, key: string = name) => {
    if (p.last[key] === value) return;
    p.last[key] = value;
    el.style[name] = value;
  };
  const put = (key: string, o: Put) => {
    const p = pieces.get(key);
    if (!p) return;
    const seen = (o.o ?? 1) > 0.002;
    // "inherit", so a part inside a hidden piece (a card's band of light) is hidden with it.
    set(p, p.el, "visibility", seen ? "inherit" : "hidden");
    // Out of sight: nothing more to say about it.
    if (!seen) return;
    set(p, p.el, "opacity", String(Math.round((o.o ?? 1) * 1000) / 1000));
    set(
      p,
      p.el,
      "transform",
      `translate3d(${o.x ?? 0}px,${o.y ?? 0}px,${o.z ?? 0}px)${o.r ? ` rotate(${o.r}deg)` : ""}${o.rx ? ` rotateX(${o.rx}deg)` : ""}${o.ry ? ` rotateY(${o.ry}deg)` : ""}${o.sk ? ` skewX(${o.sk}deg)` : ""} scale(${(o.s ?? 1) * (o.sx ?? 1)},${(o.s ?? 1) * (o.sy ?? 1)})`,
    );
    if (o.br !== undefined) {
      // Lit below 1: a black layer over the piece. Above 1: a grey one that dodges the card's own colours up (stage.css),
      // which is what a brightness filter does without filtering the whole card again every frame.
      const dk = String(Math.round(clamp(1 - o.br) * 250) / 250);
      p.dk.forEach((el, i) => set(p, el, "opacity", dk, `dk${i}`));
      const br = o.br;
      p.lt.forEach(({ el, most }, i) => set(p, el, "opacity", String(Math.round(clamp((br - 1) / (most - 1)) * 250) / 250), `lt${i}`));
    }
    const under = o.under ?? o.br;
    if (under !== undefined) p.rf.forEach((r, i) => set(p, r.el, "opacity", String(Math.round(r.o * clamp(under) * 250) / 250), `rf${i}`));
    if (o.paint && p.last["paint"] !== o.paint.key) {
      p.last["paint"] = o.paint.key;
      const c = p.el.querySelector("canvas");
      if (c) o.paint.draw(c);
    }
    if (o.clip !== undefined) set(p, p.el, "clipPath", o.clip);
    if (o.track !== undefined) set(p, p.el, "letterSpacing", `${o.track}em`);
    if (o.text !== undefined && p.last["text"] !== o.text) {
      p.last["text"] = o.text;
      p.el.textContent = o.text;
    }
  };
  return {
    root,
    put,
    fx: frontCanvas(root.querySelector<HTMLCanvasElement>(".mstage-front")!, env.W, env.H, canvasRatio(), off, ox, few),
    light: root.querySelector<HTMLCanvasElement>(".mstage-light"),
  };
}

const NO_FX_PUT = () => undefined;

/** The curve that lifts a live card's art under the stage's light (`.mstage-lit`, stage.css): the dark parts most. */
const CardLift = () => (
  <svg className="mstage-defs">
    <filter id="mstage-lift" colorInterpolationFilters="sRGB">
      <feComponentTransfer>
        <feFuncR type="gamma" amplitude={LIFT.amplitude} exponent={LIFT.exponent} />
        <feFuncG type="gamma" amplitude={LIFT.amplitude} exponent={LIFT.exponent} />
        <feFuncB type="gamma" amplitude={LIFT.amplitude} exponent={LIFT.exponent} />
      </feComponentTransfer>
      <feColorMatrix type="saturate" values={String(LIFT.saturate)} />
    </filter>
  </svg>
);

export function MomentStage<D>({
  scene,
  data,
  startedAt,
  short = false,
  hold,
  label,
  overlay = false,
  inline = false,
  lock = true,
  onEnd,
  onTap,
  children,
}: {
  scene: Scene<D>;
  /** What the scene draws (names, cards, totals). A new object draws the pieces again: keep it steady. */
  data: D;
  /** The room's clock at the moment's first frame. */
  startedAt: number;
  short?: boolean;
  hold?: MomentHold | undefined;
  /** What the moment says, read out once. */
  label: string;
  /** Drawn over a live screen that still shows through it. */
  overlay?: boolean;
  /** A part of a page (the result page's rank step), not the whole screen. */
  inline?: boolean;
  /** Hold the page still under it. */
  lock?: boolean;
  /** Its last frame has been drawn. */
  onEnd?: (() => void) | undefined;
  onTap?: (() => void) | undefined;
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  const saver = useBatterySaver();
  /** Only the held pictures. */
  const reduced = still || (saver && scene.stillOnSaver === true);
  const [size, setSize] = useState(() => (typeof window === "undefined" ? { w: 390, h: 844 } : { w: window.innerWidth, h: window.innerHeight }));
  const [flat, setFlat] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const rigHost = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const live = useRef({ startedAt, hold, onEnd });
  live.current = { startedAt, hold, onEnd };

  const W = Math.min(size.w, STAGE_MAX_W);
  const ox = (size.w - W) / 2;
  /** The phone's notch: read off an element as tall as it. */
  const notch = useRef<HTMLElement>(null);
  const [top, setTop] = useState(0);
  const env = useMemo<Env>(() => ({ W, H: size.h, top }), [W, size.h, top]);

  useLayoutEffect(() => {
    const read = () => {
      const box = inline ? root.current?.getBoundingClientRect() : null;
      const w = box ? box.width : window.innerWidth, h = box ? box.height : window.innerHeight;
      setSize((old) => (old.w === w && old.h === h ? old : { w, h }));
      setTop(inline ? 0 : (notch.current?.offsetHeight ?? 0));
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [inline]);

  useLayoutEffect(() => {
    if (!lock || inline) return;
    const both = [document.documentElement, document.body];
    both.forEach((el) => el.classList.add("duel-start-lock"));
    if (!overlay) window.scrollTo(0, 0);
    return () => both.forEach((el) => el.classList.remove("duel-start-lock"));
  }, [lock, overlay, inline]);

  useLayoutEffect(() => {
    const host = rigHost.current;
    const box = root.current;
    if (!host || !box) return;
    const s = scene as unknown as Scene<never>;
    const d = data as never;
    const slow = arcadeReducedLevel() >= 1;
    const rests = saver || slow;
    const length = lengthOf(s, short);
    const holds = holdsOf(s, short);
    const layers = [...box.querySelectorAll<HTMLElement>(".mstage-layer")].map((el) => makeLayer(el, env, ox, still ? "still" : saver, slow));
    const first = layers[0]!;
    let rig = flat ? null : takeRig();
    if (!rig && !flat) setFlat(true);
    if (rig && !reduced) host.append(rig.canvas);
    const screen = { W: env.W, H: env.H, ox, scale: canvasRatio() };
    let cover: Cover | undefined;
    const noteCover = (c: Cover) => (cover = c);
    /** The live screen behind: through a round hole in the dark, or the whole moment fading off it. */
    let holed = "", faded = "";
    const hole = (c: { x: number; y: number; r: number } | null) => {
      if (reduced) return;
      const w = env.W + ox * 2, x = c ? c.x + ox : 0;
      // The hole is drawn as a path (nonzero outside, wound the other way inside), so nothing live is ever clipped.
      const path = !c || c.r < 0.5 ? "none" : `path(evenodd, "M0 0H${w}V${env.H}H0Z M${(x - c.r).toFixed(1)} ${c.y}a${c.r.toFixed(1)} ${c.r.toFixed(1)} 0 1 0 ${(c.r * 2).toFixed(1)} 0a${c.r.toFixed(1)} ${c.r.toFixed(1)} 0 1 0 ${(-c.r * 2).toFixed(1)} 0Z")`;
      if (path !== holed) host.style.clipPath = holed = path;
    };
    const fade = (o: number) => {
      const v = String(Math.round(o * 250) / 250);
      if (!reduced && v !== faded) box.style.opacity = faded = v;
    };

    /** The light, on the graphics chip; or, without one, how dark the still backdrop is. */
    const drawLight = (l: Light, t: number) => {
      if (rig && !rig.draw(l, t, screen, cover)) {
        rig = null;
        setFlat(true);
      }
      if (shade.current) shade.current.style.opacity = String(clamp(1 - l.dim));
    };
    const sceneAt = (layer: Layer, full: number, held: number) => {
      cover = undefined;
      layer.fx.clear();
      return s.tick(env, d, { t: full, put: layer.put, fx: layer.fx, cover: noteCover, hole, fade, held });
    };
    /** The light alone at a time: nothing is moved. */
    const lightAt = (full: number) => s.tick(env, d, { t: full, put: NO_FX_PUT, fx: first.fx, cover: NO_FX_PUT, hole: NO_FX_PUT, fade: NO_FX_PUT, held: 0 });
    const full = (t: number) => (short && s.short ? warp(s.short, t) : t);

    let state = -1;
    let rested = "";
    const drawReduced = (t: number) => {
      const i = stateAt(holds, t);
      const top = layers[i % 2]!, under = layers[(i + 1) % 2]!;
      const empty = s.clear?.includes(i);
      if (i !== state) {
        const paint = (layer: Layer, j: number) => {
          if (s.clear?.includes(j)) return;
          const l = sceneAt(layer, holds[j]![1], 0);
          drawLight({ ...l, haze: 0 }, 0);
          const c = layer.light;
          if (rig && c) {
            c.width = rig.canvas.width;
            c.height = rig.canvas.height;
            c.getContext("2d")!.drawImage(rig.canvas, 0, 0);
          }
        };
        if (i > 0 && state !== i - 1) paint(under, i - 1);
        paint(top, i);
        state = i;
      }
      const k = i === 0 ? 1 : clamp((t - holds[i]![0]) / REDUCED_FADE_MS);
      top.root.style.zIndex = "1";
      under.root.style.zIndex = "0";
      top.root.style.opacity = empty ? "0" : String(k);
      under.root.style.opacity = i === 0 || s.clear?.includes(i - 1) ? "0" : empty ? String(1 - k) : k < 1 ? "1" : "0";
    };
    const draw = () => {
      const { startedAt: from, hold: waits } = live.current;
      const { t, held } = momentTime(stageClock.now(), from, length, waits);
      if (reduced) drawReduced(t);
      else {
        const f = full(t);
        const l = sceneAt(first, f, held);
        if (rests) {
          const c = cover as Cover | undefined;
          const i = stateAt(holds, t);
          const k = i ? clamp((t - holds[i]![0]) / REST_FADE_MS) : 1;
          const key = `${i}|${k}|${c ? `${c.y}|${c.alpha}|${c.light}` : ""}`;
          if (key !== rested) {
            rested = key;
            const at = lightAt(holds[i]![1]);
            drawLight(k < 1 ? lerpLight(lightAt(holds[i - 1]![1]), at, k) : { ...at, haze: 0 }, 0);
          }
        } else drawLight(l, f);
      }
      return t;
    };

    let frame = 0;
    let ended = false;
    const loop = () => {
      const t = draw();
      if (t >= length) {
        // The last frame stays: a title waits on it for its puzzle.
        if (!ended) {
          ended = true;
          live.current.onEnd?.();
        }
        if (stageClock.now === serverNow) return;
      }
      frame = arenaFrame(loop, length + 3_000);
    };
    loop();
    return () => {
      cancelArenaFrame(loop, frame);
      if (rig && rig.canvas.parentNode === host) rig.canvas.remove();
    };
  }, [scene, data, short, env, ox, reduced, still, saver, flat]);

  const layer = (key: number) => (
    <div key={key} className="mstage-layer">
      {reduced && scene.dark ? <div className="mstage-black" /> : null}
      {reduced ? <canvas className="mstage-light" /> : null}
      <div className="mstage-pieces" style={{ left: ox, width: W }}>
        {scene.render(env, data)}
      </div>
      <canvas className="mstage-front" />
    </div>
  );
  return (
    <div
      ref={root}
      className="mstage"
      data-moment={scene.id}
      data-form={short ? "short" : "full"}
      data-motion={still ? "reduced" : saver ? "battery" : "full"}
      data-overlay={overlay ? "" : undefined}
      data-inline={inline ? "" : undefined}
      data-skin-off=""
      role="status"
      aria-label={label}
      onPointerDown={onTap}
    >
      <div aria-hidden="true">
        <i ref={notch} className="mstage-notch" />
        <CardLift />
        {flat && !overlay && !inline ? (
          <>
            <StageBackdrop mode="depth" />
            <div ref={shade} className="mstage-black" />
          </>
        ) : null}
        <div ref={rigHost} className="mstage-rig">{scene.dark ? <div className="mstage-black" /> : null}</div>
        {layer(0)}
        {reduced ? layer(1) : null}
      </div>
      {children}
    </div>
  );
}
