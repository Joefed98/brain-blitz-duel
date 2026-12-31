/**
 * The browser half of the rig: finds the running stage, plays its real sim over a real input log, holds it at a tick, lets a scene
 * set the pieces out (edit), stand things in the 3D world (three) and draw on the play area (art), and photographs that.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { clearMoment, type G, makeG } from "./kit";

export interface Three { T: typeof T; scene: T.Scene; camera: T.PerspectiveCamera; group: T.Group; canvas: HTMLCanvasElement; /** The game's own objects by a test on them. */ find(f: (o: T.Object3D) => boolean): T.Object3D[] }
export interface Scene {
  id: string;
  /** The clip's length in seconds; stills are taken at these seconds of it. */
  secs: number;
  stills: number[];
  /** The sim tick on screen at second t (a real run of the game: the win proof on this deal unless `log` says otherwise). */
  tick(t: number): number;
  /** Earlier ticks drawn first, for a camera or trail that needs a run-up. */
  settle?: number;
  /** Sets the held state's own pieces out (positions, counts); the game's own renderer then draws them. */
  edit?(state: any, t: number): void;
  /** Adds to the game's 3D world, under the game's own lights. The group is empty at the start of every frame. */
  three?(k: Three, t: number): void;
  /** Wraps the renderer's own drawing functions, "<file>.<function>" (server.ts): call `orig(...args)` to draw it, or don't to hide it. */
  hooks?: Record<string, (orig: (...a: any[]) => any, args: any[], t: number) => any>;
  /** Draws on the play area, over the game (CSS px of the 390 × 844 screen). */
  art?(g: G, t: number): void;
}

const w = window as any;
let refs: { state: { current: any }; game: any } | null = null;
let init: any = null, current: Scene | null = null, at = 0, snaps = new Map<number, any>();
let canvas: HTMLCanvasElement | null = null;
const group = new T.Group();
let lastCamera: { camera: T.PerspectiveCamera; canvas: HTMLCanvasElement } | null = null;

function find() {
  for (const c of document.querySelectorAll<any>("[data-game-stage] canvas, canvas.puzzle-board")) {
    const key = Object.keys(c).find((k) => k.startsWith("__reactFiber$"));
    let state: any = null, game: any = null;
    for (let f = key ? c[key] : null; f; f = f.return) {
      if (!game && f.memoizedProps?.game?.step) game = f.memoizedProps.game;
      for (let m = f.memoizedState; m && typeof m === "object" && "next" in m; m = m.next) {
        const v = m.memoizedState?.current;
        if (!state && v && typeof v === "object" && typeof v.tick === "number") state = m.memoizedState;
        const memo = Array.isArray(m.memoizedState) ? m.memoizedState[0] : null;
        if (!game && memo && typeof memo === "object" && typeof memo.step === "function" && typeof memo.init === "function") game = memo;
      }
      if (state && game) return { state, game };
    }
    if (state) return { state, game };
  }
  return null;
}

w.__mech = {
  hold: true,
  ready: () => !!(refs = find()),
  hasGame: () => !!refs?.game,
  start() {
    w.__mech.hold = true;
    init = structuredClone(refs!.state.current);
    canvas = document.createElement("canvas");
    const r = window.devicePixelRatio;
    canvas.width = innerWidth * r;
    canvas.height = innerHeight * r;
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none";
    document.body.append(canvas);
    return { tick: init.tick, keys: Object.keys(init) };
  },
  /** Plays the sim from its start over a log and keeps the states at these ticks. */
  play(log: { events?: any[]; taps?: number[] }, ticks: number[]) {
    snaps = new Map();
    const want = new Set(ticks), last = Math.max(...ticks), g = refs!.game;
    let s = structuredClone(init);
    if (want.has(s.tick)) snaps.set(s.tick, structuredClone(s));
    const taps = new Set(log.taps ?? []), events = new Map((log.events ?? []).map((e) => [e.t, e]));
    let end = 0;
    for (let i = s.tick + 1; i <= last && !g.isOver(s); i++) {
      s = g.step(s, log.taps ? taps.has(i) : (events.get(i) ?? null));
      end = i;
      if (want.has(i)) snaps.set(i, structuredClone(s));
    }
    for (const t of ticks) if (!snaps.has(t)) snaps.set(t, structuredClone(s));
    return end;
  },
  give(rows: [number, any][]) { snaps = new Map(rows); },
  state: () => refs!.state.current,
  async scene(url: string, id: string) {
    const m = await import(/* @vite-ignore */ url);
    await m.ready?.(id);
    current = (m.default as Scene[]).find((s) => s.id === id) ?? null;
    if (!current) throw new Error(`no scene ${id}`);
    clearMoment();
    const hooks = current.hooks ?? {};
    w.__mechHooks = Object.assign({ ...(w.__setupHooks ?? {}) }, Object.fromEntries(Object.entries(hooks).map(([k, f]) => [k, (o: any, a: any[]) => f(o, a, at)])));
    return { secs: current.secs, stills: current.stills, settle: current.settle ?? 0 };
  },
  async scenes(url: string) { return ((await import(/* @vite-ignore */ url)).default as Scene[]).map((s) => s.id); },
  tickAt: (t: number) => Math.max(0, Math.round(current!.tick(t))),
  place(t: number, tick: number) {
    at = t;
    const s = structuredClone(snaps.get(tick));
    current?.edit?.(s, t);
    refs!.state.current = s;
  },
  three(k: any) {
    lastCamera = k;
    if (!current?.three) return void group.clear();
    group.traverse((o: any) => o !== group && !o.userData.keep && (o.geometry?.dispose?.(), o.material?.dispose?.()));
    group.clear();
    if (group.parent !== k.scene) k.scene.add(group);
    current.three({ T, scene: k.scene, camera: k.camera, canvas: k.canvas, group, find: (f) => { const out: T.Object3D[] = []; k.scene.traverse((o: T.Object3D) => f(o) && o !== group && out.push(o)); return out; } }, at);
    group.updateMatrixWorld(true);
  },
  art() {
    // The header's figure: the points this distance is worth (the bar itself shows a live run's, and there is none here).
    const h = (w.__scoreEl ??= [...document.querySelectorAll<HTMLElement>("header *, [class*=header] *")].find((e) => !e.children.length && e.textContent!.trim() === "0")); if (h && w.__rig.score !== undefined) h.textContent = String(w.__rig.score);
    const c = canvas!.getContext("2d")!, r = window.devicePixelRatio;
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, innerWidth, innerHeight);
    if (!current?.art) return;
    c.save();
    c.beginPath();
    c.rect(0, 52, innerWidth, innerHeight - 52);
    c.clip();
    current.art(makeG(c, lastCamera, at, refs!.state.current), at);
    c.restore();
  },
};
