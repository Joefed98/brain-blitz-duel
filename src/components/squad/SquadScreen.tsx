/**
 * Squad (27 Dec 2026; docs/cast/README.md): who you play as. The chosen character stands lit at the top (Codex's signed
 * studio pictures), everyone is picked from the row under him, and one button at the foot plays as him. What is owned and
 * whether a pick is saved are the server's answers; a character is a look and nothing else.
 */
import { useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { CareerHead } from "@/components/career/CareerParts";
import { Button, Icon, Progress } from "@/design/components";
import { rgbToHex } from "@/lib/duel/revealPalette";
import { squadArt, type SquadMember } from "@/lib/squad/squad";

export interface SquadScreenProps {
  members: readonly SquadMember[];
  /** The games that draw the character today, in words. */
  games: string;
  guest: boolean;
  onBack: () => void;
  /** Saves who to play as; answers a refusal's own words, or null once saved. */
  onPlayAs: (member: SquadMember) => Promise<string | null>;
  /** To a ranked match; left out while ranked play isn't open to this player. */
  onRanked?: (() => void) | undefined;
  /** To this character's place in the Shop, and to the season pass. */
  onShop: (member: SquadMember) => void;
  onPass: () => void;
  onAccount: () => void;
}

export function SquadScreen({ members, games, guest, onBack, onPlayAs, onRanked, onShop, onPass, onAccount }: SquadScreenProps) {
  const [picked, setPicked] = useState<SquadMember["id"] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const shown = members.find((m) => (picked ? m.id === picked : m.playing)) ?? members[0]!;
  const pick = (id: SquadMember["id"]) => {
    setPicked(id);
    setMessage(null);
  };
  const playAs = async () => {
    setSaving(true);
    setMessage(await onPlayAs(shown));
    setSaving(false);
  };
  return (
    <div className="sq-page" data-squad={shown.id} data-squad-playing={members.find((m) => m.playing)?.id}>
      <CareerHead title="Squad" onBack={onBack} />

      <section key={shown.id} className="sq-stage jz-lit" data-lit="own" data-skin-off="" aria-label={shown.name} style={{ "--lit": rgbToHex(shown.light), "--sq-art": `url("${squadArt(shown.id, "full")}")` } as CSSProperties}>
        <div className="sq-words">
          <h2 className="sq-name">{shown.name}</h2>
          <p className="sq-finish">{shown.finish}</p>
          {shown.playing ? (
            <p className="sq-state" role="status" data-squad-state="playing">
              <Icon name="check" size={20} tone="cyan" /> Playing
            </p>
          ) : shown.owned ? (
            <p className="sq-state" data-squad-state="owned">Yours</p>
          ) : (
            <p className="sq-state" data-squad-state="locked">
              <Icon name="lock" size={20} /> {shown.soon ? "Coming soon" : "Locked"}
            </p>
          )}
        </div>
        <span className="sq-figure">
          <img src={squadArt(shown.id, "full")} alt="" width={387} height={720} draggable={false} />
          {shown.flows ? <i className="sq-flow" data-flow={shown.flows} aria-hidden="true" /> : null}
          <i className="sq-glow" aria-hidden="true" />
          <i className="sq-shine" aria-hidden="true" />
        </span>
      </section>

      <ul className="sq-cast" aria-label="Squad">
        {members.map((m) => (
          <li key={m.id}>
            <button type="button" className="sq-tile jz-lit press" aria-pressed={m.id === shown.id} onClick={() => pick(m.id)} data-squad-tile={m.id} data-squad-owned={m.owned ? "" : undefined}>
              <img src={squadArt(m.id, "head")} alt="" width={382} height={300} draggable={false} data-skin-off="" />
              <FitText as="span" className="sq-tile-name">{m.name}</FitText>
              {m.playing ? <Icon name="check" size={18} tone="cyan" className="sq-tile-mark" label="Playing" /> : m.owned ? null : <Icon name="lock" size={18} className="sq-tile-mark" label="Locked" />}
            </button>
          </li>
        ))}
      </ul>

      {shown.earn ? (
        <div className="sq-earn jz-lit" data-squad-earn={shown.earn.of ? `${shown.earn.done}/${shown.earn.of}` : shown.earn.from}>
          <p>
            <span>{shown.earn.line}</span>
            {guest || !shown.earn.of ? null : <strong>{`${shown.earn.done} of ${shown.earn.of}`}</strong>}
          </p>
          {guest || !shown.earn.of ? null : <Progress value={(shown.earn.done ?? 0) / shown.earn.of} label={`${shown.earn.done} of ${shown.earn.of} ${shown.earn.unit}`} />}
        </div>
      ) : null}
      <p className="sq-note">{`Every character plays exactly the same. Seen in ${games}.`}</p>

      <div className="sq-foot">
        {message ? (
          <p className="sq-message" role="alert" data-squad-message>
            {message}
          </p>
        ) : null}
        {guest ? (
          <Button variant="gold" size={52} block onClick={onAccount} data-squad-account>
            Create an account to choose
          </Button>
        ) : shown.playing ? null : shown.owned ? (
          <Button variant="gold" size={52} block loading={saving} onClick={() => void playAs()} data-squad-play={shown.id}>
            {`Play as ${shown.name}`}
          </Button>
        ) : !shown.earn ? null : shown.earn.from === "shop" ? (
          <Button variant="gold" size={52} block onClick={() => onShop(shown)} data-squad-shop={shown.id}>
            See it in the Shop
          </Button>
        ) : shown.earn.from === "pass" ? (
          <Button variant="gold" size={52} block onClick={onPass} data-squad-pass>
            Open the season pass
          </Button>
        ) : onRanked ? (
          <Button variant="gold" size={52} block onClick={onRanked} data-squad-ranked>
            Play ranked
          </Button>
        ) : (
          <p className="sq-on" data-squad-ranked-closed>Ranked play isn’t open to everyone yet</p>
        )}
      </div>
    </div>
  );
}
