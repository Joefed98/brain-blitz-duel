/** A party game's picture on a phone: the round's intro. */
import type { PartyType } from "@/lib/party/catalogue";
import "./party.css";

export function PartyStill({ type }: { type: PartyType }) {
  return <img className="party-still" src={`/party/${type}.webp`} alt="" width={640} height={360} draggable={false} />;
}
