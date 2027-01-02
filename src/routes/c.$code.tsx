import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { FinishedGameCounter, SaveProgressOffer } from "@/components/account/SaveProgress";
import { nameOrGenerated } from "@/components/account/generatedName";
import { ErrorState } from "@/components/app/ErrorState";
import { LoadFailed } from "@/components/app/LoadFailed";
import type { ChallengeGhost } from "@/components/async/AsyncRun";
import { AsyncRun, useRunWarm, warmAsyncRun } from "@/components/async/runScreens";
import { TermsLine, agreeByPlaying } from "@/components/beta/TermsGate";
import { linkHead } from "@/lib/share/linkHead";
import { ageRefused } from "@/lib/beta/terms";
import { UNDER_AGE_MESSAGE } from "@/lib/account/age";
import { challengeCard } from "@/components/challenge/ChallengeShare";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { gameSeconds, gameTag } from "@/components/games/gameMeta";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { ShareResultButton } from "@/components/share/ShareResultButton";
import { APP_URL } from "@/config/appUrl";
import { Button, GameTile, Icon, LiveWord, LoadingMark, Panel, SkeletonPage } from "@/design/components";
import { useAccount, useAccountName } from "@/lib/account/accountApi";
import { APP_NAME } from "@/lib/brand";
import { puzzleName } from "@/lib/duel/catalogue";
import { challengeCodeFrom } from "@/lib/duel/challenge";
import { challengeFromResult, oneGameInfo, startChallenge } from "@/lib/duel/challengeApi";
import { noteChallengeOpened, noteMyChallenge } from "@/lib/duel/challengeRecord";
import {
  HIDDEN_CHALLENGER,
  oneGameHeadline,
  oneGameLink,
  oneGameOutcome,
  type OneGameInfo,
} from "@/lib/duel/oneGameChallenge";
import { PLAYER_COLOURS, rememberedLook } from "@/lib/duel/playerLook";
import { getStoredName, setStoredName } from "@/lib/duel/session";
import type { PuzzleType } from "@/lib/duel/types";
import { topTier } from "@/lib/results/tiers";
import { seatColour, sharePlayer } from "@/lib/share/roomShare";
import { unlockAudio } from "@/lib/sound";

/**
 * The challenge link (stage 8 PR 8; Joe's plan v5): /c/<CODE> opens one game's challenge at once, with no sign-up (the
 * device's guest session, as every room link): the challenger and their score, the game, Play; then the same deal on
 * the friend challenge's own async path, the challenger's score raced as a ghost; then who won, and "Challenge them
 * back" with the card after beating someone. The beta terms are a line under Play (playing agrees).
 */
export const Route = createFileRoute("/c/$code")({
  ssr: false,
  head: ({ params }) => ({
    meta: [
      { title: `${APP_NAME} challenge` },
      ...linkHead("oneGame", `/c/${params.code}`),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OneGameRoute,
});

function OneGameRoute() {
  return (
    <OnlineOnly body="Challenges need a connection. Practice still works.">
      <OneGameScreen />
    </OnlineOnly>
  );
}

type Found = Extract<OneGameInfo, { found: true }>;
type Mode =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "failed" }
  | { kind: "landing"; info: Found }
  | { kind: "run"; info: Found }
  | { kind: "done"; info: Found };

const challengerName = (info: Found) => info.challenger?.name ?? HIDDEN_CHALLENGER;

function OneGameScreen() {
  const router = useRouter();
  const { code: raw } = Route.useParams();
  const code = challengeCodeFrom(raw);
  const [mode, setMode] = useState<Mode>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accountName = useAccountName();
  useRunWarm();

  const load = useCallback(async () => {
    if (!code) return setMode({ kind: "missing" });
    setMode((current) => (current.kind === "failed" ? { kind: "loading" } : current));
    try {
      const info = await oneGameInfo(code, noteChallengeOpened(code));
      // A refused or failed lookup is not "not found" (journeys B5): it can be tried again.
      if (!info.found) return setMode({ kind: info.limited ? "failed" : "missing" });
      setMode(info.state === "done" && !info.isCreator ? { kind: "done", info } : { kind: "landing", info });
    } catch {
      setMode({ kind: "failed" });
    }
  }, [code]);
  useEffect(() => void load(), [load]);

  const home = () => void router.navigate({ to: "/", replace: true });

  const play = async (info: Found) => {
    warmAsyncRun();
    unlockAudio();
    if (ageRefused()) return setError(UNDER_AGE_MESSAGE);
    setBusy(true);
    setError(null);
    // No name box: the account's username, else the device's stored or a generated name (one tap to play).
    const name = (accountName ?? nameOrGenerated(getStoredName())).trim() || "Player";
    const look = rememberedLook();
    try {
      const started = await startChallenge(info.code, name, { colour: look.colour ?? null, icon: look.icon ?? null });
      if (!started.ok) return setError(started.message);
      // Agreed once the game is really on its way: a link that has died asks nobody to agree to anything.
      agreeByPlaying();
      setStoredName(name);
      setMode({ kind: "run", info });
    } catch {
      setError("Can’t reach us. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (mode.kind === "loading") return <SkeletonPage label="Loading the challenge" />;
  if (mode.kind === "failed")
    return (
      <PhoneShell skin="room">
        <LoadFailed
          title="Couldn’t open this challenge"
          body="Check your signal, then try again."
          code="challenge_lookup_failed"
          onRetry={() => void load()}
        />
      </PhoneShell>
    );
  if (mode.kind === "missing")
    return (
      <ErrorState
        title="Challenge not found"
        body="That challenge link doesn’t work. Check it, or play something else."
      />
    );
  const info = mode.info;
  if (mode.kind === "run") {
    const look = rememberedLook();
    const ghost: ChallengeGhost = {
      name: challengerName(info),
      score: info.score,
      colour: seatColour(info.challenger?.colour) ?? PLAYER_COLOURS[1]!.hex,
      myColour: PLAYER_COLOURS[look.colour ?? 0]?.hex ?? PLAYER_COLOURS[0]!.hex,
    };
    return (
      <AsyncRun
        roomId={info.roomId}
        title="Challenge"
        ghost={ghost}
        onDone={() => void load()}
        leave={
          <button
            type="button"
            onClick={home}
            className="press tap-target -ml-2 flex items-center gap-1 px-2 font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground"
          >
            <Icon name="back" size={18} className="-m-px" /> Play
          </button>
        }
      />
    );
  }
  if (mode.kind === "done") return <OneGameDone info={info} onHome={home} />;
  return <OneGameLanding info={info} busy={busy} error={error} onPlay={() => void play(info)} onHome={home} />;
}

/** The landing: who challenged you, their score, the game, Play, and the terms line. */
function OneGameLanding({
  info,
  busy,
  error,
  onPlay,
  onHome,
}: {
  info: Found;
  busy: boolean;
  error: string | null;
  onPlay: () => void;
  onHome: () => void;
}) {
  const type = info.type as PuzzleType;
  const game = puzzleName(type);
  const name = challengerName(info);
  const tag = gameTag(type);
  const open = info.state === "play" || info.state === "continue";
  return (
    <PhoneShell skin="room">
      <div data-one-game="landing" data-state={info.state} className="jz-one-game">
        <Panel className="jz-one-game-card">
          <div className="jz-one-game-who">
            {info.challenger ? (
              <PlayerBadge look={{ colour: info.challenger.colour ?? 0, icon: null }} name={name} size={56} />
            ) : null}
            <p data-one-game-from className="jz-one-game-from">
              {info.isCreator ? "Your challenge" : `${name} challenged you`}
            </p>
          </div>
          <p data-one-game-score className="jz-one-game-big">
            {info.score} on {game}
          </p>
          <p className="jz-one-game-sub">Same game, same deal. Can you beat it?</p>
          {open && !info.isCreator ? (
            <p data-one-game-how className="jz-one-game-sub">
              One go at one game. {name} doesn’t need to be online.
            </p>
          ) : null}
          <div className="jz-one-game-tile">
            <GameTile type={type} size="m" />
            <div className="jz-one-game-meta">
              <span className="jz-one-game-name">{game}</span>
              <span className="jz-one-game-line">
                {tag.label} · {gameSeconds(type, info.level)} s
              </span>
            </div>
          </div>
        </Panel>
        {info.isCreator ? (
          <ShareResultButton
            input={{ title: `${APP_NAME} challenge`, lines: [`I scored ${info.score} on ${game}. Can you beat it?`], link: oneGameLink(APP_URL, info.code) }}
            card={challengeCard({ link: oneGameLink(APP_URL, info.code), kind: "invite", total: info.score, rounds: 1, place: null, games: [type], top: [], player: info.challenger ? sharePlayer(name, seatColour(info.challenger.colour), false) : null })}
            cardName={info.code}
            linkPrefix="\n"
          />
        ) : open ? (
          <div className="jz-one-game-play">
            <Button variant="gold" block data-one-game-play disabled={busy} onClick={onPlay}>
              {busy ? <LoadingMark label="Loading" /> : info.state === "continue" ? `Continue ${game}` : `Play ${game}`}
            </Button>
            <TermsLine />
            {error ? (
              <p role="alert" className="jz-one-game-error">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="jz-one-game-play">
            <p data-one-game-closed className="jz-one-game-sub">
              {info.state === "full" ? "This challenge is full." : "This challenge has ended."}
            </p>
            <Button variant="secondary" block onClick={onHome}>
              Play something else
            </Button>
          </div>
        )}
      </div>
    </PhoneShell>
  );
}

/** The result: who won and by how much, then "Challenge them back" and Share, then saving progress for a guest. */
function OneGameDone({ info, onHome }: { info: Found; onHome: () => void }) {
  const account = useAccount();
  const [saving, setSaving] = useState(false);
  const type = info.type as PuzzleType;
  const game = puzzleName(type);
  const name = challengerName(info);
  const mine = info.myScore ?? 0;
  const outcome = oneGameOutcome(mine, info.score);
  const tier = topTier(mine);
  const tierLine = tier ? tier.word : null;
  const look = rememberedLook();
  const me = useMemo(
    () => sharePlayer(account.kind === "account" ? (account.username ?? "Player") : getStoredName() || "Player", seatColour(look.colour), false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account.kind],
  );
  return (
    <PhoneShell skin="room">
      <FinishedGameCounter gameKey={`challenge:${info.code}`} from="challenge" />
      <div data-one-game="done" data-won={outcome.won ? "" : undefined} className="jz-one-game">
        <Panel className="jz-one-game-card">
          <h1 data-one-game-headline className="jz-one-game-headline">
            {outcome.won ? <LiveWord text={oneGameHeadline(mine, info.score, name)} /> : oneGameHeadline(mine, info.score, name)}
          </h1>
          <p data-one-game-scores className="jz-one-game-big">
            You {mine} – {info.score} {name}
          </p>
          <p className="jz-one-game-sub">
            {[outcome.level ? null : `By ${outcome.by}`, tierLine, `on ${game}`].filter(Boolean).join(" · ")}
          </p>
        </Panel>
        <div className="jz-one-game-play">
          <ChallengeBack info={info} mine={mine} me={me} />
          {account.kind !== "account" ? (
            <Button variant="quiet" block data-one-game-save onClick={() => setSaving(true)}>
              Save your progress
            </Button>
          ) : null}
          <Button variant="quiet" block onClick={onHome}>
            Play more
          </Button>
        </div>
      </div>
      {saving ? <SaveProgressOffer onClose={() => setSaving(false)} /> : null}
    </PhoneShell>
  );
}

/**
 * "Challenge Sam back": the first tap makes (or finds) a challenge from this player's own result on this one (the same
 * deal, their score to beat); then its Share, with the card after beating someone when they won.
 */
function ChallengeBack({ info, mine, me }: { info: Found; mine: number; me: ReturnType<typeof sharePlayer> }) {
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "ready"; code: string } | { kind: "error"; message: string }>({
    kind: "idle",
  });
  const type = info.type as PuzzleType;
  const name = challengerName(info);
  const game = puzzleName(type);
  if (state.kind === "ready") {
    const link = oneGameLink(APP_URL, state.code);
    const won = mine > info.score;
    const card = won
      ? challengeCard({ link, kind: "result", total: mine, rounds: 1, place: 1, games: [type], top: [{ place: 2, name, total: info.score }], player: me })
      : challengeCard({ link, kind: "invite", total: mine, rounds: 1, place: null, games: [type], top: [], player: me });
    return (
      <div data-one-game-back="ready" className="flex">
        <ShareResultButton
          label={`Send to ${name}`}
          input={{ title: `${APP_NAME} challenge`, lines: [`I scored ${mine} on ${game}. Can you beat it?`], link }}
          card={card}
          cardName={state.code}
          linkPrefix="\n"
        />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <Button
        variant="gold"
        block
        data-one-game-back={state.kind}
        disabled={state.kind === "busy"}
        onClick={() => {
          setState({ kind: "busy" });
          const look = rememberedLook();
          void challengeFromResult({ kind: "challenge", ref: info.roomId }, getStoredName() || "Player", {
            colour: look.colour ?? null,
            icon: look.icon ?? null,
          }).then(
            (made) => {
              if (!made.ok) return setState({ kind: "error", message: made.message });
              noteMyChallenge(made.code);
              setState({ kind: "ready", code: made.code });
            },
            () => setState({ kind: "error", message: "Can’t reach us. Try again." }),
          );
        }}
      >
        {state.kind === "busy" ? <LoadingMark label="Loading" /> : `Challenge ${name} back`}
      </Button>
      {state.kind === "error" ? (
        <p role="alert" className="jz-one-game-error">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
