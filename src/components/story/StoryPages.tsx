/** Ranked story's full pages, over the career page (/career?season= ?game= ?moments ?moment=), with what each one does. */
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { goToTab } from "@/components/app/AppTabBar";
import { CareerHead } from "@/components/career/CareerParts";
import { APP_URL } from "@/config/appUrl";
import { EmptyState, SkeletonPage } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { isRanked } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { prefersReducedMotion } from "@/lib/motion";
import { backOrHome } from "@/lib/nav/appBack";
import { gamePageHref } from "@/lib/nav/gamePage";
import { finishKey, finishShareLines, momentTitle, type MyStory, type SeasonFinish, type StorySearch } from "@/lib/rated/story";
import { momentLink, saveMoment, storySeen, useMoment, useStory } from "@/lib/rated/storyApi";
import { shareResult, type ShareOutcome } from "@/lib/share/shareResult";

import { GamePage } from "./Mastery";
import { MomentPage, MomentsPage } from "./Moments";
import { PastSeasonsPage, SeasonFinishPage, SeasonPage, SeasonStory } from "./Seasons";

const WORDS: Record<ShareOutcome, string | null> = { shared: null, cancelled: null, copied: "Link copied", failed: "Try again" };
/** A share button's word for the two seconds after it. */
function useWord(): [string | null, (w: string | null) => void] {
  const [word, setWord] = useState<string | null>(null);
  useEffect(() => {
    if (!word) return;
    const t = window.setTimeout(() => setWord(null), 2000);
    return () => window.clearTimeout(t);
  }, [word]);
  return [word, setWord];
}

function Say({ title, body, action, onBack }: { title: string; body: string; action?: () => void; onBack: () => void }) {
  return (
    <div className="cr-page" data-story="none">
      <CareerHead title="Career" onBack={onBack} />
      <EmptyState layout="card" {...(action ? { tone: "alert" as const } : {})} title={title} body={body} action={action ? { label: "Try again", onClick: action } : { label: "Back", onClick: onBack }} />
    </div>
  );
}

export function StoryPages({ search, open }: { search: StorySearch; open: boolean }) {
  const router = useRouter();
  const { answer, retry } = useStory(open);
  const [now] = useState(() => Date.now());
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 5000);
    return () => window.clearTimeout(t);
  }, []);
  const onBack = () => backOrHome(router as never, "/career");
  if (!open && waited) return <Say title="Not available" body="This page is part of Ranked, which isn’t open to you yet." onBack={onBack} />;
  if (!answer) return <SkeletonPage label="Loading your season" rows={6} />;
  if (!answer.ok)
    return answer.reason === "closed" ? (
      <Say title="Not available" body="This page is part of Ranked, which isn’t open to you yet." onBack={onBack} />
    ) : (
      <Say title="Couldn’t load it" body={answer.reason === "busy" ? "That’s a lot of looks at once. Try again in a minute." : "This page didn’t load. Try again."} action={retry} onBack={onBack} />
    );
  return <Page key={`${search.season ?? ""}/${search.game ?? ""}/${search.moment ?? ""}`} story={answer.story} search={search} nowMs={now} onBack={onBack} />;
}

function Page({ story, search, nowMs, onBack }: { story: MyStory; search: StorySearch; nowMs: number; onBack: () => void }) {
  const router = useRouter();
  const to = (page: StorySearch, replace = false) => {
    window.scrollTo(0, 0);
    void router.navigate({ to: "/career", search: page as never, replace });
  };
  const tier = story.season?.tier?.tier ?? null;
  const find = () => goToTab(router, "profile", "play");
  if (search.moment) return <OneMoment id={search.moment} story={story} nowMs={nowMs} onBack={onBack} />;
  if (search.moments) return <MomentsPage moments={story.moments} tier={tier} season={story.season} nowMs={nowMs} onOpen={(moment) => to({ moment })} onBack={onBack} />;
  if (search.game) {
    const game = story.games.find((g) => g.type === search.game) ?? { type: search.game, earned: [], open: ["easy", "normal", "hard"], ranked: isRanked(search.game as PuzzleType), masterWins: 0, count: 0, average: null, move: null, scores: [], top: null, friends: [] };
    return (
      <GamePage
        game={game}
        tier={tier}
        onBack={onBack}
        onAll={() => void router.navigate({ to: "/career", search: { tab: "games" } as never })}
        onPlay={(next) => (next && next.level === null ? find() : void router.navigate({ href: gamePageHref(game.type) } as never))}
      />
    );
  }
  const past = { season: story.season, finishes: story.finishes, onNow: () => to({ season: "now" }), onFinish: (f: SeasonFinish) => to({ season: finishKey(f) }) };
  if (search.season === "all") return <PastSeasonsPage {...past} tier={tier ?? story.finishes[0]?.tier ?? null} onBack={onBack} />;
  if (search.season === "now" && story.season) return <SeasonPage season={story.season} nowMs={nowMs} onBack={onBack} onPlay={find} />;
  const finish = story.finishes.find((f) => finishKey(f) === search.season);
  return finish ? <Finish finish={finish} story={story} told={!!search.told} nowMs={nowMs} onBack={onBack} onPast={() => to({ season: "all" })} /> : <Say title="No season here" body="Your finished seasons are on the career page." onBack={onBack} />;
}

function Finish({ finish, story, told, nowMs, onBack, onPast }: { finish: SeasonFinish; story: MyStory; told: boolean; nowMs: number; onBack: () => void; onPast: () => void }) {
  const [word, setWord] = useWord();
  // Told once: the next time it is the card alone.
  useEffect(() => {
    if (told && !finish.seen) void storySeen(finish.id, finish.startMs);
  }, [told, finish]);
  const props = {
    finish,
    me: story.me,
    onBack,
    onPast,
    shared: word,
    onShare: () => void shareResult({ title: APP_NAME, lines: finishShareLines(finish), link: APP_URL }).then((r) => setWord(WORDS[r] === "Link copied" ? "Copied" : WORDS[r])),
  };
  return told ? <SeasonStory {...props} nowMs={nowMs} still={prefersReducedMotion() || (typeof navigator !== "undefined" && navigator.webdriver === true)} /> : <SeasonFinishPage {...props} />;
}

function OneMoment({ id, story, nowMs, onBack }: { id: string; story: MyStory; nowMs: number; onBack: () => void }) {
  const detail = useMoment(id);
  const [busy, setBusy] = useState(false);
  const [word, setWord] = useWord();
  const [saved, setSaved] = useState<boolean | null>(null);
  if (detail === undefined) return <SkeletonPage label="Loading the moment" rows={5} />;
  if (!detail) return <Say title="Not available" body="This moment isn’t available." onBack={onBack} />;
  const isSaved = saved ?? story.moments.find((m) => m.id === id)?.pinned ?? detail.moment.pinned;
  return (
    <MomentPage
      detail={detail}
      nowMs={nowMs}
      saved={isSaved}
      onSave={() => {
        setSaved(!isSaved);
        void saveMoment(id, !isSaved).then((ok) => ok || setSaved(isSaved));
      }}
      onShare={(q) => {
        setBusy(true);
        void momentLink({ id, ...q })
          .then(async (made) => {
            if (!made.ok) return setWord("Try again");
            const link = `${APP_URL}/m/${made.code}`;
            setWord(WORDS[await shareResult({ title: APP_NAME, lines: [`${momentTitle(detail.moment)}.`], link, linkPrefix: detail.moment.clip ? "Watch: " : "See it: " })]);
          })
          .finally(() => setBusy(false));
      }}
      busy={busy}
      word={busy ? "Making the link" : word}
      onBack={onBack}
    />
  );
}
