/**
 * Audit tool (rooms and TV, Dec 2026; not a check). Reads one room-run.ts output folder (run.json, server-log.json) and
 * prints, as JSON: the server's phase timeline, each screen's lag behind each phase change, every span over 100 ms
 * where a screen was blank, a spinner, an unknown screen or a frame took over 100 ms, each moment's measured length
 * against its constant, and the buzzer → reveal → score-landed delays.
 *
 *   bun scripts/audit-dec-2026/analyze-run.ts <run dir> [--quiet]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { puzzleInfo, puzzleTimeLimitMs, roomRevealMs } from "../../src/lib/duel/catalogue";
import type { PuzzleData } from "../../src/lib/duel/types";
import { INTRO_MS, NEXT_ROUND_AUTO_MS, STANDINGS_MS } from "../../src/lib/duel/types";
import { DUEL_START_MS, ROUND_TITLE_MS } from "../../src/lib/duel/startPresentation";
import { FINAL_SCORES_IN_MS } from "../../src/lib/duel/roomFlow";
import { winnerRevealMs } from "../../src/lib/fx/showTimings";

const dir = process.argv[2]!;
const run = JSON.parse(readFileSync(join(dir, "run.json"), "utf8"));
const serverLog = JSON.parse(readFileSync(join(dir, "server-log.json"), "utf8")) as {
  t: number;
  table: string;
  type: string;
  status?: string;
  phase?: string;
  round?: number;
  startedAt?: string;
  slot?: number;
  submitted?: number | null;
  score?: number;
}[];
const puzzles = JSON.parse(run.puzzlesFull ?? "[]") as PuzzleData[];
const results = JSON.parse(run.results ?? "[]") as { round: number; slot: number; score: number; ms: number; at: string }[];
const startClick = run.notes.startClick as number;

// The server's phases: one segment per (status, phase, round), with the row's own phase_started_at.
interface Seg {
  key: string;
  phase: string;
  round: number;
  t: number;
  notifyT: number;
  end: number;
}
const segs: Seg[] = [];
for (const e of serverLog) {
  if (e.table !== "duels" || e.t < startClick - 1000) continue;
  const phase = e.status === "finished" ? "finished" : (e.phase ?? "?");
  if (e.status === "waiting") continue;
  const key = `${phase}:${e.round}`;
  if (segs.length && segs[segs.length - 1]!.key === key) continue;
  // A finished row keeps the winner reveal's phase_started_at: its own start is when the server wrote it.
  const started = e.startedAt && phase !== "finished" ? Date.parse(e.startedAt) : e.t;
  segs.push({ key, phase, round: e.round ?? 0, t: started, notifyT: e.t, end: Infinity });
}
for (let i = 0; i < segs.length - 1; i++) segs[i]!.end = segs[i + 1]!.t;

const PHONE: Record<string, string[]> = {
  starting: ["prepare"],
  round_title: ["title"],
  intro: ["intro"],
  puzzle: ["play"],
  reveal: ["reveal:you", "reveal:lanes"],
  result: ["result", "scoresin"],
  standings: ["standings"],
  winner_reveal: ["winner"],
  finished: ["podium"],
  veto: ["format:veto"],
  veto_reveal: ["format:veto", "format:wheel"],
  underdog: ["format:underdog"],
  underdog_reveal: ["format:wheel", "format:underdog"],
  mystery_reveal: ["format:wheel"],
  draft: ["format:draft"],
  draft_reveal: ["format:draft", "format:wheel"],
};
const TVL: Record<string, string[]> = {
  starting: ["tv:prepare"],
  round_title: ["tv:title"],
  intro: ["tv:intro"],
  puzzle: ["tv:live"],
  reveal: ["tv:reveal"],
  result: ["tv:round", "tv:held"],
  standings: ["tv:standings", "tv:held"],
  winner_reveal: ["tv:winner"],
  finished: ["tv:podium"],
  veto: ["tv:live"],
  veto_reveal: ["tv:live"],
  underdog: ["tv:live"],
  underdog_reveal: ["tv:live"],
  mystery_reveal: ["tv:live"],
  draft: ["tv:live"],
  draft_reveal: ["tv:live"],
};
const norm = (l: string) => l.replace(/~$/, "");

const roundCount = Math.max(...segs.map((s) => s.round), 0);
const expectedMs = (s: Seg): number | null => {
  const p = puzzles[s.round - 1];
  if (s.phase === "starting") return DUEL_START_MS;
  if (s.phase === "round_title") return ROUND_TITLE_MS;
  if (s.phase === "intro") return INTRO_MS;
  if (s.phase === "puzzle") return p ? puzzleTimeLimitMs(p) : null;
  if (s.phase === "reveal") return roomRevealMs(p);
  if (s.phase === "result") return s.round >= roundCount ? FINAL_SCORES_IN_MS : NEXT_ROUND_AUTO_MS;
  if (s.phase === "standings") return STANDINGS_MS;
  if (s.phase === "winner_reveal") return winnerRevealMs(run.players, false);
  return null;
};

interface Dev {
  name: string;
  slot: number;
  size: string;
  slow: boolean;
  ev: [number, string][];
  gaps: [number, number, string][];
  score: [number, string | null][];
  sounds: [number, number, number][];
  files: [string, number][];
  cues: [number, string][];
}
const devices: Dev[] = run.devices.map((d: { name: string; slot: number; size: string; slow: boolean; logs: ({ ev: never[]; gaps: never[]; score: never[]; sounds: never[]; files: never[]; cues: never[] } | null)[] }) => {
  const logs = d.logs.filter(Boolean) as { ev: [number, string][]; gaps: [number, number, string][]; score: [number, string | null][]; sounds: [number, number, number][]; files: [string, number][]; cues: [number, string][] }[];
  return {
    name: d.name,
    slot: d.slot,
    size: d.size,
    slow: d.slow,
    ev: logs.flatMap((l) => l.ev).sort((a, b) => a[0] - b[0]),
    gaps: logs.flatMap((l) => l.gaps),
    score: logs.flatMap((l) => l.score),
    sounds: logs.flatMap((l) => l.sounds),
    files: logs.flatMap((l) => l.files),
    cues: logs.flatMap((l) => l.cues),
  };
});

const kind = (d: Dev) => (d.slot === 0 ? "tv" : d.slow ? "slow" : "phone");

/** The label a device showed at time t. */
const at = (d: Dev, t: number) => {
  let cur = "";
  for (const [et, l] of d.ev) {
    if (et > t) break;
    cur = l;
  }
  return cur;
};

// 1. Sync: when each screen first shows each phase.
const sync: { seg: string; t: number; per: Record<string, number | null> }[] = [];
for (const s of segs) {
  const per: Record<string, number | null> = {};
  for (const d of devices) {
    const want = (d.slot === 0 ? TVL : PHONE)[s.phase] ?? [];
    // The phones draw the round title (and Prepare to Duel's end) from the clock, so a screen may arrive early.
    const from = s.t - 2500;
    const hit = d.ev.find(([t, l]) => t >= from && t <= s.end + 15_000 && want.includes(norm(l)));
    per[`${d.name}`] = hit ? hit[0] - s.t : null;
  }
  sync.push({ seg: s.key, t: s.t, per });
}

// 2. Dead spans after Start: blank, spinner, unknown screens; and frames over 100 ms.
const dead: { device: string; kind: string; from: number; ms: number; label: string; during: string }[] = [];
const phaseAt = (t: number) => segs.filter((s) => s.t <= t).pop()?.key ?? "lobby";
for (const d of devices) {
  for (let i = 0; i < d.ev.length; i++) {
    const [t, l] = d.ev[i]!;
    if (t < startClick) continue;
    const next = d.ev[i + 1]?.[0] ?? t;
    const ms = next - t;
    const bad = l === "blank" || l === "spinner" || l === "err" || l.startsWith("other:") || l.startsWith("tv:entry");
    if (bad && ms >= 100) dead.push({ device: d.name, kind: kind(d), from: t - startClick, ms, label: l, during: phaseAt(t) });
  }
  for (const [t, gap, l] of d.gaps) if (t >= startClick && gap >= 100) dead.push({ device: d.name, kind: kind(d), from: t - startClick, ms: gap, label: `frame:${l}`, during: phaseAt(t) });
}

// 3. Moment lengths on each screen, against the constants.
const lengths: { seg: string; expected: number | null; server: number; per: Record<string, number | null> }[] = [];
for (const s of segs) {
  const per: Record<string, number | null> = {};
  for (const d of devices) {
    const want = (d.slot === 0 ? TVL : PHONE)[s.phase] ?? [];
    let first: number | null = null;
    let last: number | null = null;
    for (let i = 0; i < d.ev.length; i++) {
      const [t, l] = d.ev[i]!;
      if (t < s.t - 2500 || t > s.end + 15_000) continue;
      if (want.includes(norm(l))) {
        if (first === null) first = t;
        last = d.ev[i + 1]?.[0] ?? t;
      } else if (first !== null && !want.includes(norm(l))) break;
    }
    per[d.name] = first !== null && last !== null ? last - first : null;
  }
  lengths.push({ seg: s.key, expected: expectedMs(s), server: Number.isFinite(s.end) ? s.end - s.t : -1, per });
}

// 4. The buzzer → the reveal's first frame → the score landed.
const buzz: { round: number; type: string; arcade: boolean; buzzer: number; how: string; per: Record<string, { reveal: number | null; landed: number | null; lanes: number | null }> }[] = [];
for (const s of segs.filter((x) => x.phase === "puzzle")) {
  const p = puzzles[s.round - 1];
  if (!p) continue;
  const clockEnd = s.t + puzzleTimeLimitMs(p);
  const answers = results.filter((r) => r.round === s.round).map((r) => Date.parse(r.at));
  const lastAnswer = answers.length ? Math.max(...answers) : clockEnd;
  const everyoneEarly = answers.length >= run.players && lastAnswer < clockEnd;
  const buzzer = everyoneEarly ? lastAnswer : clockEnd;
  const reveal = segs.find((x) => x.phase === "reveal" && x.round === s.round);
  const per: Record<string, { reveal: number | null; landed: number | null; lanes: number | null }> = {};
  for (const d of devices) {
    if (d.slot === 0) {
      const hit = d.ev.find(([t, l]) => t >= buzzer - 500 && norm(l) === "tv:reveal");
      per[d.name] = { reveal: hit ? hit[0] - buzzer : null, landed: null, lanes: null };
      continue;
    }
    const first = d.ev.find(([t, l]) => t >= buzzer - 2000 && l.startsWith("reveal"));
    const lanes = d.ev.find(([t, l]) => t >= buzzer - 2000 && l === "reveal:lanes");
    let landed: number | null = null;
    if (first && reveal) {
      const end = reveal.end;
      const changes = d.score.filter(([t, v]) => t >= first[0] && t <= end && v !== null);
      if (changes.length) landed = changes[changes.length - 1]![0] - buzzer;
    }
    per[d.name] = { reveal: first ? first[0] - buzzer : null, landed, lanes: lanes ? lanes[0] - buzzer : null };
  }
  buzz.push({ round: s.round, type: p.type, arcade: puzzleInfo(p.type).category === "arcade", buzzer: buzzer - s.t, how: everyoneEarly ? "everyone finished early (last answer)" : "the clock", per });
}

// 5. Sounds: long loops (beds) started on each screen after Start.
const sounds = devices.map((d) => {
  const byLen = new Map<number, string[]>();
  for (const [f, ms] of d.files) byLen.set(ms, [...(byLen.get(ms) ?? []), f]);
  const name = (ms: number) => {
    const c = [...byLen.entries()].filter(([m]) => Math.abs(m - ms) <= 30).flatMap(([, f]) => f);
    return c.length === 1 ? c[0] : c.length ? `${c[0]}|…${c.length}` : `?${ms}ms`;
  };
  const after = d.sounds.filter(([t]) => t >= startClick);
  return {
    device: d.name,
    kind: kind(d),
    started: after.length,
    loops: after.filter(([, , loop]) => loop).map(([t, ms]) => [t - startClick, name(ms)]),
    music: after.filter(([, ms]) => ms > 15_000).map(([t, ms]) => [t - startClick, name(ms)]),
    files: [...new Set(after.map(([, ms]) => name(ms)))].slice(0, 60),
  };
});

const out = {
  tag: run.tag,
  players: run.players,
  tv: run.tv,
  roundOrder: run.notes.roundOrder,
  notes: run.notes,
  segs: segs.map((s) => ({ key: s.key, start: s.t - startClick, notifyLag: s.notifyT - s.t, ms: Number.isFinite(s.end) ? s.end - s.t : null, expected: expectedMs(s) })),
  sync,
  dead: dead.sort((a, b) => b.ms - a.ms),
  lengths,
  buzz,
  sounds,
};
writeFileSync(join(dir, "analysis.json"), JSON.stringify(out, null, 1));
if (!process.argv.includes("--quiet")) console.log(JSON.stringify(out, null, 1).slice(0, 20000));
