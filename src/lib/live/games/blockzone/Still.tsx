/** Live Blockzone's picture before a round: a well with two rows on their way to it. */
import { CardStill } from "@/components/puzzles/CardStill";
import { BF6_START_SQUARE, BF_H, BF_HIDDEN, BF_W } from "@/lib/arcade/blockfall";
import { blockzoneTradeGame, type TradeSeat } from "./trade";
import { drawWell } from "./wells.renderer";

/** The stack it shows, from the top: a digit is a block's colour, 9 a landed row's. */
const ROWS = ["0000000030", "0110003330", "4112200555", "4466220577", "9999909999"];

function picture(): TradeSeat {
  const { seats: [seat] } = blockzoneTradeGame.init(7, { level: "normal", decider: false });
  const board = [...seat.well.board];
  ROWS.forEach((row, i) => [...row].forEach((n, x) => (board[(BF_HIDDEN + BF_H - ROWS.length + i) * BF_W + x] = n === "9" ? BF6_START_SQUARE : Number(n))));
  return { ...seat, well: { ...seat.well, board, piece: { ...seat.well.piece, y: 8 } }, lane: { ...seat.lane, waiting: [{ n: 2, at: 200, from: 1 }] } };
}

export default function Still() {
  return <CardStill width={390} height={738} shownW={150} caption="Your walls light to show what is coming." draw={(ctx, { width, height }) => drawWell(ctx, picture(), width, height, { moments: [], now: 0, tick: 90, still: true })} />;
}
