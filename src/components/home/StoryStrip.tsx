/**
 * Home's one Ranked strip, under the hero (30 Dec 2026; docs/rated/story.md): a rival who is online, else the season's
 * final week, else a game a step from a star, else the moment of the week. Only where Ranked is open to this player.
 */
import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { FitText } from "@/components/app/FitText";
import { GameArt, PlateDisc } from "@/components/career/CareerParts";
import { MomentPicture } from "@/components/story/MomentArt";
import { Emb, Stars, Strip, StoryName } from "@/components/story/StoryParts";
import { Button, Skeleton } from "@/design/components";
import { nameplateName } from "@/design/identity/nameplate";
import { ukDay, ukMidnight } from "@/lib/pass/ukDays";
import { weekStartOf } from "@/lib/pass/weekly";
import { readPlayCards, writePlayCards } from "@/lib/playCards";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { finishKey, gameName, homeStrip, leadText, leftText, momentTitle, type HomeStrip } from "@/lib/rated/story";
import { useStory } from "@/lib/rated/storyApi";

import { openFromHome } from "./HomeSections";

export interface StripState {
  settled: boolean;
  strip: HomeStrip | null;
}
/** The strip, and once after a season ends, its story: opened from Home, unless a room is waiting on them. */
export function useStoryStrip(account: string, busy: boolean): StripState {
  const router = useRouter();
  const open = useRatedPlayOpen();
  const { answer } = useStory(open);
  const [now] = useState(() => Date.now());
  const story = answer?.ok ? answer.story : null;
  // Whether Ranked is open isn't known at once: a reserved strip waits for it a moment, then gives way.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 4000);
    return () => window.clearTimeout(t);
  }, []);
  const settled = open ? answer !== null : account === "guest" || waited;
  const strip = useMemo(() => (story ? homeStrip(story, now, ukMidnight(weekStartOf(ukDay(now))), nameplateName) : null), [story, now]);
  useEffect(() => {
    if (!settled) return;
    if ((readPlayCards().story ?? false) !== !!strip) writePlayCards({ story: !!strip });
  }, [settled, strip]);
  const ended = story?.finishes.find((f) => !f.seen) ?? null;
  const key = ended && ended === story?.finishes[0] ? finishKey(ended) : null;
  useEffect(() => {
    if (key && !busy) openFromHome(router, "/career", { season: key, told: "1" });
  }, [key, busy, router]);
  return { settled, strip };
}

export function StoryStrip({ strip, pending }: { strip: HomeStrip | null; pending: boolean }) {
  const router = useRouter();
  const [now] = useState(() => Date.now());
  if (!strip) return pending ? <Skeleton kind="row" height={76} /> : null;
  const go = (search: Record<string, string>) => openFromHome(router, "/career", search);
  if (strip.kind === "rival") {
    const { rival, friend } = strip;
    return (
      <Strip
        name="rival"
        art={<PlateDisc player={rival.them} size={48} />}
        title={<StoryName player={rival.them} />}
        line={
          <>
            <i className="sy-on" role="img" aria-label="Online" />
            <FitText>{leadText(rival)}</FitText>
          </>
        }
        {...(friend
          ? {
              end: (
                <Button variant="secondary" size={44} onClick={() => openFromHome(router, "/challenge", { friend: friend.id, friendName: friend.name })} data-story-challenge>
                  Challenge
                </Button>
              ),
            }
          : { onOpen: () => go({ tab: "rivals" }), spoken: `${nameplateName(rival.them)} is online. ${leadText(rival)}` })}
      />
    );
  }
  if (strip.kind === "season") {
    const { season, target } = strip;
    const left = leftText(season, now);
    return <Strip name="season" art={<Emb tier={season.tier?.tier ?? "spark"} size={48} />} title={<FitText>{target}</FitText>} line={<FitText>{left ? `${season.name}, ${left.toLowerCase()}` : season.name}</FitText>} onOpen={() => go({ season: "now" })} />;
  }
  if (strip.kind === "star") {
    const { game, next } = strip;
    return (
      <Strip
        name="star"
        art={<GameArt type={game.type} size={48} />}
        title={<FitText>{next.title}</FitText>}
        line={
          <>
            <Stars earned={game.earned} />
            <FitText>{gameName(game.type)}</FitText>
          </>
        }
        onOpen={() => go({ game: game.type })}
      />
    );
  }
  return (
    <Strip
      name="moment"
      art={
        <span className="sy-strip-shot">
          <MomentPicture type={strip.moment.type} />
        </span>
      }
      title={<FitText>{momentTitle(strip.moment)}</FitText>}
      line={<FitText>Your moment of the week</FitText>}
      onOpen={() => go({ moment: strip.moment.id })}
    />
  );
}
