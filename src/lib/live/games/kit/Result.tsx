/** A live match's result, in the reveal's place, and its page when there is none. The same for every live game for two; each gives its own numbers, line and chart. */
import { useContext, type ReactNode } from "react";
import { GameMenu } from "@/components/duel/GameMenu";
import { Button, Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import type { PuzzleType } from "@/lib/duel/types";
import type { LivePerson } from "../../match/people";
import { RankedRoom } from "../../match/rankedRoom";
import { rankedNoGame, rankedNoShow } from "../../match/rankedWords";
import type { LiveResultProps } from "../../match/screens";
import { Disc } from "./Header";
import { pairOf } from "./Stage";
import "./live.css";

export interface LiveOutcome {
  /** Null: a draw. */
  won: boolean | null;
  /** One line on how it was won. */
  why: string;
  /** This player's figure and the rival's, as the match counts them. */
  final: readonly [number, number];
  /** Each one's score for the round (`liveScores`), and what it is made of. */
  scores: readonly [number, number];
  scoreNote: string;
  /** The chart: its heading, what stands at its right, the picture, and the words under it. */
  story: { title: string; aside: string; picture: ReactNode; keys?: readonly [string, string]; /** A line under the keys; left out where there is no height for it. */ note?: string };
}

export function LiveResultPage({ type, outcome, mark, ending, people, mySlot, label, secondsLeft, next, onReplay }: Pick<LiveResultProps, "ending" | "people" | "mySlot" | "label" | "secondsLeft" | "next" | "onReplay"> & { type: PuzzleType; outcome: LiveOutcome | null; /** The game's own mark, for its checks. */ mark?: `data-${string}` }) {
  const [me, rival] = pairOf(people, mySlot);
  const ranked = useContext(RankedRoom);
  const marked = (value: string) => ({ "data-live-result": value, ...(mark ? { [mark]: value } : {}) });
  const top = (
    <div className="rll-top">
      <span>{label}</span>
      <span className="game-frame-right">
        <GameMenu type={type} />
      </span>
    </div>
  );
  const on = (
    <p className="rll-next" role="timer">
      {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
    </p>
  );
  // A ranked game somebody never came to is stored as the other's, with nothing played in it.
  if (ranked && (ranked.missed || !outcome)) {
    const { title, body, faces, lit } = ranked.missed ? rankedNoShow(ranked.missed === "them", rival.name, ranked) : rankedNoGame(ending);
    const who = faces === "none" ? [] : faces === "me" ? [me] : faces === "them" ? [rival] : [me, rival];
    return (
      <div className="rll-page" {...marked(ranked.missed ? "no-show" : (ending ?? "none"))} data-side={ranked.missed === "them" ? "won" : undefined}>
        {top}
        <div className="rll-none" data-ranked="">
          <div>
            {who.map((p) => (
              <Disc key={p.slot} who={p} size={who.length > 1 ? 84 : 104} ink={!lit ? "var(--jz-live-gone)" : p === me ? "var(--jz-live-you)" : "var(--jz-live-them)"} dim={!lit} />
            ))}
            {who.length ? null : (
              <span className="rll-nobody">
                <Icon name="offline" size={24} />
              </span>
            )}
          </div>
          {ranked.missed ? (
            <p className="rll-big" aria-label={`${ranked.games[0]} to ${ranked.games[1]}`}>
              {ranked.games[0]}
              <i>–</i>
              {ranked.games[1]}
            </p>
          ) : null}
          <h1 className="rll-title">{title}</h1>
          <p className="rll-why">{body}</p>
        </div>
        {on}
      </div>
    );
  }
  if (!outcome) {
    const stays = "Your totals stay as they were.";
    const [title, body, who]: [string, string, LivePerson[]] =
      ending === "held" ? ["We’re checking this one", `Nobody scores this round for now. ${stays}`, [me, rival]]
      : ending === "never" ? [`${rival.name} didn’t connect`, `Nobody scores this round. ${stays}`, [rival]]
      : ending === "void" ? ["You both dropped out", `Nobody scores this round. ${stays}`, [me, rival]]
      : ["No result this time", `Nobody scores this round. ${stays}`, [me, rival]];
    return (
      <div className="rll-page" data-live-game={type} {...marked(ending ?? "none")}>
        {top}
        <div className="rll-none">
          <div>
            {who.map((p) => (
              <Disc key={p.slot} who={p} size={who.length > 1 ? 84 : 104} ink="var(--jz-live-gone)" dim />
            ))}
          </div>
          <h1 className="rll-title">{title}</h1>
          <p className="rll-why">{body}</p>
        </div>
        {on}
      </div>
    );
  }
  const { won, why, final, scores, scoreNote, story } = outcome;
  return (
    <div className="rll-page" data-live-game={type} {...marked("played")} data-won={won === null ? "draw" : won ? "yes" : "no"}>
      {top}
      <FitName text={won === null ? "A draw" : won ? "You win" : `${rival.name} wins`} className="rll-title" />
      <p className="rll-why">{ranked?.rivalLeft ? `${why} It counts as normal.` : why}</p>
      <div className="rll-final">
        <div data-lost={won === false ? "" : undefined}>
          <Disc who={me} size={68} ink={won ? "var(--jz-gold)" : "var(--jz-live-you)"} />
          <FitName text="You" className="rll-name" />
        </div>
        <p className="rll-big" data-long={Math.max(...final) > 99 ? "3" : Math.max(...final) > 9 ? "2" : undefined} aria-label={`${final[0]} to ${final[1]}`}>
          <span data-lost={won === false ? "" : undefined}>{final[0]}</span>
          <i>–</i>
          <span data-lost={won ? "" : undefined}>{final[1]}</span>
        </p>
        <div data-lost={won ? "" : undefined}>
          <Disc who={rival} size={68} ink="var(--jz-live-them)" />
          <FitName text={rival.name} className="rll-name" />
        </div>
      </div>
      <div className="rll-panel">
        <h3>
          {story.title}
          <span>{story.aside}</span>
        </h3>
        {story.picture}
        {story.keys ? (
          <p className="rll-keys">
            <span>{story.keys[0]}</span>
            <span>{story.keys[1]}</span>
          </p>
        ) : null}
        {story.note ? <p className="rll-keynote">{story.note}</p> : null}
      </div>
      <div className="rll-panel">
        <h3>{ranked ? "Points this game" : "Points this round"}</h3>
        <div className="rll-points">
          <b data-round-points="me">{scores[0]}</b>
          <span>{scoreNote}</span>
          <b data-round-points="them">{scores[1]}</b>
        </div>
      </div>
      <div className="rll-acts">
        <Button block size={52} variant="secondary" onClick={onReplay}>
          <Icon name="rematch" size={22} />
          Watch the replay
        </Button>
        {on}
      </div>
    </div>
  );
}
