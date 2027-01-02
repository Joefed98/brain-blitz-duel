/**
 * The server's side of a room's show channel (docs/live/server-plan.md section 13). It has no rules of its own about what a TV
 * may see: the app builds the view, this asks for it when there is a reason to, and nothing live goes to the TV unless the
 * last view allows it. No Cloudflare code, no timers and nothing stored: whatever it forgets, it asks for again.
 *
 * The caller sends what the methods return, asks the app while `wants(now)` says so (one ask at a time) and gives the answer
 * to `answered`, wakes it at `nextWake` and sends what it had `held`.
 */
import { openToken } from "../crowd/protocol";
import type { TV_DUE_FOLLOW_MS, TV_DUE_POLL_MS } from "@/lib/tv/tv";
import { HeldRuns } from "./heldRuns";
import type { SHOW_ENDED, SHOW_FAR_MAX, SHOW_PIECE_CHARS, SHOW_PING, SHOW_PONG, SHOW_REFUSED, SHOW_REPLACED, SHOW_SILENT_MS, ShowAnswer, ShowClientMessage, ShowMoment, ShowRace, ShowServerMessage } from "./protocol";

/**
 * The screens' own values (protocol.ts), said again so that the Worker takes nothing from the app's side. Their types are the
 * values themselves, so the two can't come apart.
 */
export const PING: typeof SHOW_PING = "p";
export const PONG: typeof SHOW_PONG = "q";
export const SILENT_MS: typeof SHOW_SILENT_MS = 25_000;
const FAR_MAX: typeof SHOW_FAR_MAX = 1_000;
export const REFUSED: typeof SHOW_REFUSED = 4401;
const PIECE_CHARS: typeof SHOW_PIECE_CHARS = 3_600;
export const ENDED: typeof SHOW_ENDED = 4410;
export const REPLACED: typeof SHOW_REPLACED = 4000;

/** Two asks are never closer than this. */
export const SHOW_ASK_GAP_MS = 200;
/** With nothing to say it moved: with phones here to say so, and with none. */
export const SHOW_ASK_IDLE_MS = 30_000;
export const SHOW_ASK_ALONE_MS = 3_000;
/** Only the players changed, or one phone keeps saying the room moved. */
export const SHOW_ASK_SOFT_MS = 1_000;
/** The app didn't answer; and after this many times the TV is let go, to ask for itself. */
export const SHOW_ASK_AGAIN_MS = 2_000;
export const SHOW_ASK_FAILS = 3;
/** After the phase was due. */
const DUE_MS: typeof TV_DUE_POLL_MS = 150;
const FOLLOW_MS: typeof TV_DUE_FOLLOW_MS = 700;
/** Scores go to the TV at most this often; a player's moments and reactions, at most this often each. */
export const SHOW_LIVE_MS = 500;
const MOMENT_GAP_MS = 10_000;
const REACT_GAP_MS = 900;
/** The view allows nothing live once it is this old, or this long after its phase was due to end. */
const VIEW_GOOD_MS = SHOW_ASK_IDLE_MS + 5_000;
const PHASE_OVER_MS = 1_500;
/** How old a reaction's receipt may be. */
const RECEIPT_MS = 10_000;
/** A phone sends about two a second at most. */
const RATE = 20;

export interface ShowTicket {
  kind: "show";
  room: string;
  role: "tv" | "phone";
  /** A phone's player; 0 for a TV. */
  slot: number;
  /** The TV's code, which the app checks again at every ask. */
  code: string;
  /** A phone's player, as the app's answers name who holds each seat. */
  who?: string;
  exp: number;
}

export interface ShowReceipt {
  kind: "react";
  room: string;
  slot: number;
  code: string;
  at: number;
}

/** To one connection (its id), to every TV, or to every phone. */
export type ShowOut = { to: string | "tvs" | "phones"; msg: ShowServerMessage };

export interface ShowScreen {
  id: string;
  role: "tv" | "phone";
  slot: number;
  code: string;
  who?: string;
  sound: boolean;
}

const whole = (v: unknown, low: number, high: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= low && v <= high;

export async function verifyShowTicket(token: string, room: string, secret: string, now: number): Promise<ShowTicket | null> {
  const t = (await openToken(token, secret)) as Partial<ShowTicket> | null;
  const ok = t?.kind === "show" && t.room === room && typeof t.code === "string" && whole(t.exp, now + 1, 8.64e15) && (t.role === "tv" ? t.slot === 0 : t.role === "phone" && whole(t.slot, 1, 16));
  return ok ? (t as ShowTicket) : null;
}

const round = (r: unknown): { r?: number } => (whole(r, 0, 1_000) ? { r } : {});

/** The longest run there is, in ticks and in inputs, with room to spare; and the furthest along any course. */
const RUN_MOST = 50_000;
const PLACE_MOST = 2 ** 40;
const figures = (v: unknown, also: RegExp): v is string => typeof v === "string" && v.length <= PIECE_CHARS && also.test(v);

/** A client's message, strictly. Null: not one. */
export function readShowClient(raw: unknown): ShowClientMessage | null {
  if (typeof raw !== "string" || raw.length > 4_000) return null;
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw) as typeof b;
  } catch {
    return null;
  }
  if (!b || typeof b !== "object" || b["v"] !== 1) return null;
  switch (b["m"]) {
    case "hello":
      return typeof b["ticket"] === "string" ? { v: 1, m: "hello", ticket: b["ticket"], sound: b["sound"] === true } : null;
    case "sound":
      return { v: 1, m: "sound", on: b["on"] === true };
    case "moved":
      return typeof b["at"] === "string" && whole(b["r"], 0, 1_000) ? { v: 1, m: "moved", at: b["at"].slice(0, 60), r: b["r"], f: b["f"] === true, ...(b["who"] === true ? { who: true } : {}) } : null;
    case "live":
      if (!whole(b["sc"], 0, 1_000_000) || (b["rk"] !== undefined && !whole(b["rk"], 0, 1_000_000)) || (b["mo"] !== undefined && b["mo"] !== "m3" && b["mo"] !== "m4")) return null;
      return { v: 1, m: "live", sc: b["sc"], ...(b["rk"] !== undefined ? { rk: b["rk"] as number } : {}), ...(b["mo"] ? { mo: b["mo"] as ShowMoment } : {}), ...round(b["r"]) };
    case "far":
      return whole(b["pr"], 0, FAR_MAX) ? { v: 1, m: "far", pr: b["pr"], ...round(b["r"]) } : null;
    case "pic": {
      const { r, n, tk, at, e, p } = b;
      const good = whole(r, 0, 1_000) && whole(n, 0, RUN_MOST) && whole(tk, 0, RUN_MOST) && (at === undefined || whole(at, 0, PLACE_MOST)) && (e === undefined ? figures(p, /^[\d,]*$/) : p === undefined && figures(e, /^[\d:,-]*$/));
      return good ? { v: 1, m: "pic", r, n, tk, ...(at === undefined ? {} : { at }), ...(e === undefined ? { p: p as string } : { e: e as string }) } : null;
    }
    case "react":
      return typeof b["ok"] === "string" ? { v: 1, m: "react", ok: b["ok"] } : null;
    default:
      return null;
  }
}

export class ShowHost {
  private readonly screens = new Map<string, ShowScreen & { at: number; count: number; movedAt: number }>();
  private last: ShowAnswer | null = null;
  /** The last view as sent, its own clock left out, so an unchanged one isn't sent again. */
  private sent = "";
  private askedAt = -Infinity;
  private fails = 0;
  /** Something may have changed since the last ask: ask at once, or soon. */
  private moved: "now" | "soon" | null = null;
  /** When the phase is due, on this clock, and whether the one follow-up has been made. */
  private due: number | null = null;
  private followed = false;
  private readonly scores = new Map<number, [number, number?]>();
  /** How far through the puzzle, by player: apart from the scores, since a round has one or the other. */
  private readonly far = new Map<number, number>();
  private readonly runs = new HeldRuns();
  private liveAt = -Infinity;
  private raced: { gi: number | undefined; round: number; tick: number } | null = null;
  /** When the app last answered, and the code it is being asked about. */
  private toldAt = -Infinity;
  private about: string | null = null;
  /** The TVs whose own code the app has vouched for since they came, and codes to ask about again now that another works. */
  private readonly shown = new Set<string>();
  private readonly doubted = new Set<string>();
  private readonly momentAt = new Map<number, number>();
  private readonly reactAt = new Map<number, number>();

  /** `present`: the connections that outlived the last host (Cloudflare put an idle object to sleep and woke it). */
  constructor(private readonly o: { room: string; secret: string; present?: readonly ShowScreen[] }) {
    for (const s of o.present ?? []) this.put(s);
    this.moved = "now";
  }

  private put(s: ShowScreen): void {
    this.screens.set(s.id, { ...s, at: 0, count: 0, movedAt: -Infinity });
  }

  /** The app has stopped answering: the caller closes the TVs, which then ask for themselves until it is back. */
  get stuck(): boolean {
    return this.fails >= SHOW_ASK_FAILS;
  }

  private tvs(): ShowScreen[] {
    return [...this.screens.values()].filter((s) => s.role === "tv");
  }

  private view() {
    const answer = this.last?.answer;
    return answer?.ok ? answer : null;
  }

  /** The TVs that may be shown anything, or be counted as here. */
  private trusted(): ShowScreen[] {
    return this.tvs().filter((s) => this.shown.has(s.id));
  }

  private toTvs(msg: ShowServerMessage): ShowOut[] {
    const some = this.trusted();
    return some.length === this.tvs().length ? [{ to: "tvs", msg }] : some.map((s) => ({ to: s.id, msg }));
  }

  /** Whether live things may go to the TV now: the last view says so, it isn't old, and its phase isn't over. */
  private lit(now: number): boolean {
    return !!this.last?.lit && now - this.toldAt < VIEW_GOOD_MS && (this.due === null || now < this.due + PHASE_OVER_MS);
  }

  private tvMessage(): ShowServerMessage {
    const tvs = this.trusted();
    return { v: 1, m: "tv", on: tvs.length > 0, sound: tvs.some((t) => t.sound) };
  }

  /** What the app is asked with: the code of a TV it hasn't vouched for, else one in doubt, else the newest's. Null without a TV. */
  asking(): { code: string; sound: boolean } | null {
    const tvs = this.tvs();
    const next = tvs.find((t) => !this.shown.has(t.id)) ?? tvs.find((t) => this.doubted.has(t.code)) ?? tvs.at(-1);
    return next ? { code: next.code, sound: tvs.some((t) => t.code === next.code && t.sound) } : null;
  }

  /** Whether a phone's ticket is for the player who holds that seat now. Unknown until the app has said who does. */
  seated(s: Pick<ShowScreen, "role" | "slot" | "who">): boolean {
    const seats = this.last?.seats;
    return s.role === "tv" || !seats || seats[s.slot] === s.who;
  }

  join(screen: ShowScreen): ShowOut[] {
    this.put(screen);
    if (screen.role === "phone") return [{ to: screen.id, msg: this.tvMessage() }];
    // Nothing until the app has said what this TV's code opens now, however lately another was told.
    this.moved = "now";
    return [];
  }

  /** Whether a TV's sound is on, for its connection to remember; null for a connection that isn't one. */
  soundOf(id: string): boolean | null {
    return this.screens.get(id)?.sound ?? null;
  }

  leave(id: string): ShowOut[] {
    const gone = this.screens.get(id);
    this.screens.delete(id);
    this.shown.delete(id);
    return gone?.role === "tv" ? [{ to: "phones", msg: this.tvMessage() }] : [];
  }

  async receive(id: string, raw: unknown, now: number): Promise<ShowOut[] | "flood"> {
    const s = this.screens.get(id);
    if (!s) return [];
    if (now - s.at >= 1_000) Object.assign(s, { at: now, count: 0 });
    if (++s.count > RATE) return "flood";
    const msg = readShowClient(raw);
    if (!msg) return [];
    if (s.role === "tv") {
      if (msg.m !== "sound" || msg.on === s.sound) return [];
      s.sound = msg.on;
      // The app keeps the TV's sound for phones that aren't on the channel.
      this.moved ??= "soon";
      return [{ to: "phones", msg: this.tvMessage() }];
    }
    const view = this.view();
    const player = view?.players.find((p) => p.slot === s.slot);
    if (msg.m === "moved") {
      // Every phone says it; the first makes the ask, and by the time the last does the view is already there.
      const known = view && player && !msg.who && `${view.status}:${view.phase}` === msg.at && view.round === msg.r && player.finished === msg.f;
      if (known) return [];
      const often = now - s.movedAt < SHOW_ASK_SOFT_MS;
      s.movedAt = now;
      if (!msg.who && !often) this.moved = "now";
      else this.moved ??= "soon";
      return [];
    }
    if (!view || !player || !this.trusted().length || !this.seated(s)) return [];
    if ((msg.m === "far" || msg.m === "live" || msg.m === "pic") && msg.r !== undefined && msg.r !== view.round) return [];
    if (msg.m === "react") return this.react(msg.ok, s.slot, now);
    if (msg.m === "far") return this.progress(msg.pr, s.slot, now);
    if (msg.m === "pic") {
      // Only in a round the app says may be pictured, and from somebody still playing it.
      if (!view.show?.pics || !this.lit(now) || view.phase !== "puzzle" || player.finished) return [];
      const { v: _v, m: _m, r: _r, ...piece } = msg;
      this.runs.take(s.slot, piece);
      return this.pictures(now);
    }
    // On one field the match itself says how it stands (`race`), so what a phone says of its own score isn't needed.
    if (msg.m !== "live" || !this.lit(now) || this.last!.crowd !== null || !view.live || player.finished || msg.sc > view.live.scoreMax) return [];
    this.scores.set(s.slot, msg.rk === undefined ? [msg.sc] : [msg.sc, Math.min(msg.rk, view.live.scoreMax)]);
    const out: ShowOut[] = [];
    if (msg.mo && now - (this.momentAt.get(s.slot) ?? -Infinity) >= MOMENT_GAP_MS) {
      this.momentAt.set(s.slot, now);
      out.push(...this.toTvs({ v: 1, m: "moment", id: `m${s.slot}:${now}`, slot: s.slot, mo: msg.mo }));
    }
    return [...out, ...this.held(now)];
  }

  /** A round with no live scores, that may be looked on at: a puzzle. The TV is told how far each is, never what they have. */
  private progress(pr: number, slot: number, now: number): ShowOut[] {
    const view = this.view()!;
    if (!this.lit(now) || view.phase !== "puzzle" || view.live || view.players.find((p) => p.slot === slot)?.finished) return [];
    this.far.set(slot, pr);
    return this.held(now);
  }

  /**
   * What was held back so as not to say too much at once. A player's last score, or how far they are, may never be followed by
   * another, so it can't wait for the next; and none of it is said once the round may no longer be watched.
   */
  held(now: number): ShowOut[] {
    if ((!this.far.size && !this.scores.size) || now - this.liveAt < SHOW_LIVE_MS) return [];
    const scores = [...this.scores].map(([slot, [sc, rk]]): [number, number, number?] => (rk === undefined ? [slot, sc] : [slot, sc, rk]));
    const far = [...this.far];
    this.scores.clear();
    this.far.clear();
    if (!this.lit(now)) return [];
    this.liveAt = now;
    return [...(scores.length ? this.toTvs({ v: 1, m: "live", s: scores }) : []), ...(far.length ? this.toTvs({ v: 1, m: "far", s: far }) : [])];
  }

  /** What of the runs may be seen now. */
  private pictures(now: number): ShowOut[] {
    const view = this.view();
    if (!view?.show?.pics || !this.lit(now) || view.phase !== "puzzle") return [];
    const s = this.runs.released(view.show.pics.by, view.players.filter((p) => !p.finished));
    return s.length ? this.toTvs({ v: 1, m: "pics", r: view.round, s }) : [];
  }

  /** The app has already checked the reaction: its code, the player's mute, whether they may react now. This checks the receipt. */
  private async react(receipt: string, slot: number, now: number): Promise<ShowOut[]> {
    const r = (await openToken(receipt, this.o.secret)) as Partial<ShowReceipt> | null;
    const good = r?.kind === "react" && r.room === this.o.room && r.slot === slot && typeof r.code === "string" && whole(r.at, now - RECEIPT_MS, now + RECEIPT_MS);
    // Each receipt is good once: a later one must be newer.
    if (!good || r.at! - (this.reactAt.get(slot) ?? -Infinity) < REACT_GAP_MS) return [];
    this.reactAt.set(slot, r.at!);
    return this.toTvs({ v: 1, m: "react", id: `r${slot}:${r.at}`, slot, code: r.code! });
  }

  /** How the room's match stands, from the match object. Kept off the TV unless the view says this very round may be watched. */
  race(race: ShowRace, now = this.toldAt): ShowOut[] {
    const view = this.view();
    if (!view || !this.lit(now) || view.phase !== "puzzle" || view.round !== race.round || !this.trusted().length) return [];
    if (race.gi !== undefined && this.last!.gi !== undefined && race.gi !== this.last!.gi) return [];
    // The match's calls may land in another order than it made them.
    const { gi, round: of, tick = 0 } = race;
    if (this.raced && this.raced.gi === gi && this.raced.round === of && tick < this.raced.tick) return [];
    this.raced = { gi, round: of, tick };
    return this.toTvs({ v: 1, m: "race", ...race });
  }

  /** When the app should next be asked; null without a TV. */
  private askAt(): number | null {
    if (!this.tvs().length) return null;
    const soonest = this.askedAt + SHOW_ASK_GAP_MS;
    if (this.fails) return this.askedAt + SHOW_ASK_AGAIN_MS;
    if (this.moved) return this.moved === "now" ? soonest : this.askedAt + SHOW_ASK_SOFT_MS;
    const idle = this.askedAt + (this.screens.size > this.tvs().length ? SHOW_ASK_IDLE_MS : SHOW_ASK_ALONE_MS);
    if (this.due === null) return idle;
    // Asked before it was due; or since, once, and the room hadn't moved: once more, then the usual wait.
    if (this.askedAt < this.due + DUE_MS) return Math.min(idle, Math.max(soonest, this.due + DUE_MS));
    return this.followed ? idle : Math.min(idle, this.askedAt + FOLLOW_MS);
  }

  wants(now: number): boolean {
    const at = this.askAt();
    return at !== null && at <= now;
  }

  /** Call as the ask is sent, so that whatever moves meanwhile is asked about again. */
  asked(now: number): void {
    if (this.due !== null && this.askedAt >= this.due + DUE_MS && !this.moved) this.followed = true;
    this.askedAt = now;
    this.moved = null;
    this.about = this.asking()?.code ?? null;
  }

  /** The app's answer, or null when it gave none. */
  answered(answer: ShowAnswer | null, now: number): ShowOut[] {
    this.fails = answer ? 0 : this.fails + 1;
    if (!answer) {
      // Forgotten, so that a TV coming back isn't told an old view is the room.
      if (this.stuck) this.forget();
      return [];
    }
    const { about } = this;
    const theirs = this.tvs().filter((s) => about === null || s.code === about);
    if (about !== null) this.doubted.delete(about);
    if (!answer.answer.ok) {
      // This code's own TVs go. Another code's stay, and the view with them when it is theirs.
      const others = this.tvs().length > theirs.length;
      for (const s of theirs) this.shown.delete(s.id);
      if (!this.trusted().length) this.forget();
      if (others) this.moved = "now";
      const { reason } = answer.answer;
      return theirs.map((s) => ({ to: s.id, msg: { v: 1, m: "end", reason } }));
    }
    const known = this.trusted();
    // A room has one code at a time, so once a new one works, whatever worked before is asked about again.
    if (about !== null && known.length && !known.some((s) => s.code === about)) for (const s of known) this.doubted.add(s.code);
    const came = theirs.filter((s) => !this.shown.has(s.id));
    this.toldAt = now;
    const view = answer.answer;
    const before = this.view();
    if (!before || before.phaseStartedAtMs !== view.phaseStartedAtMs || before.phase !== view.phase || before.round !== view.round) {
      this.followed = false;
      this.scores.clear();
      this.far.clear();
      this.runs.clear();
    }
    this.due = view.phaseDueAtMs === null ? null : now + view.phaseDueAtMs - view.serverNowMs;
    this.last = answer;
    // A match's ticket is signed anew at each ask; the first one does.
    const body = JSON.stringify([{ ...view, serverNowMs: 0 }, answer.crowd !== null]);
    const msg = { v: 1, m: "view", view, crowd: answer.crowd } as const;
    for (const s of came) this.shown.add(s.id);
    if (this.doubted.size || this.trusted().length < this.tvs().length) this.moved = "now";
    const out: ShowOut[] = body !== this.sent ? this.toTvs(msg) : came.map((s) => ({ to: s.id, msg }));
    this.sent = body;
    if (came.length) out.push({ to: "phones", msg: this.tvMessage() });
    // The TV that came has the runs so far, a player at a time; and somebody who has finished holds nobody back any more.
    if (came.length && view.show?.pics && this.lit(now)) for (const run of this.runs.gone(view.players.filter((p) => !p.finished))) out.push(...came.map((s): ShowOut => ({ to: s.id, msg: { v: 1, m: "pics", r: view.round, s: run } })));
    return [...out, ...this.pictures(now)];
  }

  private forget(): void {
    this.runs.clear();
    this.last = null;
    this.sent = "";
    this.doubted.clear();
    this.shown.clear();
  }

  nextWake(): number | null {
    const ask = this.askAt();
    return this.far.size || this.scores.size ? Math.min(ask ?? Infinity, this.liveAt + SHOW_LIVE_MS) : ask;
  }
}
