/**
 * Curl Champ live, drawn: the match as solo Curl Champ's own state, so its renderers draw the ice, the stones, the hero, the
 * rail and the aim line as they are (src/lib/arcade/curling.renderer.ts). This player's stones are always the gold ones and
 * the other's the red. Drawing only.
 */
import {
  CU, CURL_DONE, CURL_SLIDE, CURL_START_MAX, CURL_TRAVEL, curlAidsFor, curlAimPath, curlDrawZone, curlHeldAt, CURLING_REV, TEAM_MINE, TEAM_THEIRS, type CurlingState,
} from "@/lib/arcade/curling";
import type { CurlAim } from "@/lib/arcade/curling.renderer";
import { curlAimShown } from "@/lib/arcade/curlingView";
import type { Level } from "@/lib/levels/levels";
import type { FieldPhone } from "../../field/phone";
import { TurnsCamera } from "../turnsView";
import type { CurlOpener } from "./opener";
import { curlEnd, type CurlChampLiveState, type CurlTable } from "./game";
import { stonesOf } from "./sheet";
import { CURL_CHAMP_LIVE_TUNING, type CurlChampLiveTuning } from "./tuning";

export const curlChampCamera = (phone: FieldPhone<CurlChampLiveState>, t: CurlChampLiveTuning = CURL_CHAMP_LIVE_TUNING) => new TurnsCamera(phone, t.shotSeconds * 60 + t.graceTicks, t.graceTicks);

const team = (owner: number, me: number): number => (owner === me ? TEAM_MINE : TEAM_THEIRS);

/** An end is finished and still on the ice, to be read: nobody can throw. */
export const curlCounting = (table: CurlTable): boolean => table.over || table.clearAt > 0;

/** The sheet as `me` sees it; a finished end from above. `thrown`: this side's stones let go so far, the one on its way included. */
export function curlChampSheet(table: CurlTable, me: number, turn: number, stones: number): CurlingState {
  const { sheet, owner, left } = table;
  const away = sheet.phase === CURL_TRAVEL ? 1 : 0;
  const s = { ...sheet, team: owner.map((seat) => team(seat, me)), thrown: Math.max(0, stones - left[turn]!) + away };
  if (curlCounting(table)) return { ...withMark(s, table, me), over: 1, phase: CURL_DONE };
  return turn === me ? s : withHeld(s);
}
/** Both extra stones, once the second has stopped: the first was lifted for it. */
function withMark(s: CurlingState, { mark, left }: CurlTable, me: number): CurlingState {
  if (!mark || left[0]! + left[1]! > 0) return s;
  return { ...s, x: [...s.x, mark.x], y: [...s.y, mark.y], vx: [...s.vx, 0], vy: [...s.vy, 0], live: [...s.live, 1], curl: [...s.curl, 0], team: [...s.team, team(mark.seat, me)] };
}
/** The other player's stone in their hands: solo only ever draws one's own hero, so theirs comes out as a red stone. */
function withHeld(s: CurlingState): CurlingState {
  if (s.phase !== CURL_SLIDE || !s.held) return s;
  const at = curlHeldAt(s, { broomX: 0, broomY: 0 });
  return {
    ...s, x: [...s.x, Math.round(at.x * CU)], y: [...s.y, Math.round(at.y * CU)], vx: [...s.vx, 0], vy: [...s.vy, -1], live: [...s.live, 1], curl: [...s.curl, 0], team: [...s.team, TEAM_THEIRS],
  };
}

/** One's own opening stone; and once it is settled, both stones in the house from above. */
export function curlOpenerSheet(o: CurlOpener, me: number): CurlingState {
  const mine = o.sheets[me]!;
  if (o.winner === null) return { ...mine, team: mine.x.map(() => TEAM_MINE), thrown: mine.phase === CURL_TRAVEL ? 1 : 0 };
  return { ...mine, ...stonesOf(o.sheets), team: o.sheets.flatMap((s, seat) => s.x.map(() => team(seat, me))), over: 1, phase: CURL_DONE, active: -1 };
}

/** The aim's zone and line for the level, worked out again only when the ice or the aim changes. */
export class CurlAids {
  private key = "";
  /** `on`: names the ice (the turn, say); the stones on it can't move while anyone aims. */
  update(aim: CurlAim, s: CurlingState, level: Level, on: string): void {
    const [sx, bx, by] = [Math.round(aim.startX ?? 0), Math.round(aim.broomX), Math.round(aim.broomY)];
    const key = `${on}:${sx}:${bx}:${by}:${aim.turn}`;
    if (key === this.key) return;
    this.key = key;
    const aids = curlAidsFor(level);
    const zone = curlDrawZone(sx, bx, by, aim.turn, CURLING_REV);
    aim.zone = aids.houseZone ? zone : null;
    aim.path = aids.aimPart ? curlAimShown(curlAimPath(s, sx, bx, by, zone?.tee ?? 316, aim.turn, 1), aids.aimPart) : null;
  }
}

/** What a phone shows of its aim to the others (`FieldPhone.show`): the turn, the start, the target, the curl; and back again. */
export interface CurlShown {
  turns: number;
  startX: number;
  broomX: number;
  broomY: number;
  turn: number;
}
export const curlShow = (turns: number, a: CurlAim): number[] => [turns, Math.round(a.startX ?? 0), Math.round(a.broomX), Math.round(a.broomY), a.turn];
export function curlShown(d: readonly number[] | undefined, turns: number): CurlShown | null {
  if (!d || d.length < 5 || d[0] !== turns) return null;
  const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
  return { turns, startX: within(d[1]!, CURL_START_MAX), broomX: within(d[2]!, 200), broomY: within(d[3]!, 183), turn: d[4] === 1 ? 1 : 0 };
}

/** What is going on, in a few words, for the player reading it. */
export function curlChampWords(table: CurlTable, me: number, turn: number): string {
  if (table.extras && curlCounting(table)) {
    // The first extra stone, still being looked at; then the two of them.
    if (table.left[0]! + table.left[1]! > 0) return !table.mark ? (turn === me ? "Theirs is out of play" : "Yours is out of play") : turn === me ? "Get nearer than this to win" : "They must get nearer";
    const near = curlEnd(table);
    return near[0] === near[1] ? (table.over ? "Level again. A draw" : "Level again") : near[me] ? "Yours is nearer. You win" : "Theirs is nearer. They win";
  }
  if (curlCounting(table)) {
    const end = curlEnd(table);
    return end[0] === end[1] ? "Nobody scores" : `${end[me]! > 0 ? "You score" : "They score"} ${Math.max(...end)}`;
  }
  const mine = turn === me;
  const { call } = table;
  if (call?.what === "end" && table.owner.length === 0) return `Next end. ${mine ? "You" : "They"} throw first`;
  if (call?.what === "extra" && table.owner.length === 0) return `Level. One more each, ${mine ? "you" : "they"} first. Nearest wins`;
  if (table.extras) return mine ? "Nearest the centre wins" : "Their extra stone";
  const lost = call?.what === "timeout" ? (call.seat === me ? "Out of time. " : "They ran out of time. ") : "";
  const last = table.left[turn] === 1 && table.left[1 - turn] === 0 ? (mine ? "Your last stone" : "Their last stone") : mine ? "Your stone" : "Their stone";
  return lost + last;
}
