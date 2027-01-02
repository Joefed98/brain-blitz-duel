import { CU, CURL_AIM, type CurlingState } from "@/lib/arcade/curling"; import type { CurlAim } from "@/lib/arcade/curling.renderer";
import { CurlGuideMaker, curl9AidsFor, type CurlGuide } from "@/lib/arcade/curlingGuide"; import { curlChampSheet, curlCounting, curlOpenerSheet } from "@/lib/live/games/curlchamp/view"; import { curlAt, run } from "./play";
const MINE = 1, aids9 = curl9AidsFor("normal");
const liveSheet = (id: string, t: number) => { const s = curlAt(id, t); return s.openedAt ? s.play.table.sheet : s.opener.sheets[run(id).me]!; };
const turnOf = (id: string, t: number) => { const s = curlAt(id, t); return s.openedAt ? s.play.turn : run(id).me; };
/** The match as Practice's own state: the reds first, then mine, and the frost the stone in hand will cross. */
function sheet9(id: string, t: number): CurlingState & { rivalTurn?: boolean } {
  const s = curlAt(id, t), me = run(id).me, raw = liveSheet(id, t); if (!s.openedAt) { const o = curlOpenerSheet(s.opener, me); return order(o, raw, false, !!o.over); }
  const sh = curlChampSheet(s.play.table, me, s.play.turn, 3); return order(sh, raw, s.play.turn !== me, curlCounting(s.play.table));
}
function order(s: CurlingState, raw: CurlingState, rivalTurn: boolean, count: boolean): CurlingState & { rivalTurn?: boolean } {
  const ix = s.x.map((_, i) => i), go = [...ix.filter((i) => s.team[i] !== MINE_TEAM), ...ix.filter((i) => s.team[i] === MINE_TEAM)], reds = go.filter((i) => s.team[i] !== MINE_TEAM).length, pick = (a: readonly number[]) => go.map((i) => a[i] ?? 0);
  const k = raw.phase === 1 ? raw.active : raw.x.length, mine = go.length - reds;
  return { ...s, x: pick(s.x), y: pick(s.y), vx: pick(s.vx), vy: pick(s.vy), team: pick(s.team), live: pick(s.live), curl: pick(s.curl), theirs: reds, thrown: mine, active: s.active < 0 ? -1 : go.indexOf(s.active), frost: Array(8).fill((raw.frost ?? [])[k] ?? []) as never, rivalTurn, tick: s.tick + 2000, restTick: count ? s.tick + 2000 : s.tick, hitTick: s.hitTick + 2000, redPlan: count ? ([[0, mine]] as never) : [], redNext: count ? 1 : 0 };
}
const MINE_TEAM = MINE === 1 ? curlOpenerSheet({ winner: null, sheets: [{ x: [0], phase: 0 }] } as never, 0).team[0]! : 0;
/** The throw in hand at t, or the one running: when it began, what was called, and where it came to rest. */
function throwAt(id: string, t: number) {
  const step = 1 / 60; let a = t; while (a > 0 && liveSheet(id, a).phase !== CURL_AIM) a -= step; let b = Math.max(t, a) ; while (b < t + 14 && !liveSheet(id, b).held) b += step; const held = liveSheet(id, b).held; if (!held) return null;
  let r = b; while (r < b + 16 && liveSheet(id, r).phase !== CURL_AIM) r += step; const before = liveSheet(id, r - step * 2), i = before.x.length - 1, [, , c, sx] = held;
  return { aimAt: a, startX: sx!, turn: c! & 1, ghost: { x: before.x[i]! / CU, y: before.y[i]! / CU }, live: !!before.live[i] };
}
export function guideAt(id: string, t: number, push: number | null, ghost?: { x: number; y: number }): { s: CurlingState; aim: CurlAim } {
  const s = sheet9(id, t), th = throwAt(id, t); const none = { s, aim: null as never }; if (!th || s.over) return none;
  const maker = new CurlGuideMaker(aids9), hold = { ghost: ghost ?? { x: Math.max(-120, Math.min(120, Math.round(th.ghost.x))), y: Math.max(-150, Math.min(150, Math.round(th.ghost.y))) }, startX: th.startX, turn: th.turn, pushPx: push, nudge: 0 }, first = s.phase === CURL_AIM ? null : maker.make(sheet9(id, th.aimAt), { ...hold, pushPx: null }); void first;
  let g: CurlGuide; if ((s as never as { rivalTurn: boolean }).rivalTurn) g = { say: "", sub: "", tone: "red", lit: -1, strike: false, ghost: hold.ghost, call: { broomX: 0, weight: 316 }, look: null, push: null, frost: 0 }; else g = maker.make(s, hold);
  return { s, aim: { broomX: g.call.broomX, broomY: 0, turn: th.turn, startX: th.startX, swipe: null, path: null, keyWeight: null, guide: g, aids9 } as never };
}

for (const id of ["k-win","k-loss"]) for (let i=20*3;i<156*3;i++){ const t=i/3; const sh=liveSheet(id,t); if(sh.phase!==1||turnOf(id,t)!==0) continue; const g=(guideAt(id,t,null).aim as any)?.guide; if (/weep|Good|frost/i.test(g?.say)) console.log(id,t.toFixed(1),g.say,"|",g.sub,sh.sweep); }
for (const e of run("c-win").logs[0]!) if (e[1]===1) console.log("cue",(e[0]!/60).toFixed(1),e[4]);
