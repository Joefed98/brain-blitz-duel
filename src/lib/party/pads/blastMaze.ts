import { MAZE, type MazeState } from "@/lib/live/games/party/blastMaze";
import { WATCH, type PadOf } from "../pad";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six"] as const;
export const pad: PadOf<MazeState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const lives = [p.lamps, MAZE.lamps] as const;
  const felt = { score: p.hits, knock: p.hits * 20 + p.reach + p.bombs + p.kick, hit: p.hurt };
  const drop = "Drop a bomb";
  if (s.part === 0) return { status: "", lives, head: "Find yourself", sub: "Bombs reach along the paths", stick: "Walk", button: { label: drop, ready: 0.5 }, ...felt };
  if (s.part === 2) return { status: "", lives, head: p.out ? "Good game" : "Still lit!", sub: "Look at the TV", rest: true, ...felt };
  if (p.out) return { status: "", lives, head: "You’re on the wall", sub: s.at < MAZE.lastStretch ? "Catch somebody and you’re back in" : "Out is out now, but hits still count", stick: "Along the wall", button: { label: "Toss one in", ready: 1 - p.wait / MAZE.tossTicks }, ...felt };
  const ready = p.bombs - s.bombs.filter((b) => b.by === seat).length;
  return { status: "", lives, head: ready > 0 ? `${COUNT[ready]} ${ready === 1 ? "bomb" : "bombs"} ready` : "Get round a corner", sub: `It reaches ${COUNT[p.reach]!.toLowerCase()} squares${p.kick ? ", and you can kick" : ""}`, stick: "Walk", button: { label: drop, ready: ready > 0 ? 1 : 0.35 }, ...felt };
};
