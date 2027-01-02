/**
 * Bans and picks on the room's TV (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md), while the players choose on their phones.
 *
 * - A room of two: Joe's signed board (13 Dec 2026, Wave 2 gallery 02-draft-a-tv): both players in the top corners, whose
 *   turn it is in their colour, the ring running down, and the seven games in a row with both players' averages.
 * - Three or more: the same twelve games the phones show, big, with the player to beat under each; everyone in the room
 *   along the foot, lighting up as they lock in; then the strikes, and the line-up with who picked what.
 *
 * It only ever shows what the phones have (format_state.draft), so who banned what in a bigger room is never on it.
 */
import type { CSSProperties } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { FitText } from "@/components/duel/formats/FitText";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { DUEL_TURN_MS, deciderLight, draftTurn } from "@/lib/duel/roomFormats/draft";
import { scoutAt, scoutBest } from "@/lib/duel/roomFormats/draftScout";
import { bestGame, duelCaption, duelTag, groupOutLine, groupTieLine, inLine, pickedBy, watchLine } from "@/lib/duel/roomFormats/draftView";
import { groupCardGapMs, groupSlashAt, groupTieLight, groupWindowMs } from "@/lib/duel/roomFormats/groupDraft";
import { useReducedMotion } from "@/lib/motion";
import type { TvView } from "@/lib/tv/tv";

interface Props {
  view: TvView;
  nowMs: number;
  player: (slot: number, name: string) => CardPlayer;
  looks: ReadonlyMap<number, PlayerLook>;
}

const sinceMs = (view: TvView, nowMs: number) => Math.max(0, nowMs - (view.phaseStartedAtMs ?? nowMs));

/** The header strip over a bigger room's draft; null for a room of two (its own top) and every other moment. */
export function tvDraftHead(view: TvView, nowMs: number): { context: string; title: string; leftMs: number | null } | null {
  if (!view.draft || !("group" in view.draft)) return null;
  const s = view.draft.group;
  const context = `The draft · ${view.players.length} players`;
  if (s.step === "out") return { context, title: "The bans are in", leftMs: null };
  if (s.step === "done") return { context, title: "The line-up", leftMs: null };
  const total = groupWindowMs(s.step);
  return { context, title: s.step === "ban" ? "Everybody, ban a game" : "Now pick a game", leftMs: Math.min(total, Math.max(0, total - sinceMs(view, nowMs))) };
}

export function TvDraft(props: Props) {
  const draft = props.view.draft;
  if (!draft) return null;
  return "duel" in draft ? <Duel {...props} state={draft.duel} /> : <Group {...props} state={draft.group} />;
}

const colourOf = (looks: Props["looks"], slot: number) => `var(--jz-player-${looks.get(slot)?.colour ?? 0})`;

function Duel({ view, nowMs, player, looks, state }: Props & { state: import("@/lib/duel/roomFormats/draft").DraftRoomState }) {
  const reduced = useReducedMotion();
  const done = view.phase === "draft_reveal";
  const t = sinceMs(view, nowMs);
  const nameOf = (slot: number) => view.players.find((p) => p.slot === slot)?.name ?? "Player";
  const light = done ? deciderLight(state, reduced ? Number.POSITIVE_INFINITY : t) : { on: null, landed: false };
  const turn = done ? null : draftTurn(state);
  // The seats keep their corners, whoever drafts first.
  const [a, b] = [...state.seats].sort((x, y) => x - y) as [number, number];
  const left = Math.min(DUEL_TURN_MS, Math.max(0, DUEL_TURN_MS - t));
  const title = turn ? `${nameOf(turn.slot)} ${turn.action === "ban" ? "bans" : "picks"}` : light.landed ? "Line-up set" : "The decider";
  const R = 52;
  const round = 2 * Math.PI * R;
  const side = (slot: number, end: "a" | "b") => {
    const best = bestGame(state.pool, state.pool, state.scout, slot);
    return (
      <div className="tvd-side" data-side={end}>
        <PlayerDisc player={player(slot, nameOf(slot))} size={96} />
        <div className="tvd-side-text">
          <FitText className="tvd-side-name" text={nameOf(slot)} />
          <FitText className="tvd-side-sub" text={best ? `Best at ${puzzleName(best.game)}, ${best.average}` : "No averages yet"} />
        </div>
      </div>
    );
  };
  return (
    <section
      data-tv-moment="draft"
      data-tv-draft="duel"
      data-fit-names=""
      className="tvd-duel"
      style={{ "--a": colourOf(looks, a), "--b": colourOf(looks, b) } as CSSProperties}
    >
      <div className="tvd-top">
        {side(a, "a")}
        <div className="tvd-mid">
          <span className="tvd-mid-sub">{duelCaption(view.picks)}</span>
          <FitText className="tvd-title" text={title} key={turn ? `${turn.slot}` : light.landed ? "set" : "draw"} />
        </div>
        {side(b, "b")}
      </div>
      <i className="tvd-turn" data-turn={turn ? (turn.slot === a ? "a" : "b") : "draw"} aria-hidden="true" />
      <div className="tvd-ring" data-on={turn ? "" : undefined}>
        <svg viewBox="0 0 116 116" aria-hidden="true">
          <circle cx="58" cy="58" r={R} />
          <circle cx="58" cy="58" r={R} strokeDasharray={`${(round * left) / DUEL_TURN_MS} ${round}`} transform="rotate(-90 58 58)" data-run="" />
        </svg>
        <b data-tv-draft-seconds="">{Math.ceil(left / 1000)}</b>
      </div>
      <ol className="tvd-row">
        {state.pool.map((type) => {
          const tag = duelTag(state, type, nameOf, light.landed);
          const [x, y] = [scoutAt(state.pool, state.scout, a, type), scoutAt(state.pool, state.scout, b, type)];
          return (
            <li key={type} className="tvd-game" data-tv-game={type} data-tone={tag?.tone} data-side={tag?.slot == null ? undefined : tag.slot === a ? "a" : "b"} data-light={light.on === type ? "" : undefined}>
              <span className="tvd-art">
                <GameIcon type={type} size={196} />
              </span>
              <FitText className="tvd-name" text={puzzleName(type)} />
              {tag ? (
                <span className="tvd-tag">{tag.text.replace(/’s pick$/, "")}</span>
              ) : (
                <span className="tvd-pair">
                  <b data-side="a">{x ?? "–"}</b>
                  <i>·</i>
                  <b data-side="b">{y ?? "–"}</b>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Group({ view, nowMs, player, state }: Props & { state: import("@/lib/duel/roomFormats/groupDraft").GroupDraftState }) {
  const reduced = useReducedMotion();
  const reveal = state.step === "out" || state.step === "done";
  const t = reduced && reveal ? Number.POSITIVE_INFINITY : sinceMs(view, nowMs);
  const nameOf = (slot: number) => view.players.find((p) => p.slot === slot)?.name ?? "Player";
  const active = view.players.filter((p) => !p.away).map((p) => p.slot);
  if (state.step === "done") {
    const rounds = state.lineup ?? [];
    const gap = groupCardGapMs(rounds.length);
    const last = rounds[rounds.length - 1];
    return (
      <section data-tv-moment="draft" data-tv-draft="lineup" data-fit-names="" className="tvd-group">
        <ol className="tvd-wall" data-rows={rounds.length > 6 ? 2 : 1}>
          {rounds.map((r, i) => (
            <li key={r.game} className="tvd-game" data-tv-game={r.game} data-card="" data-landed={t >= i * gap ? "" : undefined} data-favourite={r === last && r.by.length ? "" : undefined}>
              <span className="tvd-round">Round {i + 1}</span>
              <span className="tvd-art">
                <GameIcon type={r.game} size={rounds.length > 6 ? 168 : 232} />
              </span>
              <FitText className="tvd-name" text={puzzleName(r.game)} />
              <span className="tvd-tag">{pickedBy(r.by, nameOf)}</span>
            </li>
          ))}
        </ol>
        {last?.by.length ? (
          <div className="tvd-foot">
            <p className="tvd-line">{`${puzzleName(last.game)} is the room’s favourite, so it goes last`}</p>
          </div>
        ) : null}
      </section>
    );
  }
  const outStep = state.step === "out";
  const struck = outStep && t >= groupSlashAt(state);
  const light = outStep ? groupTieLight(state, t) : { on: null, taken: [] };
  const watch = watchLine(state, active, nameOf, 2);
  const line = outStep
    ? struck
      ? [groupOutLine(state), groupTieLine(state)].filter(Boolean).join(". ")
      : "Counting them up"
    : watch
      ? `Watch: ${watch}`
      : state.step === "ban"
        ? `Up to ${state.bans} games go, most bans first`
        : "The most-picked games play";
  return (
    <section data-tv-moment="draft" data-tv-draft={state.step} data-fit-names="" className="tvd-group">
      <ol className="tvd-wall" data-rows={2}>
        {state.shown.map((type, i) => {
          const out = !!state.out?.includes(type) && (!outStep || struck || light.taken.includes(type));
          const count = outStep ? (state.counts?.[i] ?? 0) : null;
          const best = scoutBest(state.shown, state.scout, type, active);
          return (
            <li key={type} className="tvd-game" data-tv-game={type} data-tone={out ? "ban" : undefined} data-light={light.on === type ? "" : undefined}>
              <span className="tvd-art">
                <GameIcon type={type} size={184} />
              </span>
              <FitText className="tvd-name" text={puzzleName(type)} />
              <span className="tvd-tag">
                {count !== null ? (count ? `${count} ${count === 1 ? "ban" : "bans"}` : "No bans") : out ? "Banned" : best ? `${nameOf(best.slot)} ${best.average}` : "–"}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="tvd-foot">
        <p className="tvd-line">{line}</p>
        {outStep ? null : (
          <div className="tvd-in">
            {active.map((slot) => (
              <span key={slot} data-in={state.in.includes(slot) ? "" : undefined}>
                <PlayerDisc player={player(slot, nameOf(slot))} size={56} />
              </span>
            ))}
            <b>{inLine(state, active)}</b>
          </div>
        )}
      </div>
    </section>
  );
}
