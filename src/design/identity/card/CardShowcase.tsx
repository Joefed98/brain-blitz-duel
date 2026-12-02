/**
 * /dev-design's player card section (stage 6, PR 1): every size for a decorated player, a guest and a hidden player,
 * and the blank card landing (a button replays it).
 */
import { useState } from "react";

import { Button } from "@/design/components";

import { FullCard, MiniPlayerCard, PlayerChip, PlayerDisc, type CardPlayer } from "./PlayerCards";
import { MINI_HEIGHTS } from "./rules";

const NOVA: CardPlayer = {
  kind: "card",
  name: "Nova",
  look: { cardArt: "card-art.tier.lightning", frame: "frame.s1-lightning", nameColour: null, avatar: { id: "meteor", colour: 5, gem: null } },
  playerNumber: 3,
  title: "Season 1 Lightning",
  signature: "Gridlock master",
  rank: { tier: "lightning", rating: 2488 },
  pins: ["flawless", "swiss-champion", "completionist"],
  constellation: { game: "Gridlock", marks: [true, true, true, true] },
};
const GUEST: CardPlayer = { kind: "guest", name: "Swift Comet", guestColour: 0 };
const HIDDEN: CardPlayer = { kind: "hidden", name: "Hidden player" };

export function CardShowcase() {
  const [landed, setLanded] = useState(0);
  return (
    <section className="flex flex-col gap-3" data-card-showcase="">
      <h2 className="jz-title">Player card</h2>
      <FullCard player={NOVA} width={300} />
      {MINI_HEIGHTS.filter((h) => h <= 112).map((h) => (
        <MiniPlayerCard key={h} player={NOVA} height={h} />
      ))}
      <PlayerChip player={NOVA} signature />
      <div className="flex items-center gap-2">
        <PlayerDisc player={NOVA} size={40} />
        <PlayerDisc player={GUEST} size={40} />
        <PlayerDisc player={HIDDEN} size={40} />
      </div>
      <MiniPlayerCard player={GUEST} height={72} />
      <MiniPlayerCard player={HIDDEN} height={72} />
      <h3 className="jz-section">Blank, then landing</h3>
      {landed % 2 ? <MiniPlayerCard key={landed} player={NOVA} height={72} landing /> : <MiniPlayerCard key={landed} player={NOVA} height={72} blank />}
      <Button variant="secondary" onClick={() => setLanded((n) => n + 1)}>
        {landed % 2 ? "Blank again" : "Land the name"}
      </Button>
    </section>
  );
}
