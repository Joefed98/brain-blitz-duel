/** Live Curl Champ's picture before a round: its own hall, a few stones into an end. */
import { useRef } from "react";
import { CardStill } from "@/components/puzzles/CardStill";
import { CU, CURLING_H_V5, CURLING_W } from "@/lib/arcade/curling";
import { CURL_HALL_PICTURES } from "@/lib/arcade/curlingHall.renderer";
import { curl9AidsFor } from "@/lib/arcade/curlingGuide";
import { curlChampLiveGame2 } from "./game";
import { CurlScene, plainAim, type CurlLook } from "./look";
import { drawCurlTable } from "./table.renderer";

/** Two of each on the ice, and the red ring where the rival is aiming. */
function shown(): CurlLook {
  const s = curlChampLiveGame2.init(7, { level: "normal", decider: false });
  const sheet = { ...s.play.table.sheet, x: [-62, 34, 88, -14].map((n) => n * CU), y: [-28, 22, -96, 74].map((n) => n * CU), vx: [0, 0, 0, 0], vy: [0, 0, 0, 0], live: [1, 1, 1, 1], curl: [0, 0, 0, 0], team: [0, 0, 0, 0] };
  return new CurlScene().frame({ ...s, tick: 400, openedAt: 1, play: { ...s.play, tick: 400, turn: 1, table: { ...s.play.table, sheet, owner: [0, 1, 0, 1], left: [1, 1], began: 0 } } }, 0, 0);
}
export default function Still() {
  const look = useRef<CurlLook | null>(null);
  look.current ??= shown();
  const aids = curl9AidsFor("normal");
  const aim = plainAim({ rival: true, aids9: aids, guide: { say: "", sub: "", tone: "red", lit: -1, strike: false, ghost: { x: 6, y: 4 }, call: { broomX: 0, weight: 316 }, look: null, push: null, frost: 0 } });
  return (
    <CardStill
      width={CURLING_W}
      height={CURLING_H_V5}
      shownW={210}
      art={{ game: "curling-hall", names: CURL_HALL_PICTURES }}
      caption="Yours are gold, theirs red. The red ring is where they’re aiming."
      draw={(ctx, size) => drawCurlTable(ctx, { look: look.current!, aim, guide: null, ice: null, aids, card: null }, size, 0, true)}
    />
  );
}
