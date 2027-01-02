/**
 * Bluff's controls on the phone (signed 27 Dec 2026: docs/design/mockups-dec-2026/party-games, tv-round): the dice only this phone
 * shows, a bid to make with a count and a die, and two big answers. Nothing here decides anything: a tap says what was pressed,
 * and the match answers it.
 */
import { useEffect, useRef, useState } from "react";
import { BLUFF_SAY, fewest, type Bid } from "@/lib/live/games/party/bluff";
import { bidWords } from "@/lib/party/diceWords";
import type { PadRead } from "@/lib/party/pad";
import { PartyDie } from "./PartyDie";

/** After a tap the buttons wait this long for the match to answer, then can be pressed again. */
const WAIT_MS = 900;

export function DiceTray({ dice, face }: { dice: readonly number[]; face: number }) {
  return (
    <div className="party-tray" data-one={dice.length === 1 ? "" : undefined} role="img" aria-label={`Your dice: ${dice.map((d) => (d === 1 ? "a bolt" : d)).join(", ")}`}>
      {dice.map((die, i) => <PartyDie key={i} face={die} lit={face ? die === face || die === 1 : undefined} />)}
    </div>
  );
}

export function BluffHands({ bid, sides, left, say }: { bid?: PadRead["bid"]; sides?: PadRead["sides"]; left: number; say: (pick: number, bid?: Bid) => void }) {
  const key = bid ? bid.key : sides ? -1 - sides.key : 0;
  const [mine, setMine] = useState<{ key: number; bid: Bid; touched: boolean }>({ key: NaN, bid: [1, 2], touched: false });
  const [sent, setSent] = useState<{ key: number; pick: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const now = bid && mine.key !== key ? { key, bid: bid.start, touched: false } : mine;
  const waiting = sent?.key === key;
  const press = (pick: number, what?: Bid): void => {
    setSent({ key, pick });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSent(null), WAIT_MS);
    say(pick, what);
  };
  const clock = <span className="party-left party-clock"><i style={{ transform: `scaleX(${left})` }} /></span>;
  if (sides) {
    const on = waiting ? sent.pick - BLUFF_SAY.holds + 1 : sides.now;
    return (
      <div className="party-answers" data-party-free="" data-sides="">
        {clock}
        <button type="button" className="party-answer" data-true="" aria-pressed={on === 1} data-off={on === 2 ? "" : undefined} onClick={() => press(BLUFF_SAY.holds)}>True</button>
        <button type="button" className="party-answer" data-lie="" aria-pressed={on === 2} data-off={on === 1 ? "" : undefined} onClick={() => press(BLUFF_SAY.liar)}>Lie!</button>
      </div>
    );
  }
  if (!bid) return null;
  const [count, face] = now.bid;
  const least = fewest(bid.last, face);
  const change = (to: Bid, touched = true): void => setMine({ key, bid: to, touched });
  const turn = (): void => {
    const to = face === 6 ? 2 : face + 1;
    const low = fewest(bid.last, to);
    // A count they have chosen stays; one they haven't follows the least that will do.
    change([Math.min(bid.dice, now.touched ? Math.max(count, low) : bid.last ? low : count), to], now.touched);
  };
  const can = bid.raise && bid.open && !waiting && count >= least && count <= bid.dice;
  return (
    <div className="party-answers" data-party-free="">
      <div className="party-bid" data-off={bid.raise ? undefined : ""}>
        <button type="button" className="party-step" aria-label="One fewer" disabled={!bid.raise || count <= least} onClick={() => change([count - 1, face])}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
        <b className="party-bid-count" aria-label={bidWords(now.bid)}>{count}</b>
        <button type="button" className="party-face" aria-label={`Of ${face}s. Change the number`} disabled={!bid.raise} onClick={turn}><PartyDie face={face} /></button>
        <button type="button" className="party-step" aria-label="One more" disabled={!bid.raise || count >= bid.dice} onClick={() => change([count + 1, face])}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>
      </div>
      <p className="party-hint">{bid.raise ? "Tap the die to change its number" : "Nobody can raise now"}</p>
      {clock}
      <button type="button" className="party-answer" data-raise="" disabled={!can} onClick={() => press(BLUFF_SAY.bid, now.bid)}>{bid.last ? "Raise" : "Bid"}</button>
      <button type="button" className="party-answer" data-lie="" disabled={!bid.last || !bid.open || waiting} onClick={() => press(BLUFF_SAY.lie)}>Lie!</button>
    </div>
  );
}
