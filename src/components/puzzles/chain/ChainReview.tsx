import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  chainBlockOf,
  chainBoardIndex,
  chainRequiredAt,
  chainReversedAt,
  chainRules,
  type ChainReplay,
  type ChainTap,
} from "@/lib/duel/chain";
import type { ChainPuzzleData, ChainRuleItem } from "@/lib/duel/types";
import { RevealPanel, RevealNumbers } from "../SpeedRevealKit";
import { ChainLinks, LINK_DEFS } from "./ChainCharms";
import { charmUrl } from "./charmArt";

function Gem({ item, caption }: { item: ChainRuleItem; caption: string }) {
  return (
    <span className="flex min-w-0 flex-col items-center">
      <img
        width={66}
        height={70}
        src={charmUrl(item.shape, item.colour, false)}
        alt={item.colour.toLowerCase() + " " + item.shape}
      />
      <span className="sr-caption">{caption}</span>
    </span>
  );
}

/** On a clean run row times run from the previous row's last link (or Go),
 * including the time to scan the layout. Ignored taps don't advance a row. */
function BestRow({
  p,
  taps,
  replay,
}: {
  p: ChainPuzzleData;
  taps: ChainTap[];
  replay: ChainReplay;
}) {
  const block = chainBlockOf(p);
  const hits = taps.filter((_, i) => replay.recover?.outcomes[i] === "ok");
  const times: number[] = [];
  for (let i = block - 1; i < hits.length; i += block)
    times.push(hits[i]!.t - (hits[i - block]?.t ?? 0));
  if (!times.length) {
    const item = chainRequiredAt(p, replay.links);
    return item ? <Gem item={item} caption="Next match" /> : null;
  }
  const ms = Math.min(...times),
    row = times.indexOf(ms);
  return (
    <RevealPanel
      testId="chain-row"
      title={"Fastest row · " + (row + 1) + " · " + (ms / 1000).toFixed(1) + " s"}
    >
      <div className="flex items-center justify-center gap-1">
        {Array.from({ length: block }, (_, i) => {
          const n = chainRequiredAt(p, row * block + i)!;
          return (
            <img
              key={i}
              className="min-w-0"
              width={52}
              height={56}
              alt={n.colour.toLowerCase() + " " + n.shape}
              src={charmUrl(n.shape, n.colour, false)}
            />
          );
        })}
      </div>
      {chainReversedAt(p, row * block) ? (
        <p className="sr-caption">Reversed row in tap order</p>
      ) : null}
    </RevealPanel>
  );
}

export function ChainReview({
  p,
  replay,
  taps,
}: {
  p: ChainPuzzleData;
  replay: ChainReplay;
  taps: ChainTap[];
}) {
  const [selected, select] = useState(0);
  const { snaps, best, wrong, lapses } = replay.recover!;
  const snap = snaps[selected];
  const total = chainRules(p).length;
  const block = chainBlockOf(p);
  const title =
    replay.links === total
      ? `${total} links complete`
      : `${Math.floor(replay.links / block)} of ${total / block} rows complete`;
  const needed = snap && chainRequiredAt(p, snap.link);
  const missed =
    snap && snap.node !== null ? p.boards[chainBoardIndex(snap.link, p)]?.[snap.node] : undefined;
  return (
    <div data-polish-reveal="chain" className="flex w-full flex-col items-center gap-2 pt-1">
      <RevealPanel title={title} testId="chain">
        <svg
          className="chain-reveal-links"
          data-chain-reveal-links=""
          viewBox="8 104 374 40"
          aria-hidden="true"
        >
          <defs dangerouslySetInnerHTML={LINK_DEFS} />
          <ChainLinks made={replay.links} falling={0} total={total} />
        </svg>
      </RevealPanel>
      <RevealNumbers
        testId="chain"
        items={[
          { id: "best", label: "Best run", value: best, tone: "gold" },
          { id: "wrong", label: "Wrong", value: wrong },
          { id: "slow", label: "Too late", value: lapses },
        ]}
      />
      {snap && needed ? (
        <RevealPanel
          title={"Link " + (snap.link + 1) + (chainReversedAt(p, snap.link) ? " · Reversed" : "")}
          testId="chain-break"
        >
          <div
            className="flex w-full items-center justify-center gap-6"
            data-chain-reveal-break=""
            aria-live="polite"
          >
            <Gem item={needed} caption="Needed" />
            {missed ? (
              <Gem item={missed} caption="You picked" />
            ) : (
              <span className="sr-caption">The ring ran out</span>
            )}
          </div>
          {snaps.length > 1 ? (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                aria-label="Previous break"
                className="grid size-11 place-items-center disabled:opacity-30"
                disabled={!selected}
                onClick={() => select(selected - 1)}
              >
                <ChevronLeft />
              </button>
              <span className="sr-caption">
                Break {selected + 1} of {snaps.length}
              </span>
              <button
                type="button"
                aria-label="Next break"
                className="grid size-11 place-items-center disabled:opacity-30"
                disabled={selected === snaps.length - 1}
                onClick={() => select(selected + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          ) : null}
        </RevealPanel>
      ) : (
        <BestRow p={p} taps={taps} replay={replay} />
      )}
    </div>
  );
}
