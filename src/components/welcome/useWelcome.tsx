/**
 * The first-time welcome on the Practice screen (docs/welcome.md): which of its screens is up, over the round Practice deals,
 * times and has marked as any other. Null everywhere for everyone who isn't a brand new player.
 */
import { useNavigate, useRouter } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";

import { LoadingLine } from "@/design/components";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { loadPracticeRound } from "@/components/practice/practiceRound";
import { loadBox } from "@/components/roundEnd/useRoundEndSequence";
import { loadGameDef } from "@/lib/duel/gameLoader";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { agreeByPlaying } from "@/components/beta/TermsGate";
import { markWelcomeDone, WELCOME_GAMES, WELCOME_LEVEL, welcomeAtDoor, welcomeDrawn, welcomePutOff, type WelcomeKind } from "@/lib/firstOpen";
import type { Level } from "@/lib/levels/levels";
import { playCueSlot } from "@/lib/sound";

import { loadedWelcome, loadWelcome } from "./welcomeScreens";
import type { NextCard } from "./WelcomeNext";

export type WelcomeStep = "choice" | "try" | "play" | "name" | "next";

export interface WelcomeInput {
  step: WelcomeStep | null;
  setStep: (step: WelcomeStep | null) => void;
  /** The address asks for the choice (?first=1). */
  asked: boolean;
  stage: "list" | "loading" | "intro" | "puzzle" | "reveal" | "offline" | "noclock";
  type: PuzzleType | null;
  puzzle: PuzzleData | null;
  /** The first game's stored score, once the server has sent it. */
  score: number | null;
  /** Why the last deal didn't come. */
  notice: string | null;
  load: (type: PuzzleType, quick: boolean, level: Level) => Promise<void>;
  /** The same deal, asked for again. */
  again: () => void;
  beginRound: () => void;
  /** Clears the finished round away. */
  endRound: () => void;
}

const kindOf = (type: PuzzleType | null): WelcomeKind => (type === WELCOME_GAMES.arcade ? "arcade" : "puzzle");
const LINKS: Record<Exclude<NextCard, "daily">, string> = { friends: "/rooms", ranked: "/rated" };

const quietly = (work: Promise<unknown>) => void work.catch(() => undefined);

export function useWelcome(w: WelcomeInput): { screen: ReactNode; over: ReactNode } {
  const { step, setStep, asked, stage } = w;
  const navigate = useNavigate();
  const router = useRouter();
  const [parts, setParts] = useState(loadedWelcome);
  const [kind, setKind] = useState<WelcomeKind>("puzzle");
  const [next, setNext] = useState<{ name: string; cards: NextCard[] }>({ name: "", cards: [] });
  const home = useCallback(() => void navigate({ to: "/", replace: true }), [navigate]);

  // The welcome's own code. Without it (a dropped connection, or a version that has just been replaced) the app opens as usual.
  const waiting = step !== null && parts === null;
  useEffect(() => {
    if (!waiting) return;
    let here = true;
    loadWelcome().then(
      (m) => here && setParts(m),
      () => {
        if (!here) return;
        welcomeDrawn();
        welcomePutOff();
        setStep(null);
        home();
      },
    );
    return () => {
      here = false;
    };
  }, [waiting, setStep, home]);

  // Only a device that is owed the choice sees it: the address on its own opens Home.
  useEffect(() => {
    if (asked && step === null && welcomeAtDoor({ pathname: "/", search: "" })) setStep("choice");
    else if (asked && step === null) home();
    // Dealt: the address is Practice's own again, so a reload is an ordinary one.
    else if (asked && step !== "choice") void navigate({ to: "/practice", search: {}, replace: true });
  }, [asked, step, setStep, home, navigate]);

  // A round with no finish of its own to hold up behind the name (its box never came): the name on a plain screen.
  const past = step === "play" && (stage === "reveal" || stage === "offline");
  // Left from the game's own menu, before it was over: the app as it is, and the name waits for a room to ask.
  const left = step === "play" && stage === "list";
  useEffect(() => {
    if (past) setStep("name");
    else if (left) setStep(null);
  }, [past, left, setStep]);

  const drawn = useCallback(() => {
    welcomeDrawn();
    // Both games' code, the round's screens and its result box, while the player looks at the cards: from the deal on, the
    // first game can lose its connection and still be played, finished and named.
    // Let the browser show the choice before compiling the two games.
    // A tap can still import the selected game immediately through w.load.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!document.querySelector('[data-welcome="choice"]')) return;
      const screens = loadedWelcome();
      if (screens) quietly(screens.loadLesson());
      quietly(loadPracticeRound());
      quietly(loadBox());
      quietly(loadGameDef(WELCOME_GAMES.puzzle));
      quietly(loadGameDef(WELCOME_GAMES.arcade));
    }));
  }, []);

  if (step === null) return { screen: asked ? <PhoneShell skin="play" bare>{null}</PhoneShell> : null, over: null };
  if (!parts) return { screen: <PhoneShell skin="play" bare>{null}</PhoneShell>, over: null };

  const { WelcomeChoice, WelcomeTry, WelcomeName, WelcomeNext } = parts;
  if (step === "choice")
    return {
      screen: (
        <WelcomeChoice
          loading={stage === "loading" ? kindOf(w.type) : null}
          notice={w.notice ? "Couldn’t get your game. Check your signal, then try again." : null}
          onPick={(picked) => {
            playCueSlot("moment.onboarding.swipe");
            setKind(picked);
            // The line under the cards is the terms: the tap agrees (a phone refused for its age is told so by Practice).
            agreeByPlaying();
            void w.load(WELCOME_GAMES[picked], true, WELCOME_LEVEL);
          }}
          onAgain={w.again}
          // Still owed: a code that doesn't work, or a room that never starts, brings them back to this choice.
          onRoom={() => void navigate({ to: "/rooms" })}
          onSkip={() => {
            markWelcomeDone();
            setStep(null);
            home();
          }}
          onSignIn={() => void navigate({ to: "/account", search: { from: "/practice?first=1" } as never })}
          onDrawn={drawn}
        />
      ),
      over: null,
    };
  if (step === "try" && w.puzzle)
    return {
      screen: (
        <Suspense fallback={<PhoneShell skin="play" bare><LoadingLine label="Getting your game" size={24} /></PhoneShell>}>
          <WelcomeTry
            kind={kind}
            puzzle={w.puzzle}
            onGo={() => {
              w.beginRound();
              setStep("play");
            }}
          />
        </Suspense>
      ),
      over: null,
    };
  if (step === "name") {
    const sheet = (
      <WelcomeName
        score={w.score}
        onKeep={(name, cards) => {
          playCueSlot("moment.onboarding.swipe");
          setNext({ name, cards });
          w.endRound();
          setStep("next");
        }}
      />
    );
    return stage === "puzzle" ? { screen: null, over: sheet } : { screen: <PhoneShell skin="play" bare>{sheet}</PhoneShell>, over: null };
  }
  if (step === "next")
    return {
      screen: (
        <WelcomeNext
          name={next.name}
          cards={next.cards}
          onHome={home}
          onOpen={(card) => {
            // Home goes in beneath, so Back from there is Home and never the welcome.
            router.history.replace("/");
            router.history.flush();
            if (card === "daily") void navigate({ to: "/daily", search: { kind } as never, state: { fromPlayTab: true } as never });
            else void navigate({ to: LINKS[card] as never, state: { fromPlayTab: true } as never });
          }}
        />
      ),
      over: null,
    };
  return { screen: null, over: null };
}
