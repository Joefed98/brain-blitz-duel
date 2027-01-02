/** Live Curl Champ after the match (docs/live/next-live, k-20 to k-24): its result, and the whole of it again. */
import { useEffect, useRef, useState } from "react";
import { curl9AidsFor } from "@/lib/arcade/curlingGuide";
import { TICK_MS } from "@/lib/arcade/engine";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { curlChampLiveSounds } from "@/lib/fx/gameSounds";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { clockWords, LEAD_TICKS, LiveReplayShell } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { CurlChampAction } from "./action";
import "./curlchamp.css";
import { curlChampLiveGame2 } from "./game";
import { useHall } from "./hall";
import { countedOf, CurlScene, plainAim } from "./look";
import { curlMatchOf, curlWhy, momentWords, type CurlMatch } from "./match";
import { Story } from "./Story";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, curlMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="curling"
      mark="data-curl-result"
      outcome={
        match && {
          won: match.won,
          why: curlWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.final.every((n, i) => Math.min(200, n * T.stoneScore) === match.scores[i]) ? `${T.stoneScore} for each point` : "The winner takes the higher score",
          story: {
            title: "Every stone", aside: clockWords(match.end), picture: <Story match={match} width={318} height={126} pad={10} />, keys: ["You above the line", `${rival.name} below`],
            note: "Dots are stones, numbers the points so far",
          },
        }
      }
    />
  );
}

export function Replay(props: LiveReplayProps) {
  const match = useStored(props.puzzle, props.mine, curlMatchOf);
  return match ? <Played {...props} match={match} /> : null;
}
const BLANK = new CurlScene().frame(curlChampLiveGame2.init(1, { level: "normal", decider: false }), 0, 0);

function Played({ match, people, mySlot, onClose }: LiveReplayProps & { match: CurlMatch }) {
  const [me, rival] = pairOf(people, mySlot);
  const [sounds] = useState(curlChampLiveSounds);
  useEffect(() => () => sounds.stop(), [sounds]);
  const scene = useRef<CurlScene | null>(null);
  scene.current ??= new CurlScene();
  const action = useRef<CurlChampAction | null>(null);
  action.current ??= new CurlChampAction(sounds);
  const hall = useHall(BLANK.s);
  const { final, won, throws, states, seat, end } = match;
  return (
    <LiveReplayShell
      name={gameDisplayName("curling")}
      sub={`You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}
      type="curling"
      me={me}
      rival={rival}
      end={end}
      starts={[...new Set(throws.map((t) => Math.max(0, t.from - LEAD_TICKS)))]}
      step="stone"
      turnKey="From above"
      mark="data-curl-replay"
      under={hall.under}
      moment={(tick) => momentWords(match, tick, rival.name)}
      story={(tick) => <Story match={match} width={354} height={66} pad={14} now={tick} />}
      draw={(ctx, size, { at, turned, hold }) => {
        const s = states[Math.min(states.length - 1, Math.max(0, Math.floor(at)))]!;
        const look = scene.current!.frame(s, seat, at * TICK_MS, { above: turned });
        const counted = s.openedAt ? countedOf(s) : null;
        action.current!.frame(look, { hold, count: counted ? (counted.gain[seat] ? true : counted.gain[1 - seat] ? false : null) : null });
        // How the stone in hand was let go is already known here: it waits where it started from.
        const next = throws.find((t) => t.from > s.tick && (look.kind === "first" ? t.what === "first" && t.mine : t.what !== "first"));
        const aim = look.seat === null ? null : plainAim({ rival: look.rival, startX: next?.startX ?? 0, turn: next?.turn ?? 0 });
        hall.draw(ctx, { look, aim, guide: null, ice: null, aids: curl9AidsFor(s.play.table.level), card: null }, size, at * TICK_MS);
      }}
      onJump={() => {
        scene.current!.jump();
        action.current!.jump();
      }}
      onClose={onClose}
    />
  );
}
