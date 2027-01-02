/**
 * Rooms, from the lobby to the final board and a rematch, on real pages with things going wrong: two or three phones a room,
 * the rest scripted players on the room's own server functions (as scripts/room-playthrough does). Every screen a phone shows
 * is written down with when it came, what the database said at that moment, and its words; scores are compared after.
 */
import { mergePuzzle } from "../../src/lib/duel/secrets";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PuzzleData } from "../../src/lib/duel/types";
import { ANON_KEY, callServerFn, installServerFnPlugin, SERVICE_KEY, userToken } from "../server-fn-harness";
import { planFor } from "../room-playthrough/answers";
import { pageSampler } from "../room-playthrough/sampler";
import { db, sleep, stage, type Any, type Hunt, type Pace, type Phone } from "./kit";
import { playByHand } from "./play";

let fns: Record<string, unknown> | null = null;
export async function call(fn: string, data: unknown, user: string): Promise<Any> {
  if (!fns) {
    process.env["SUPABASE_URL"] = (stage as Any)["restUrl"];
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    fns = { ...(await import("../../src/lib/duel/duel.functions")), ...(await import("../../src/lib/tv/tv.functions")) } as Record<string, unknown>;
  }
  return callServerFn<Any>(fns[fn] as never, data as never, userToken(user));
}

type Trouble = "reload" | "offline" | "hide" | "rotate" | "back" | "second tab" | "close" | "leave" | "blip" | "slow" | "leave by the game menu";
export interface Night {
  picks: string[];
  rounds: number;
  scoring: "placings" | "total";
  phones: { name: string; size?: [number, number]; reduced?: boolean; trouble?: Record<number, Trouble>; storage?: Record<string, string>; plays?: "hands" | "answers" | "never" }[];
  bots: number;
  tv?: boolean;
  /** Games after the first: the host taps Play again; in the last of them the host leaves in round 1. */
  again?: { rounds: number; hostLeaves?: boolean };
}
interface Room { status: string; phase: string; round: number; stamp: number; game: number; order: string[] }

export async function night(h: Hunt, pace: Pace, plan: Night): Promise<void> {
  const sql = await db();
  let id = "", code = "";
  let room: Room = { status: "", phase: "", round: 0, stamp: 0, game: 0, order: [] };
  let over = false;
  const poll = async () => {
    while (!over) {
      if (id) {
        const [r] = await sql`SELECT status::text, phase::text, current_round, coalesce(phase_started_at, round_started_at) AS stamp, coalesce(jsonb_array_length(tournament_history), 0) AS game, round_order FROM public.duels WHERE id = ${id}`;
        if (r) {
          const next: Room = { status: r["status"], phase: r["phase"] ?? "", round: r["current_round"], stamp: r["stamp"] ? +new Date(r["stamp"]) : 0, game: r["game"], order: r["round_order"] ?? [] };
          if (`${next.game}${next.status}${next.round}${next.phase}` !== `${room.game}${room.status}${room.round}${room.phase}`) {
            h.write({ room: `${next.status} r${next.round} ${next.phase}`, game: next.game, type: next.order[next.round - 1] });
            h.say(`-- game ${next.game + 1} ${next.status} r${next.round} ${next.phase} ${next.order[next.round - 1] ?? ""}`);
          }
          room = next;
        }
      }
      await sleep(150);
    }
  };
  void poll();
  const puzzles = new Map<string, PuzzleData>();
  const puzzleOf = async (round: number) => {
    const key = `${room.game}:${round}`;
    if (!puzzles.has(key)) {
      const [d] = await sql`SELECT puzzles_public, puzzles_private FROM public.duel_secrets WHERE duel_id = ${id}`;
      puzzles.set(key, mergePuzzle(d!["puzzles_public"][round - 1], d!["puzzles_private"][round - 1]) as PuzzleData);
    }
    return puzzles.get(key)!;
  };
  const since = () => (Date.now() - room.stamp) / 1000;
  const waitFor = async (what: string, test: () => boolean | Promise<boolean>, ms: number) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await test()) return true;
    h.fault("room", "never came", `${what} (waited ${Math.round(ms / 1000)} s)`, { room: { ...room, order: room.order[room.round - 1] } });
    return false;
  };

  /* ---------------------------------------------------------------- what each phone shows, as it changes */
  const follow = async (p: Phone) => {
    await p.page.exposeFunction("__rpReport", (line: string) => {
      const now = JSON.parse(line) as Any;
      const was = last.get(p.who) ?? {};
      last.set(p.who, now);
      if (now["screen"] === was["screen"] && now["stage"] === was["stage"] && now["round"] === was["round"]) return;
      h.write({ who: p.who, screen: now["screen"], stage: now["stage"], round: now["round"], score: now["score"], db: `g${room.game + 1} r${room.round} ${room.phase} +${since().toFixed(1)}` });
      const label = `${now["screen"]}${now["stage"] ? `-${now["stage"]}` : ""}`;
      void p.shot(label);
      for (const ms of [900, 3200]) setTimeout(() => {
        if (over || last.get(p.who)?.["screen"] !== now["screen"]) return;
        void p.shot(`${label}-${ms}`);
        void p.text().then((text) => h.write({ who: p.who, words: now["screen"], game: room.game, round: room.round, phase: room.phase, text: text.slice(0, 1800) }));
      }, ms);
    }).catch(() => undefined);
    await p.context.addInitScript(pageSampler).catch(() => undefined);
    await p.page.addInitScript(pageSampler);
  };
  const last = new Map<string, Any>();

  /* ---------------------------------------------------------------- the room */
  const phones: Phone[] = [];
  const users = new Map<string, string>();
  const seat = async (name: string) => (await sql`SELECT user_id::text AS u FROM public.duel_players WHERE duel_id = ${id} AND display_name = ${name}`)[0]?.["u"] as string | undefined;
  for (const [i, one] of plan.phones.entries()) {
    const p = await h.phone(one.name, { pace, ...(one.size ? { size: one.size } : {}), ...(one.reduced ? { reduced: true } : {}), ...(one.storage ? { storage: one.storage } : {}) });
    await follow(p);
    phones.push(p);
    if (i === 0) {
      await p.go("/rooms", "#name");
      await sleep(1200);
      await p.page.fill("#name", one.name);
      await p.tap("Create a room", { quiet: true });
      if (!(await p.page.waitForURL(/\/duel\//, { timeout: 40_000 }).then(() => true, () => false))) return h.fault(p.who, "never came", "the new room");
      code = p.page.url().split("/duel/")[1]!.slice(0, 4);
      id = (await sql`SELECT id::text FROM public.duels WHERE room_code = ${code} ORDER BY created_at DESC LIMIT 1`)[0]!["id"];
      await p.see("[data-lobby-grid]", 30_000, "the lobby");
    } else if (i === 1) {
      // By the code, typed on the Rooms page.
      await p.go("/rooms", "#name");
      await sleep(1200);
      await p.page.fill("#name", one.name);
      await p.page.locator("input[aria-label*=ode]").first().fill(code).catch((e) => h.fault(p.who, "could not tap", `the room code box ${String(e).slice(0, 90)}`));
      await sleep(600);
      if (!/\/duel\//.test(p.page.url())) await p.tap(/^join a room/i, { quiet: true, may: true });
      await p.see("[data-lobby-grid]", 30_000, "the lobby");
    } else {
      await p.go(`/duel/${code}`, "#link-name");
      await sleep(1200);
      await p.page.fill("#link-name", one.name);
      await p.tap(/join room/i, { quiet: true });
      await p.see("[data-lobby-grid]", 30_000, "the lobby");
    }
    await waitFor(`${one.name}'s seat`, async () => !!(await seat(one.name)), 15_000);
    users.set(one.name, (await seat(one.name)) ?? "");
  }
  const host = plan.phones[0]!.name;
  const names = ["Fay", "Gus", "Hana", "Idris", "Jo", "Kemi", "Lou", "Mo", "Nell", "Otis", "Pia", "Quin", "Bartholomew-Jam", "Sol"].slice(0, plan.bots);
  const bots = names.map((name) => ({ name, user: crypto.randomUUID() }));
  if (bots.length) await sql`INSERT INTO auth.users ${sql(bots.map((b) => ({ id: b.user })))}`;
  for (const b of bots) { const out = await call("joinRoomFn", { roomCode: code, displayName: b.name, via: "code" }, b.user); if (!out["ok"]) h.say(`${b.name}: ${JSON.stringify(out).slice(0, 120)}`); }
  await call("setRoomSettingsFn", { roomId: id, picks: plan.picks, rounds: plan.rounds, scoring: plan.scoring }, users.get(host)!);
  if (plan.tv) {
    const tv = await call("tvCodeFn", { roomId: id }, users.get(host)!);
    const p = await h.phone("tv", { pace: "full", size: [1280, 720], desktop: true });
    await follow(p);
    await p.go(`/tv?code=${tv["code"]}`);
  }
  await sleep(3000);
  for (const p of phones) await p.shot("lobby-full");
  const lobby = await Promise.all(phones.map((p) => p.text()));
  for (const [i, t] of lobby.entries()) for (const one of [...plan.phones, ...bots]) if (!t.includes(one.name)) h.fault(phones[i]!.who, "players differ", `${one.name} is not in this phone's lobby`, { text: t.slice(0, 400) });

  /* ---------------------------------------------------------------- the scripted players */
  const gone = new Set<string>();
  const bot = async (b: { name: string; user: string }, n: number) => {
    let did = "", when = 0, beat = 0, adv = 0;
    while (!over) {
      await sleep(260 + n * 7);
      if (gone.has(b.name)) return;
      const now = Date.now();
      try {
        if (now - beat > 4000) { beat = now; await call("heartbeatFn", { roomId: id }, b.user); }
        if (room.status !== "in_progress") continue;
        if (now - adv > 3500 && !["starting", "round_title", "winner_reveal"].includes(room.phase)) { adv = now; void call("advancePhaseFn", { roomId: id }, b.user).catch(() => undefined); }
        const key = `${room.game}:${room.round}:${room.phase}`;
        if (did.slice(1) !== key) { did = `w${key}`; when = now + (room.phase === "puzzle" ? Math.min(25_000, puzzleTimeLimitMs(await puzzleOf(room.round)) * (0.15 + ((n * 37) % 60) / 100)) : 1500 + ((n * 997) % 3500)); }
        if (did[0] !== "w" || now < when || n % 7 === 6) continue;
        did = `d${key}`;
        const round = room.round;
        if (room.phase === "intro") await call("readyUpFn", { roomId: id, roundNumber: round }, b.user);
        else if (room.phase === "result" || room.phase === "standings") await call("continueFn", { roomId: id, roundNumber: round, phase: room.phase }, b.user);
        else if (room.phase === "puzzle") {
          const puzzle = await puzzleOf(round);
          const out = await call("submitAnswerFn", { roomId: id, roundNumber: round, answer: planFor(puzzle, n).answer, msRemaining: Math.max(0, puzzleTimeLimitMs(puzzle) - (Date.now() - room.stamp)) }, b.user);
          if (!out?.["ok"]) h.write({ bot: b.name, round, refused: JSON.stringify(out).slice(0, 160) });
        }
      } catch (e) { h.write({ bot: b.name, error: String(e).slice(0, 200), phase: room.phase }); }
    }
  };
  bots.forEach((b, i) => void bot(b, i + 1));

  /* ---------------------------------------------------------------- the phones' hands */
  const away = new Set<string>();
  const hands = async (i: number) => {
    const one = plan.phones[i]!;
    let p = phones[i]!;
    let did = "";
    const suffered = new Set<number>();
    while (!over) {
      await sleep(300);
      if (gone.has(one.name)) return;
      const key = `${room.game}:${room.round}:${room.phase}`;
      if (room.status !== "in_progress") continue;
      const trouble = room.game === 0 ? one.trouble?.[room.round] : undefined;
      if (trouble && room.phase === "puzzle" && since() > 5 && !suffered.has(room.round)) {
        suffered.add(room.round);
        h.write({ who: one.name, trouble, round: room.round });
        h.say(`${one.name}: ${trouble}`);
        away.add(one.name);
        if (trouble === "reload") { await p.page.reload({ waitUntil: "commit" }).catch(() => undefined); await p.strip("reloaded", [300, 1500, 4000, 7000]); }
        if (trouble === "offline" || trouble === "blip") { await p.offline(true); await p.strip("no-signal", trouble === "blip" ? [1500] : [1500, 6000, 14_000]); await sleep(trouble === "blip" ? 1500 : 1000); await p.offline(false); await p.strip("signal-back", [800, 3000, 7000]); }
        if (trouble === "hide") { await p.hide(true); await sleep(15_000); await p.hide(false); await p.strip("unhidden", [300, 2000]); }
        if (trouble === "rotate") { const v = p.page.viewportSize()!; await p.page.setViewportSize({ width: v.height, height: v.width }); await p.strip("sideways", [500, 2500]); await p.page.setViewportSize(v); await p.strip("upright", [500, 1800]); }
        if (trouble === "back") { await p.page.goBack({ waitUntil: "commit", timeout: 8000 }).catch(() => undefined); await p.strip("went-back", [500, 2500]); h.write({ who: one.name, afterBack: p.page.url(), text: (await p.text()).slice(0, 300) }); if (!p.page.url().includes(`/duel/${code}`)) { await p.page.goForward({ waitUntil: "commit", timeout: 8000 }).catch(() => undefined); await p.strip("went-forward", [800, 3500]); } }
        if (trouble === "second tab") {
          const t = await h.phone(`${one.name}-tab2`, { pace, context: p.context });
          await follow(t);
          await t.go(`/duel/${code}`);
          await t.strip("second-tab", [1500, 5000, 9000]);
          await p.shot("first-tab-while-second");
          h.write({ who: t.who, secondTab: (await t.text()).slice(0, 400), firstTab: (await p.text()).slice(0, 400) });
          await t.page.close();
          await p.strip("second-tab-closed", [1000, 4000]);
        }
        if (trouble === "close") {
          await p.page.close();
          await sleep(20_000);
          const q = await h.phone(one.name, { pace, context: p.context });
          phones[i] = p = q;
          await follow(q);
          await q.go(`/duel/${code}`);
          await q.strip("returned", [1500, 4000, 8000]);
        }
        if (trouble === "leave by the game menu") {
          await p.tap("button[aria-label='Game menu']", { quiet: true });
          await sleep(500); await p.shot("game-menu");
          await p.tap("[data-game-menu-leave]", { quiet: true });
          await sleep(500); await p.shot("leave-sure");
          h.write({ who: one.name, asked: (await p.text()).slice(-300) });
          await p.tap(/^leave$/i, { quiet: true });
          await p.strip("left", [800, 3000]);
          const [seat] = await sql`SELECT status::text AS s, player_slot AS slot FROM public.duel_players WHERE duel_id = ${id} AND display_name = ${one.name}`;
          const [now] = await sql`SELECT status::text AS s, disbanded_at FROM public.duels WHERE id = ${id}`;
          const rows = await sql`SELECT score FROM public.round_results WHERE duel_id = ${id} AND round_number = ${room.round} AND player_slot = ${seat["slot"]}`;
          h.write({ who: one.name, left: seat["s"], room: now, scored: rows.map((r: Any) => r["score"]), url: p.page.url(), text: (await p.text()).slice(0, 300) });
          if (seat["s"] !== "left") h.fault(one.name, "could not leave", "Leave in the game's menu did not take the player out");
          if (now["s"] !== "in_progress" || now["disbanded_at"]) h.fault(one.name, "game stopped", "the others' game ended as one player left");
          gone.add(one.name);
        }
        if (trouble === "leave") {
          await p.tap(/room menu|more|options|menu/i, { may: true, ms: 3000, quiet: true });
          await sleep(500);
          await p.shot("leave-menu");
          await p.tap(/^leave/i, { may: true, ms: 3000, quiet: true });
          await sleep(600);
          await p.shot("leave-sure");
          await p.tap(/^(leave|yes)/i, { may: true, ms: 2500, quiet: true });
          await p.strip("left", [800, 3000]);
          const left = (await sql`SELECT status::text AS s FROM public.duel_players WHERE duel_id = ${id} AND display_name = ${one.name}`)[0]?.["s"];
          h.write({ who: one.name, left, text: (await p.text()).slice(0, 300), url: p.page.url() });
          if (left === "active") h.fault(one.name, "could not leave", "Leave did not take the player out of the room");
          gone.add(one.name);
        }
        away.delete(one.name);
        continue;
      }
      if (did === key) continue;
      const screen = last.get(p.who)?.["screen"];
      if (room.phase === "intro" && since() > 1.6 + i * 0.6 && screen === "intro") { if (await p.tap(/ready|i.m in|let.s go/i, { may: true, ms: 1500, quiet: true })) did = key; }
      else if ((room.phase === "result" || room.phase === "standings") && since() > 5 + i) { if (await p.tap(/^continue/i, { may: true, ms: 1000, quiet: true })) did = key; }
      else if (room.phase === "puzzle" && screen === "game") {
        if (one.plays === "never") { did = key; continue; }
        const r = room.round, g = room.game;
        await playByHand(p, trouble && !suffered.has(r) ? Math.max(500, (5.2 - since()) * 1000) : 9000, r * 7 + i);
        if (trouble && !suffered.has(r)) continue;
        if (room.round !== r || room.game !== g || room.phase !== "puzzle") continue;
        did = key;
        if (one.plays !== "hands") {
          const { answer } = planFor(await puzzleOf(r), i + 2);
          h.write({ who: one.name, submits: r, ok: await p.page.evaluate((a) => (window as any).__rp?.submit(a) as boolean, answer).catch((e) => String(e).slice(0, 100)) });
        } else void (async () => { while (!over && room.round === r && room.game === g && room.phase === "puzzle") if ((await playByHand(p, 5000, r * 11 + i)) !== "game") break; })();
      }
    }
  };
  const start = async () => {
    const g = room.game;
    await phones[0]!.tap(/^start game/i, { quiet: true, ms: 15_000 });
    await waitFor("the game starts", () => room.status === "in_progress" && room.game === g, 20_000);
  };
  plan.phones.forEach((_, i) => void hands(i));

  const finish = async (rounds: number) => {
    const ok = await waitFor("the end of the game", () => room.status === "finished", (210 * rounds + 40) * 1000);
    await sleep(14_000);
    const results = await sql`SELECT p.display_name AS name, r.round_number AS round, r.score, r.player_slot AS slot FROM public.round_results r JOIN public.duel_players p ON p.duel_id = r.duel_id AND p.player_slot = r.player_slot WHERE r.duel_id = ${id} ORDER BY 2, 4`;
    const players = await sql`SELECT to_jsonb(p) AS p FROM public.duel_players p WHERE duel_id = ${id} ORDER BY player_slot`;
    h.write({ stored: results.map((r: Any) => `${r["round"]}:${r["name"]}:${r["score"]}`), players: players.map((x: Any) => ({ name: x["p"].display_name, status: x["p"].status, slot: x["p"].player_slot })), game: room.game });
    for (const p of phones) {
      if (gone.has(p.who)) continue;
      const html = await p.page.evaluate(() => Array.from(document.querySelectorAll("[data-podium], .rsx, [data-results-head]")).map((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ")).join(" || ")).catch(() => "");
      h.write({ who: p.who, final: html.slice(0, 1600), text: (await p.text()).slice(0, 1600) });
      await p.shot("final");
      await p.page.evaluate(() => { for (const el of [document.scrollingElement, ...Array.from(document.querySelectorAll("*"))]) if (el && el.scrollHeight > el.clientHeight + 40) el.scrollTop = 99999; }).catch(() => undefined);
      await sleep(400);
      await p.shot("final-down");
    }
    return ok;
  };
  await start();
  await finish(plan.rounds);
  if (plan.again) {
    const before = room.game;
    await phones[0]!.tap(/play again|rematch/i, { quiet: true });
    await sleep(2500);
    for (const p of phones) await p.shot("after-play-again");
    if (plan.phones.length + bots.length === 2) await phones[1]!.tap(/^accept/i, { may: true, ms: 8000, quiet: true });
    await waitFor("the rematch", () => room.status === "waiting" || room.game > before, 20_000);
    await sleep(3000);
    for (const p of phones) { await p.shot("second-lobby"); h.write({ who: p.who, secondLobby: (await p.text()).slice(0, 400), on: p.page.url() }); }
    if (room.status === "waiting") {
      await call("setRoomSettingsFn", { roomId: id, picks: plan.picks, rounds: plan.again.rounds, scoring: plan.scoring }, users.get(host)!).catch(() => undefined);
      await sleep(1500);
      await start();
    }
    if (plan.again.hostLeaves) {
      await waitFor("the rematch's first round", () => room.phase === "puzzle", 60_000);
      await sleep(4000);
      gone.add(host);
      h.say("the host leaves");
      const p = phones[0]!;
      await p.page.close();
      await call("leaveRoomFn", { roomId: id }, users.get(host)!);
    }
    await finish(plan.again.rounds);
  }
  for (const p of phones) if (!p.page.isClosed()) await p.dump();
  over = true;
  await sleep(600);
}

const small: [number, number] = [375, 667];
/** Two phones on puzzles: refresh, no signal, the app in the background, turned on its side, Back, a second tab; then a rematch. */
export const two = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["word", "number", "speed", "attention", "pattern", "logic"], rounds: 6, scoring: "placings", bots: 0, phones: [{ name: "Ann", size: small }, { name: "Ben", trouble: { 1: "reload", 2: "offline", 3: "hide", 4: "rotate", 5: "back", 6: "second tab" } }], again: { rounds: 3 } });
/** Four on arcade games with the TV: closes the tab and returns; then the host leaves the second game. */
export const four = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["retro", "sports", "cards", "action", "strategy"], rounds: 6, scoring: "total", bots: 1, tv: true, phones: [{ name: "Ann", plays: "hands" }, { name: "Ben", size: small, trouble: { 1: "close", 3: "offline", 4: "hide", 5: "reload" } }, { name: "Cy", plays: "never", size: [360, 640] }], again: { rounds: 3, hostLeaves: true } });
export const eight = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["action", "strategy", "cards", "word", "number", "attention"], rounds: 6, scoring: "placings", bots: 5, phones: [{ name: "Ann", size: small }, { name: "Ben", trouble: { 1: "blip", 2: "rotate", 4: "leave" } }, { name: "Cy", reduced: true, trouble: { 3: "reload" } }], again: { rounds: 3, hostLeaves: true } });
export const sixteen = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["word", "number", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"], rounds: 6, scoring: "placings", bots: 14, tv: true, phones: [{ name: "Ann" }, { name: "Ben", size: small, trouble: { 2: "close", 4: "back" } }] });
/** Three on arcade games: the host leaves by the game's menu in the middle of round 2, and the other two play on to the end. */
export const leaver = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["retro", "action", "sports"], rounds: 4, scoring: "total", bots: 0, phones: [{ name: "Ann", plays: "hands", trouble: { 2: "leave by the game menu" } }, { name: "Ben", size: small, plays: "hands" }, { name: "Cy", plays: "hands" }] });
/** Two on two arcade games, for the final board with its play of the game. */
export const finale = (h: Hunt, pace: Pace) => night(h, pace, { picks: ["retro", "action"], rounds: 3, scoring: "total", bots: 0, phones: [{ name: "Ann", plays: "hands", size: small }, { name: "Ben", plays: "hands" }] });
