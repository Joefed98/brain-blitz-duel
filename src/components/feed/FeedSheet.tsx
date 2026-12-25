/**
 * A tapped row's sheet (the signed mockup's "tap"): who it is about, the game with the score to beat or the tier, one gold
 * action, then Later and, for a friend, their page.
 */
import { useRouter } from "@tanstack/react-router";

import { FitText } from "@/components/app/FitText";
import { GameIcon } from "@/components/app/GameIcon";
import { openFromHome } from "@/components/home/HomeSections";
import { Button, Sheet } from "@/design/components";
import type { PuzzleType } from "@/lib/duel/types";
import { feedWho, feedWords, type FeedRow } from "@/lib/feed/feed";
import { gamePageLink } from "@/lib/nav/gamePage";
import { unlockAudio } from "@/lib/sound";

import { FeedFace, gameName, TierEmblem } from "./FeedBits";

/** A name longer than this reads "See player" on its button. */
const SEE_NAME_MAX = 10;

export function FeedSheet({ row, now, onClose }: { row: FeedRow; now: number; onClose: () => void }) {
  const router = useRouter();
  const who = feedWho(row);
  if (!who) return null;
  const words = feedWords(row, now, gameName);
  const said = words.text.map((p) => p.t).join("");
  const game = "game" in row && row.game ? (row.game as PuzzleType) : null;
  const score = row.kind === "challenge" || row.kind === "king" || row.kind === "best" ? row.score : null;
  const friend = who.friend;
  const seeLabel = `See ${who.name.length > SEE_NAME_MAX ? "player" : who.name}`;
  const see = friend ? () => openFromHome(router, "/friends", { player: friend }) : null;
  const main: { label: string; run: () => void } | null =
    row.kind === "challenge"
      ? {
          label: "Play it now",
          run: () => {
            if (!row.one) return openFromHome(router, "/challenge", { code: row.code });
            unlockAudio();
            void router.navigate({ to: "/c/$code", params: { code: row.code }, state: { fromPlayTab: true } as never });
          },
        }
      : game
        ? { label: row.kind === "king" ? "Take the hill" : "Beat it", run: () => openFromHome(router, gamePageLink(game).to, gamePageLink(game).search) }
        : see
          ? { label: seeLabel, run: see }
          : null;
  const headline = game ? gameName(game) : row.kind === "tier" ? row.label : null;
  const tier = row.kind === "tier" || row.kind === "passed" ? row.tier : null;
  const figure = score ?? (row.kind === "tier" || row.kind === "passed" ? row.rating : row.kind === "result" ? row.score : null);
  const caption =
    row.kind === "challenge"
      ? row.one
        ? `Same board, same clock. ${who.name} scored`
        : words.sub
      : row.kind === "king"
        ? "This week’s hill. To beat"
        : row.kind === "best"
          ? row.mine !== null
            ? `This week’s hill. You have ${row.mine}`
            : "This week’s hill"
          : row.kind === "result"
            ? "Games won"
            : tier
              ? "Joulz Rating"
              : null;
  return (
    <Sheet onClose={onClose} title={`${who.name} ${said}`} className="fd-sheet" data={{ "data-feed-sheet": row.kind, "data-k": row.kind }} header={<></>}>
      <div className="fd-sheet-body">
        <div className="fd-sheet-who">
          <FeedFace who={who} size={56} />
          <div>
            <FitText as="h2" className="fd-sheet-name" min={14}>
              {who.name}
            </FitText>
            <p className="fd-sheet-when" data-wrap-ok>
              {sheetLine(row, said, now, words.sub)}
            </p>
          </div>
        </div>
        {headline || figure !== null ? (
          <div className="fd-sheet-game">
            {game ? <GameIcon type={game} size={84} /> : tier ? <TierEmblem tier={tier} size={84} /> : null}
            <div>
              {headline ? <h3 data-wrap-ok>{headline}</h3> : null}
              {caption ? <p data-wrap-ok>{caption}</p> : null}
              {figure !== null ? <b className="fd-huge">{typeof figure === "number" ? figure.toLocaleString("en-GB") : figure}</b> : null}
            </div>
          </div>
        ) : null}
        {main ? (
          <Button variant="gold" size={58} block onClick={main.run} data-feed-main="">
            {main.label}
          </Button>
        ) : null}
        <div className="fd-sheet-more" data-one={see && main?.run !== see ? undefined : ""}>
          <button type="button" className="fd-pill press" onClick={onClose}>
            Later
          </button>
          {see && main?.run !== see ? (
            <button type="button" className="fd-pill press" onClick={see}>
              {seeLabel}
            </button>
          ) : null}
        </div>
      </div>
    </Sheet>
  );
}

/** "Challenged you 2 min ago", "Is King of the Hill at Meteor". */
function sheetLine(row: FeedRow, said: string, now: number, sub: string): string {
  const base = row.kind === "challenge" ? "Challenged you" : said.charAt(0).toUpperCase() + said.slice(1);
  if (row.kind === "live" || !row.timed) return base;
  const when = sub.split(". ")[0]!;
  return `${base} ${when.charAt(0).toLowerCase()}${when.slice(1)}`;
}
