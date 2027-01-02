/** Builds one game's guide from its spec and its recordings (lib.ts). Everything a player would trip on is refused here. */
import { existsSync, readFileSync } from "node:fs";

import { dealtSignature } from "../../src/lib/duel/dealSignature";
import type { StagedClip, StagedTouch } from "../../src/lib/demo/staged";
import type { PuzzleType } from "../../src/lib/duel/types";
import { usesArcadeClock } from "../../src/lib/duel/catalogue";
import { guideMs, GUIDE_MAX_MS, TITLE_MAX, WORDS_MAX, type Guide, type GuideBox, type GuideMark, type GuidePart, type GuideStep } from "../../src/lib/guides/types";
import { SCORE_ROW } from "../../src/components/moments/scoreRowParts.data";
import { fixturePath, type StagedFixture } from "../staged-demos/lib";
import type { GuideSpec, Look, PartSpec } from "./lib";

export const OWN_DIR = "scripts/fixtures/guides";
export const specPath = (type: string) => `scripts/guides/games/${type}.ts`;
type Recorded = StagedFixture & { notes?: Record<string, unknown> };
/** The height of a band of the play region: about what a 375 by 667 phone's picture shows at full width. */
const BAND = 420;
/** A run may go this far on between two parts and still be carried forward in place (GuideFilm.tsx FORWARD_TICKS). */
const FORWARD_TICKS = 420;
const TICK = 1000 / 60;

/** The board a clip that has none of its own starts from (bake.ts). */
export interface Baked {
  state: string;
  at: number;
  used: { words: number; moves: number };
}
export interface Piece {
  /** Which clip of which recording, from where in it. */
  key: string;
  clip: StagedClip;
}
export class NeedsBake extends Error {
  constructor(readonly chains: { pieces: Piece[]; log: Guide["log"]; puzzle: Guide["puzzle"] }[]) {
    super("needs a bake");
  }
}

const PUZZLE_HOW: Record<string, string> = { Finish: "part of it for a part-done puzzle", Speed: "the sooner you finish, the more" };

export function readRecording(path: string, type: string): Recorded | null {
  if (!existsSync(path)) return null;
  const got = JSON.parse(readFileSync(path, "utf8")) as Recorded;
  if (got.stamps !== dealtSignature(type)) throw new Error(`${path} was recorded on ${got.stamps}, the game deals ${dealtSignature(type)}: record it again`);
  return got;
}

/** The touches of a stretch of a clip, a finger already down shown from its first frame. */
function touchesIn(touches: readonly StagedTouch[], from: number, to: number): StagedTouch[] {
  const before = touches.filter((t) => t[1] < from).at(-1);
  const on = before && before[0] !== 2 ? [[0, 0, before[2], before[3]] as StagedTouch] : [];
  return [...on, ...touches.filter((t) => t[1] >= from && t[1] <= to).map(([k, t, x, y]): StagedTouch => [k, Math.round((t - from) * 10) / 10, x, y])];
}

export function buildGuide(type: PuzzleType, spec: GuideSpec, baked: Map<string, Baked>, loose = false): Guide {
  const demo = readRecording(fixturePath(type), type);
  const own = readRecording(`${OWN_DIR}/${type}.json`, type);
  const main = demo ?? own;
  if (!main) throw new Error(`${type}: no recording`);
  const engine = Boolean(main.log.runs);
  const wrong = (what: string): never => {
    throw new Error(`${type}: ${what}`);
  };
  if (demo && own) {
    if (JSON.stringify(demo.puzzle) !== JSON.stringify(own.puzzle)) wrong("its two recordings are of different examples");
    for (const key of ["w", "h"] as const) if (demo.log[key] !== own.log[key]) wrong("its two recordings are of different play screens");
  }
  const notes = own?.notes ?? {};
  const { w, h } = main.log;
  const boxOf = (on: GuideBox | string): GuideBox => {
    const box = typeof on === "string" ? notes[on] : on;
    if (!Array.isArray(box) || box.length !== 4) return wrong(`no box called ${String(on)}`);
    return box as GuideBox;
  };
  const lookOf = (on: Look): GuideBox => (on === "top" ? [0, 0, w, BAND] : on === "low" ? [0, h - BAND, w, BAND] : on === "mid" ? [0, (h - BAND) / 2, w, BAND] : on === "all" ? [0, 0, w, h] : boxOf(on));

  const runs: string[] = [];
  const runAt = new Map<string, number>();
  const clips: StagedClip[] = [];
  /** Where each built clip sits in its recording: for joins. */
  const where: { rec: Recorded; index: number; run: number; from: number; to: number; whole: boolean }[] = [];
  const chains = new Map<string, { rec: Recorded; head: number; cuts: { index: number; from: number }[] }>();

  const find = (caption: string): { rec: Recorded; index: number } => {
    const [name, nth = "1"] = caption.split("#") as [string, string?];
    for (const rec of [own, demo]) {
      const at = rec?.log.clips.flatMap((c, i) => (c.caption === name ? [i] : [])) ?? [];
      if (at.length) return { rec: rec!, index: at[Number(nth) - 1] ?? wrong(`no clip "${caption}"`) };
    }
    return wrong(`no clip "${caption}": it has ${[own, demo].flatMap((r) => r?.log.clips.map((c) => c.caption) ?? []).join(" | ")}`);
  };
  const runOf = (rec: Recorded, run: number): number => {
    const key = `${rec === own ? "own" : "demo"}${run}`;
    if (!runAt.has(key)) runAt.set(key, runs.push(rec.log.runs![run]!) - 1);
    return runAt.get(key)!;
  };

  const partOf = (p: PartSpec): { part: GuidePart; from: number } => {
    let clip: StagedClip;
    let from = 0;
    if ("ticks" in p) {
      if (!engine) wrong("only an arcade game's run has ticks");
      const rec = (p.src === "demo" ? demo : (p.src === "guide" ? own : (own ?? demo))) ?? wrong("no such recording");
      const run = p.run ?? 0;
      const [a, b] = p.ticks;
      const last = Number(rec.log.runs![run]!.split("|")[3]);
      if (b > last + 240) wrong(`run ${run} ends on tick ${last}`);
      const ms = Math.round((b - a) * TICK);
      const both = (pick: (c: StagedClip) => readonly StagedTouch[] | undefined) =>
        rec.log.clips.filter((c) => (c.run ?? 0) === run && c.from! < b && c.from! + c.ms / TICK > a).sort((x, y) => x.from! - y.from!).flatMap((c) => {
          const shift = (c.from! - a) * TICK;
          return touchesIn(pick(c) ?? [], Math.max(0, -shift), ms - shift).map(([k, t, x, y]): StagedTouch => [k, Math.round((t + Math.max(0, shift)) * 10) / 10, x, y]);
        });
      const second = both((c) => c.second);
      clip = { caption: "", ms, touches: both((c) => c.touches), ...(second.length ? { second } : {}), run: runOf(rec, run), from: a };
      where.push({ rec, index: -1, run: clip.run!, from: a, to: a + Math.round((Math.min(p.to ?? ms, ms)) / TICK), whole: false });
    } else {
      const { rec, index } = find(p.clip);
      const src = rec.log.clips[index]!;
      from = p.from ?? 0;
      const to = Math.min(p.to ?? src.ms, src.ms);
      if (from >= to) wrong(`"${p.clip}" is ${src.ms} ms long`);
      const { caption: _c, on, lights, ...rest } = src;
      void on;
      clip = { ...rest, caption: "", ms: src.ms - from, touches: from ? touchesIn(src.touches, from, src.ms) : src.touches };
      if (src.second && from) clip.second = touchesIn(src.second, from, src.ms);
      void lights;
      if (engine) {
        clip.run = runOf(rec, src.run ?? 0);
        clip.from = src.from! + Math.round(from / TICK);
        where.push({ rec, index, run: clip.run, from: clip.from, to: src.from! + Math.round(to / TICK), whole: to === src.ms });
      } else {
        // A puzzle's clip that goes on from another, or a piece of one, has no board of its own: it is played up to once and kept.
        if (on || from) {
          const got = baked.get(`${rec === own ? "own" : "demo"}:${index}:${from}`);
          let head = index;
          while (rec.log.clips[head]!.on) head--;
          const chain = `${rec === own ? "own" : "demo"}:${head}`;
          if (!chains.has(chain)) chains.set(chain, { rec, head, cuts: [] });
          chains.get(chain)!.cuts.push({ index, from });
          if (got) {
            delete clip.pre;
            delete clip.state;
            clip.at = Math.round(got.at);
            if (got.state === "{}") clip.pre = before(rec, head, index, from);
            else clip.state = got.state;
            if (from && clip.moves) clip.moves = clip.moves.slice(got.used.moves);
          }
        }
        where.push({ rec, index, run: -1, from, to, whole: to === src.ms });
      }
    }
    // A board kept by another recording has its times on that one's clock; the guide has one clock, the main recording's.
    const kept = where.at(-1)!.rec.log.epoch ?? 0;
    const by = (main.log.epoch ?? 0) - kept;
    if (clip.state && by) clip.state = clip.state.replace(/\d{13}/g, (ms) => (Math.abs(Number(ms) - kept) < 86_400_000 ? String(Number(ms) + by) : ms));
    const at = (ms: number) => ms - from;
    const end = Math.min(("to" in p && p.to !== undefined ? p.to : Infinity) - from, clip.ms);
    const part: GuidePart = { clip: clips.push(clip) - 1 };
    if (end < clip.ms) part.to = Math.round(end);
    for (const [t] of p.holds ?? []) if (at(t) < 0 || at(t) >= end) wrong(`a hold at ${t} is outside its clip`);
    if (p.holds && !engine && usesArcadeClock(type)) wrong("its board runs on the clock: it cannot be held");
    if (p.holds) part.holds = p.holds.map(([t, ms]) => [at(t), ms]);
    if (p.rate) part.rate = p.rate.map(([t, r]) => [at(t), r]);
    const cam = p.cam ?? (engine ? "all" : main.log.crop ? ([main.log.crop.x, main.log.crop.y, main.log.crop.w, main.log.crop.h] as GuideBox) : "all");
    part.cam = Array.isArray(cam) && typeof cam[0] === "object" ? (cam as { at: number; on: Look; ms?: number }[]).map((c) => ({ ...c, at: at(c.at), on: lookOf(c.on) })) : [{ at: 0, on: lookOf(cam as Look) }];
    if (p.tail) part.tail = p.tail;
    if (p.fresh) part.fresh = true;
    if (p.marks)
      part.marks = p.marks.map((m): GuideMark => {
        const way = m.kind === "way" ? ((typeof m.on === "string" ? notes[m.on] : undefined) ?? wrong(`no way called ${String(m.on)}`)) : undefined;
        if (way) return { ...m, at: at(m.at), ms: m.ms ?? p.holds?.find(([t]) => t === m.at)?.[1] ?? 1500, on: [], way: way as [number, number][] };
        const on = (Array.isArray(m.on) && typeof m.on[0] !== "number" ? m.on : [m.on]) as (GuideBox | string)[];
        const hold = p.holds?.find(([t]) => t === m.at);
        return { ...m, at: at(m.at), ms: m.ms ?? hold?.[1] ?? Math.max(600, end - at(m.at)), on: on.map(boxOf) };
      });
    return { part, from };
  };

  /** Every touch of a round up to a moment of it: for a stage that keeps no inputs. */
  const before = (rec: Recorded, head: number, index: number, from: number): NonNullable<StagedClip["pre"]> => {
    const out: NonNullable<StagedClip["pre"]> = [...(rec.log.clips[head]!.pre ?? [])];
    for (let i = head; i <= index; i++) for (const [k, t, x, y] of rec.log.clips[i]!.touches) if (i < index || t < from) out.push([k, x, y]);
    return out;
  };

  const steps = spec.steps.map((s): GuideStep => {
    const play = s.play ? (Array.isArray(s.play) ? s.play : [s.play]) : [];
    if ((s.kind === "score") !== (play.length === 0)) wrong(`step "${s.title}": only the score step shows no clip`);
    if (s.title.length > TITLE_MAX) wrong(`"${s.title}" is ${s.title.length} characters (${TITLE_MAX} at most)`);
    if (s.words.length > WORDS_MAX) wrong(`"${s.words}" is ${s.words.length} characters (${WORDS_MAX} at most)`);
    if (/…|\.\.\.|—/.test(s.title + s.words)) wrong(`"${s.title}": no ellipsis, no dash`);
    if (/'/.test(s.title + s.words)) wrong(`"${s.title}": a curly apostrophe`);
    const parts = play.map((p) => {
      const last = where.at(-1);
      const { part } = partOf(p);
      const now = where.at(-1)!;
      if (last && !p.cut && last.rec === now.rec && !("ticks" in p && p.cut))
        if (engine ? last.run === now.run && now.from >= last.to && now.from - last.to <= FORWARD_TICKS : (last.whole && now.index === last.index + 1 && now.from === 0 && now.rec.log.clips[now.index]!.on) || (last.index === now.index && now.from === last.to)) part.join = engine ? "run" : "on";
      return part;
    });
    return { kind: s.kind, title: s.title, words: s.words, parts, ...(s.still ? { still: s.still } : {}) };
  });

  const missing = [...chains.values()].filter((c) => c.cuts.some((cut) => !baked.has(`${c.rec === own ? "own" : "demo"}:${cut.index}:${cut.from}`)));
  if (missing.length)
    throw new NeedsBake(
      missing.map(({ rec, head, cuts }) => {
        const pieces: Piece[] = [];
        for (let i = head; i <= Math.max(...cuts.map((c) => c.index)); i++) {
          const src = rec.log.clips[i]!;
          const at = [0, ...new Set(cuts.filter((c) => c.index === i && c.from > 0).map((c) => c.from))].sort((a, b) => a - b);
          for (const [n, from] of at.entries()) {
            const to = at[n + 1] ?? src.ms;
            const clip: StagedClip = { ...src, caption: "", ms: to - from, touches: src.touches.filter((t) => t[1] >= from && (t[1] < to || n === at.length - 1)).map(([k, t, x, y]): StagedTouch => [k, t - from, x, y]) };
            if (i > head || from) clip.on = 1;
            pieces.push({ key: `${rec === own ? "own" : "demo"}:${i}:${from}`, clip });
          }
        }
        return { pieces, log: { ...rec.log, clips: pieces.map((p) => p.clip) }, puzzle: rec.puzzle };
      }),
    );

  // The score, from the row the intro has always had.
  const row = SCORE_ROW[type];
  if (!loose && (!row || Boolean(row.more) !== Boolean(spec.rows))) wrong(spec.rows ? "its score row is whole: no rows by hand" : "its score row is not whole: name the parts it leaves out (`rows`, lib.ts)");
  const winners = new Set(Array.isArray(spec.master) ? spec.master : [spec.master]);
  const score = loose ? [] : [...row!.parts, ...(spec.rows ?? []).map((r) => ({ label: r.name, amount: r.points }))].map((p) => {
    const how = spec.score?.[p.label] ?? spec.rows?.find((r) => r.name === p.label)?.how ?? (engine ? undefined : PUZZLE_HOW[p.label]);
    if (!how) return wrong(`say what "${p.label}" (${p.amount}) pays for`);
    if (how.length > 62) wrong(`"${how}" is ${how.length} characters (62 at most)`);
    return { points: p.amount ?? 0, name: p.label, how, ...(winners.has(p.label) ? { master: true as const } : {}) };
  });
  if (!loose) for (const name of [...winners, ...Object.keys(spec.score ?? {})]) if (!score.some((r) => r.name === name)) wrong(`no score part "${name}": it has ${score.map((r) => r.name).join(", ")}`);

  const sum = score.reduce((t, r) => t + r.points, 0);
  if (!loose && sum !== 200) wrong(`its score parts come to ${sum}, not 200`);
  const kinds = steps.map((s) => s.kind);
  if (!loose && (kinds[0] !== "goal" || kinds.at(-1) !== "master" || !kinds.includes("score") || steps.length < 3 || steps.length > 5)) wrong(`its steps are ${kinds.join(", ")}`);
  const { w: lw, h: lh, shell, frame, crop, epoch } = main.log;
  const guide: Guide = {
    guide: 1,
    puzzle: main.puzzle,
    log: { staged: 1, w: lw, h: lh, shell, clips, ...(engine ? { runs } : {}), ...(epoch !== undefined ? { epoch } : {}), ...(crop ? { crop } : {}), ...(frame ? { frame } : {}) },
    steps,
    score,
  };
  const ms = guideMs(guide);
  if (!loose && ms > GUIDE_MAX_MS) wrong(`it takes ${(ms / 1000).toFixed(1)} s (${GUIDE_MAX_MS / 1000} at most, so a room sees it whole): ${steps.map((s) => s.title).join(" | ")}`);
  return guide;
}
