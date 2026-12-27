import { emblemRender } from "@/design/art/rewardArt";
/**
 * The welcome's last screen: "What next?" (signed, 25 Dec 2026). Only cards this player can open today: Friends always, the
 * Daily unless the server says there is none, Ranked once rated play is open to them. What shows is settled when the screen
 * opens, so no card comes or goes under a finger.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { AppWordmark } from "@/components/brand/AppWordmark";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { HOME_ART } from "@/components/home/homeArt.data";
import { Button } from "@/design/components";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";

import { fetchPictures } from "./pictures";
import { WELCOME_PLAYERS } from "./welcomeArt.data";

type Vars = CSSProperties & Record<`--${string}`, string | number>;
export type NextCard = "ranked" | "friends" | "daily";

const WORDS: Record<NextCard, { title: string; say: string }> = {
  ranked: { title: "Ranked", say: "Play someone your level. Win and you climb." },
  friends: { title: "Friends", say: "Make a room and send the code. Up to 16 can play." },
  daily: { title: "Daily", say: "The same games for everyone. New every day." },
};
/** Where the five players stand, on a 184 px wide group (the signed card's own numbers). */
const SEATS = [[0, 26], [58.8, -4], [117.6, 22], [30, 88], [90, 84]] as const;
const EMBLEMS = [["spark", 60, 98, 0], ["volt", 82, 62, 36], ["lightning", 146, 0, 84]] as const;

const picture = (name: "dailyPuzzle" | "dailyArcade") => HOME_ART[name].urls[2];

function Art({ card }: { card: NextCard }) {
  if (card === "friends")
    return (
      <span aria-hidden="true" data-skin-off="" className="wl-art">
        {WELCOME_PLAYERS.map((p, i) => (
          <img
            key={p.id}
            src={p.url}
            alt=""
            draggable={false}
            className="wl-player"
            style={{ "--x": SEATS[i]![0], "--y": SEATS[i]![1] * 0.641, "--mine": PLAYER_COLOURS.find((c) => c.name === p.colour)!.hex } as Vars}
          />
        ))}
      </span>
    );
  if (card === "daily")
    return (
      <span aria-hidden="true" data-skin-off="" className="wl-art">
        <img src={picture("dailyPuzzle")} alt="" draggable={false} className="wl-pic" style={{ "--r": 186, "--w": 116, "--y": -93, "--down": "26px" } as Vars} />
        <img src={picture("dailyArcade")} alt="" draggable={false} className="wl-pic" style={{ "--r": 128, "--w": 124, "--y": -37, "--down": "18px" } as Vars} />
      </span>
    );
  return (
    <span aria-hidden="true" data-skin-off="" className="wl-art">
      {EMBLEMS.map(([id, size, top, left]) => (
        <img key={id} src={emblemRender(id)!} alt="" draggable={false} className="wl-pic" style={{ "--r": 222 - left, "--w": size, "--y": top - 86, "--down": "0px" } as Vars} />
      ))}
    </span>
  );
}

/** The pictures this screen draws, asked for while the name is being chosen. */
export function fetchNextPictures(): void {
  fetchPictures([...WELCOME_PLAYERS.map((p) => p.url), picture("dailyPuzzle"), picture("dailyArcade")]);
}

export function WelcomeNext({ name, cards, onOpen, onHome }: {
  name: string;
  cards: readonly NextCard[];
  onOpen: (card: NextCard) => void;
  onHome: () => void;
}) {
  const [shown] = useState(cards);
  const title = useRef<HTMLDivElement | null>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <PhoneShell bare slate results skin="play">
      <div className="wl-page wl-next" data-welcome="next" data-three={shown.length > 2 ? "" : undefined}>
        <div className="wl-top">
          <AppWordmark />
          <span className="wl-me">
            <PlayerBadge look={{ colour: 0, icon: null }} name={name} size={34} />
            <FitText className="wl-me-name">{name}</FitText>
          </span>
        </div>
        <div ref={title} tabIndex={-1} style={{ outline: "none", flex: "none" }}>
          <h1 className="wl-title" data-next="">
            What next?
          </h1>
        </div>
        {shown.map((card) => (
          <button key={card} type="button" className="wl-card" data-card={card} onClick={() => onOpen(card)}>
            <Art card={card} />
            <span className="wl-words">
              <b className="wl-kind">{WORDS[card].title}</b>
              <span data-wrap-ok="" className="wl-say">{WORDS[card].say}</span>
            </span>
          </button>
        ))}
        <Button variant="secondary" size={52} block onClick={onHome} data-welcome-home="">
          Go to Home
        </Button>
      </div>
    </PhoneShell>
  );
}
