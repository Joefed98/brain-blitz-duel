/**
 * The interval (signed: round 2's three pictures, in round 3's look): three awards from the rounds so far, each with its
 * player's own run. The next one's picture is made out of sight while this one stands.
 */
import { lazy, Suspense, useEffect, useState } from "react";
import { ReplayBoundary } from "@/components/replay/ReplayBoundary";
import { posterUrl } from "@/components/games/PosterArt";
import type { CardPlayer } from "@/design/identity/card";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { clipFor, type Clip } from "@/lib/tv/show/best";
import { SLATE, WHITE } from "@/lib/tv/show/colours.data";
import { isPartyType } from "@/lib/party/catalogue";
import { awardWords, awardMs, type Award } from "@/lib/tv/show/interval";
import { mixHex } from "@/lib/tv/show/mix";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { pickMoments } from "@/lib/replay/moments";
import { at, Coin, Enter, Fit, paintOf } from "./parts";

const ShowRun = lazy(() => import("./ShowRun"));
/** The picture's place, its left end under the panel. */
const RIGHT = { x: 540, w: 1380 } as const;
const WIDE = 560;
type Load = (round: number, slot?: number) => Promise<ReplayRound | null>;

export default function Interval({ awards, since, load, still, player, nameOf, colourOf }: { awards: readonly Award[]; /** ms into it; null: not yet. */ since: number | null; load: Load | undefined; /** No runs on this screen. */ still: boolean; player: (slot: number, name: string) => CardPlayer; nameOf: (slot: number) => string; colourOf: (slot: number) => number }) {
  const each = awardMs(awards.length);
  const now = since === null ? -1 : Math.min(awards.length - 1, Math.floor(since / each));
  return (
    <section data-tv-moment={now >= 0 ? "interval" : undefined} data-tv-award={now >= 0 ? awards[now]!.kind : undefined}>
      {awards.map((award, i) =>
        i === now || i === now + 1 ? (
          <div key={i} style={{ visibility: i === now ? undefined : "hidden" }}>
            <Scene award={award} since={i === now ? since! - i * each : null} each={each} i={i} of={awards.length} load={still ? undefined : load} player={player} nameOf={nameOf} colourOf={colourOf} />
          </div>
        ) : null,
      )}
    </section>
  );
}

function Scene({ award, since, each, i, of, load, player, nameOf, colourOf }: { award: Award; since: number | null; each: number; i: number; of: number; load: Load | undefined; player: (slot: number, name: string) => CardPlayer; nameOf: (slot: number) => string; colourOf: (slot: number) => number }) {
  const name = nameOf(award.slot);
  const colour = PLAYER_COLOURS[colourOf(award.slot)]!.hex;
  const paint = paintOf(colourOf(award.slot));
  const { label, figure, line } = awardWords(award, puzzleInfo(award.type).name, nameOf);
  const on = since !== null;
  const [came, setCame] = useState<number | null>(null);
  if (on && came === null) setCame(since);
  return (
    <>
      <Picture award={award} since={since} each={each} i={i} load={load} label={`${name}’s ${puzzleInfo(award.type).name}`} />
      <svg width={1920} height={1080} style={at(0, 0)} aria-hidden="true">
        <path d="M0 0H746L562 1080H0Z" fill={paint.hot} />
        <path d="M0 0H726L542 1080H0Z" fill={mixHex(colour, SLATE, 0.52)} />
      </svg>
      {came !== null ? (
        <>
          <Enter ms={0} since={came} style={at(72, 196)}>
            <Coin player={player(award.slot, name)} paint={paint} size={250} />
          </Enter>
          <Enter ms={80} since={came} style={at(72, 482, WIDE, 120, { display: "flex", alignItems: "center" })}>
            <Fit text={name} width={WIDE} size={112} wide={115} className="tvs-wide-type" />
          </Enter>
          <Enter ms={160} since={came} style={at(72, 618, WIDE)}>
            <p className="tvs-award" style={{ color: mixHex(colour, WHITE, 0.72) }}>
              {label}
            </p>
          </Enter>
          <Enter ms={240} since={came} style={at(72, 676, WIDE - 40, 120, { display: "flex", alignItems: "center" })}>
            <Fit text={figure} width={WIDE - 60} size={award.kind === "climb" ? 78 : 120} wide={120} className="tvs-wide-type" />
          </Enter>
          <Enter ms={320} since={came} style={at(72, 812, 500)}>
            <p className="tvs-award-line">{line}</p>
          </Enter>
        </>
      ) : null}
      {of > 1 ? (
        <div className="tvs-bars" style={at(72, 1010)} aria-hidden="true">
          {Array.from({ length: of }, (_, b) => (
            <i key={b} data-on={b === i ? "" : undefined} />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** Their run, round its best moment, in the game's own picture until it is there; a puzzle or a board has the picture alone. */
function Picture({ award, since, each, i, load, label }: { award: Award; since: number | null; each: number; i: number; load: Load | undefined; label: string }) {
  const [run, setRun] = useState<ReplayRound | null>(null);
  const [there, setThere] = useState(false);
  const poster = isPartyType(award.type) ? `/party/${award.type}.webp` : posterUrl(award.type);
  const wanted = !!load && arcadeGroupOf(award.type) !== null;
  useEffect(() => {
    if (!wanted) return;
    let on = true;
    void load!(award.round, award.slot).then((got) => on && setRun(got?.winner?.answer ? got : null), () => undefined);
    return () => {
      on = false;
    };
  }, [wanted, award.round, award.slot]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (ready: { moments: Parameters<typeof pickMoments>[0]; timeline: { endTick: number } }): Clip => {
    const ticks = Math.round((each * 60) / 1000);
    const { endTick } = ready.timeline;
    return clipFor(pickMoments(ready.moments, 1)[0]?.tick ?? endTick, endTick, ticks, Math.round(ticks / 2), 1);
  };
  return (
    <div data-tv-run={there ? award.slot : undefined} data-tv-award-made={there ? i + 1 : undefined} style={at(RIGHT.x, 0, RIGHT.w, 1080, { overflow: "hidden" })} data-skin-off="">
      {poster ? <img className="tvs-interval-still" src={poster} alt="" /> : null}
      {run ? (
        <ReplayBoundary>
          <Suspense fallback={null}>
            <div className="tvs-frame" style={at(0, 0, RIGHT.w, 1080, { borderRadius: 0, visibility: there ? undefined : "hidden" })}>
              <ShowRun round={run} clip={choose} since={since} width={RIGHT.w} height={1080} kept={0.2} label={label} onReady={(clip) => setThere(clip !== null)} />
            </div>
          </Suspense>
        </ReplayBoundary>
      ) : null}
    </div>
  );
}
