/**
 * The three pictures of the kinds of room (2 Jan 2027; signed on PR 958, docs/design/mockups-dec-2026/rooms-practice round 4): phones with
 * real boards on them, a TV with a party game on it, and phones as controllers. Drawn in CSS at the height its place sets
 * (`--rk`, room-kinds.css); the screens are small pictures in public/rooms/kinds (docs/design/rooms-tv/README.md). Decoration only.
 */
import type { RoomKind } from "@/lib/party/kind";

const screenStyle = (name: string) => ({ backgroundImage: `url(/rooms/kinds/${name}.webp)` });
const BOX_SIX = screenStyle("box-six");
const NUCLEUS = screenStyle("nucleus");
const GRIDLOCK = screenStyle("gridlock");
const OFF_BALANCE = screenStyle("off-balance");
const ROLL_OVER = screenStyle("roll-over");

const Phone = ({ at, screen }: { at: string; screen: typeof BOX_SIX }) => (
  <i className="rk-phone" data-at={at}>
    <i style={screen} />
  </i>
);
const Tv = ({ at, screen }: { at: string; screen: typeof BOX_SIX }) => <i className="rk-tv" data-at={at} style={screen} />;
/** A phone as a controller, in a player's colour. */
const Pad = ({ at }: { at: string }) => (
  <i className="rk-pad" data-at={at}>
    <i>
      <i />
      <i>
        <i />
        <i />
      </i>
    </i>
  </i>
);

export function KindArt({ kind }: { kind: RoomKind }) {
  return (
    <span className="rk-art" aria-hidden="true">
      {kind === "classic" ? (
        <>
          <Phone at="left" screen={BOX_SIX} />
          <Phone at="right" screen={GRIDLOCK} />
          <Phone at="middle" screen={NUCLEUS} />
        </>
      ) : kind === "party" ? (
        <>
          <Tv at="middle" screen={OFF_BALANCE} />
          <Pad at="left" />
          <Pad at="middle" />
          <Pad at="right" />
        </>
      ) : (
        <>
          <Tv at="corner" screen={ROLL_OVER} />
          <Phone at="front" screen={BOX_SIX} />
          <Pad at="near" />
          <Pad at="far" />
        </>
      )}
    </span>
  );
}
