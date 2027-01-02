/** A race's rivals as the game's renderer draws them (courseGhosts.renderer.ts): who of them, how strongly, and whose name shows. */
import { NO_INK } from "./people";
import type { CourseGhostView } from "@/lib/arcade/courseGhosts.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { RaceDrive, RaceRival } from "./drive";
import type { RaceRacer } from "./hud";

/** The most drawn at once, and on a phone that can't keep up. */
export const RACE_GHOSTS = 7;
export const RACE_GHOSTS_SLOW = 3;

/**
 * The nearest on the course, the one ahead and the one behind always among them and the only two named: sixteen names over one
 * another tell nobody anything. In a pair the rival is always named.
 */
export function raceGhosts(drive: RaceDrive, racers: readonly RaceRacer[], most = RACE_GHOSTS): CourseGhostView[] {
  const { field, track, seat } = drive;
  const mine = field?.lanes[seat] ?? null;
  const from = mine ? track.reach(mine) : 0;
  const far = (r: RaceRival) => track.reach(r.lane) - from;
  const list = drive.rivals().filter((r) => !r.lane.home || !track.over(r.lane) || Math.abs(far(r)) < track.course.length / 20).sort((a, b) => Math.abs(far(a)) - Math.abs(far(b)));
  const ahead = list.find((r) => far(r) >= 0);
  const behind = list.find((r) => far(r) < 0);
  const near = [ahead, behind].filter((r): r is RaceRival => !!r);
  return [...new Set([...near, ...list])].slice(0, most).reverse().map((r) => {
    const who = racers.find((p) => p.seat === r.seat);
    const at = drive.look.at(r.run as never);
    // Seconds still to be paid (Downhill's missed gates) go with the name: why the one in front of you on the hill isn't the one leading.
    const late = Math.round((track.course.late?.ticks(r.run as never) ?? 0) / TICKS_PER_SECOND);
    return { key: `race-${r.seat}`, name: near.includes(r) ? `${who?.name ?? ""}${late ? ` +${late} s` : ""}` : "", colour: who?.ink ?? NO_INK, ...at, recorded: false, run: r.run, under: r === behind, past: near.includes(r) ? drive.past(r) : drive.past(r).slice(-12) };
  });
}
