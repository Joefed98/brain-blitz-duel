/** A player's own character in their colour's frame, with their mark on its corner (signed 27 Dec 2026). Whoever the cast is. */
import { PARTY_CAST } from "@/lib/party/cast";
import { inkOf, type PartyMark } from "@/lib/party/look";

const MARKS: Record<PartyMark, string> = { ring: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", diamond: "M12 2.5 21.5 12 12 21.5 2.5 12z", triangle: "M2.5 4.5h19L12 21.5z" };
export function PartyMarkIcon({ mark, size = 24, style }: { mark: PartyMark; size?: number; style?: React.CSSProperties }) {
  return (
    <svg className="party-mark" style={style} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={MARKS[mark]} />
    </svg>
  );
}
export function PartyPortrait({ colour, mark }: { colour: number; mark: PartyMark }) {
  return (
    <span className="party-portrait" style={{ "--pc": inkOf(colour) } as React.CSSProperties}>
      <img src={PARTY_CAST.portrait(colour)} alt="" width={75} height={75} draggable={false} />
      <PartyMarkIcon mark={mark} />
    </span>
  );
}
