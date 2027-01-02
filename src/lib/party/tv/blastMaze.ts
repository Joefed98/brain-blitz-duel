import { blastMaze, MAZE, MAZE_EVENT, type MazeState } from "@/lib/live/games/party/blastMaze";
import { finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<MazeState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < MAZE.readyTicks) return { big: s.tick < MAZE.readyTicks - 180 ? "Blast Maze" : String(Math.ceil((MAZE.readyTicks - s.tick) / 60)), small: "Drop a bomb. Get round the corner." };
    if (s.part === 0) return { big: "Find yourself", small: "Drop a bomb, get round the corner" };
    if (s.part === 2) return finishCall(blastMaze.standing(s).places, name);
    if (s.at < 45) return { big: "Go!" };
    return s.at >= MAZE.wallsAt && s.at < MAZE.wallsAt + 110 ? { big: "The walls are coming in", small: "Out is out" } : null;
  },
  sounds: {
    [MAZE_EVENT.drop]: ["checkout.thud", 0.3],
    [MAZE_EVENT.boom]: ["bullseye.thud", 0.9],
    [MAZE_EVENT.hit]: ["sprint.knock", 0.9],
    [MAZE_EVENT.got]: ["pinball.bumperHit", 0.5],
    [MAZE_EVENT.back]: ["sprint.go", 0.5],
    [MAZE_EVENT.wall]: ["checkout.thud", 0.18],
    [MAZE_EVENT.go]: ["sprint.go", 0.9],
    [MAZE_EVENT.end]: ["homerun.roar", 0.9],
  },
};
