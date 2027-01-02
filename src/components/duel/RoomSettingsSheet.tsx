import { useEffect, useState } from "react";

import { Slider } from "@/components/ui/slider";
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  QUICK_ROUNDS,
  ROOM_PICKS,
  ROOM_PRESETS,
  clampRounds,
  eligibleCount,
  kindRoundCap,
  endsOnJoulz,
  estimateRoomMinutes,
  isArcadePick,
  orderPicks,
  pickLabel,
  presetOf,
  type PresetId,
  type RoomPick,
  type RoomSettings,
  withRoomFormat,
  withRoomLevel,
} from "@/lib/duel/roomSettings";
import {
  CLASSIC,
  EXTRAS,
  ROOM_MODES,
  extraDetail,
  extraUnavailable,
  fittingExtras,
  extraLabel,
  modeLabel,
  offeredExtras,
  offeredFormat,
  roomDraftOn,
  roomFormatsOn,
  type RoomExtra,
  type RoomFormat,
} from "@/lib/duel/roomFormats/format";
import { LevelIntro } from "@/components/levels/LevelIntro";
import { LevelSwitch } from "@/components/levels/LevelSwitch";
import { NORMAL, type Level } from "@/lib/levels/levels";
import { SCORING_MODES, scoringLabel, type ScoringMode } from "@/lib/duel/scoringMode";
import { Button, Chip, LevelMark, Panel, Row, Segmented, Sheet, SwitchKnob } from "@/design/components";
import { soundCue } from "@/lib/fx/soundCues";
import { partyGamesBuilt } from "@/lib/party/games";
import { asKind, KIND_WORDS, mixedSplit, ROOM_KINDS, roomKind, type RoomKind } from "@/lib/party/kind";

const DRAFT_NOTE =
  "Two players ban and pick in turn for a best of three. Three or more ban together, then pick together, for up to 6 rounds. The room draws any rounds past that.";

/**
 * The host's room settings (31 Oct 2026; rules in src/lib/duel/roomSettings.ts): three presets over a grid of
 * eleven colour chips (the six puzzle categories, then the five arcade groups; at least one stays on) and the Joulz final
 * round's switch (25 Dec 2026: on by default, greyed out with only puzzles ticked), the round
 * count as quick buttons 3 / 6 / 9 / 12 over a 3–12 slider (linked both ways, capped at the picks' games with a
 * note), and the room's estimated length, live; then (6 Nov 2026, once the room row has the column) Scoring: Total
 * score or Placings (scoringMode.ts). Save stores them on the server (setRoomSettingsFn); the ✕ or a tap outside
 * closes without saving.
 */
export function RoomSettingsSheet({
  initial,
  scoring: initialScoring,
  onSave,
  onClose,
}: {
  initial: RoomSettings;
  /** The room's scoring; absent hides the choice (the room row has no scoring column yet). */
  scoring?: ScoringMode | undefined;
  onSave: (settings: RoomSettings, scoring?: ScoringMode) => Promise<void>;
  onClose: () => void;
}) {
  // Lane D, N051 (5 Dec 2026): opening the sheet has its sound (the one pick for opening and using Room settings; the chips and
  // switches inside keep the UI taps).
  useEffect(() => {
    soundCue("room.settings.open");
  }, []);
  const [scoring, setScoring] = useState<ScoringMode | undefined>(initialScoring);
  const [picks, setPicks] = useState<RoomPick[]>(() => orderPicks(initial.picks));
  /** The Joulz final round (roomSettings.ts `joulz`): on unless the host turned it off; a room from before it opens on. */
  const [joulz, setJoulz] = useState(() => initial.joulz ?? true);
  const [rounds, setRounds] = useState(() => clampRounds(initial.rounds, initial.picks, initial.joulz ?? true, initial.party));
  /** The kind of room (src/lib/party/kind.ts), offered only in a room that has one. A Party room has no categories to pick. */
  const [kind, setKind] = useState<RoomKind | null>(() => roomKind(initial));
  const partyOf = (k: RoomKind | null) => (k === "party" || k === "mixed" ? { showLastRound: true, ...(k === "mixed" ? { mixed: true as const } : {}) } : null);
  const capOf = (p: readonly RoomPick[], j: boolean, k: RoomKind | null = kind) => kindRoundCap(p, j, partyOf(k));
  /** The preset last tapped; editing a chip clears it. Opens on the preset the picks match. */
  const [preset, setPreset] = useState<PresetId | null>(() => presetOf(initial.picks));
  /** The room's level (difficulty framework): every player's rounds at it; Normal for a game without it. */
  const [level, setLevel] = useState<Level>(() => initial.level ?? NORMAL);
  /** The room's format (stage 9): drawn and sent only while room formats are on (roomFormatsConfig.ts). */
  const formatsOn = roomFormatsOn();
  /** The draft has its own switch (roomDraftConfig.ts): with only that one on, the sheet offers the draft alone. */
  const draftOn = roomDraftOn();
  const extrasShown = offeredExtras();
  const [format, setFormat] = useState<RoomFormat>(() => initial.format ?? CLASSIC);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cap = capOf(picks, joulz);
  const games = eligibleCount(picks, joulz);
  // What a format may deal from: no Joulz games (roomFormats/deal.ts), as the server counts them.
  const formatGames = draftOn ? eligibleCount(picks, false) : games;
  const hasArcade = picks.some(isArcadePick);
  const joulzOn = endsOnJoulz(picks, joulz);

  const choosePicks = (next: RoomPick[], fromPreset: PresetId | null) => {
    const ordered = orderPicks(next);
    setPicks(ordered);
    setPreset(fromPreset);
    // The count follows a smaller cap down (never up on its own).
    setRounds((n) => Math.min(n, capOf(ordered, joulz)));
    setError(null);
  };
  const toggle = (pick: RoomPick) => {
    const on = picks.includes(pick);
    if (on && picks.length === 1) return;
    choosePicks(on ? picks.filter((p) => p !== pick) : [...picks, pick], null);
  };
  const toggleJoulz = () => {
    if (!hasArcade) return;
    setJoulz(!joulz);
    setRounds((n) => Math.min(n, capOf(picks, !joulz)));
    setError(null);
  };
  const chooseRounds = (n: number) => {
    setRounds(Math.max(Math.min(MIN_ROUNDS, cap), Math.min(cap, Math.round(n))));
    setError(null);
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // An extra that no longer fits these picks or rounds is dropped on save (the sheet shows it greyed out).
      const kept: RoomFormat = { mode: format.mode, extras: fittingExtras(format, rounds, formatGames) };
      const next = withRoomFormat(withRoomLevel({ picks, rounds, joulz, ...(initial.party ? { party: initial.party } : {}) }, level), formatsOn || draftOn ? offeredFormat(kept) : initial.format);
      await onSave(kind ? asKind(next, kind) : next, scoring);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save the settings. Try again.");
    } finally {
      setSaving(false);
    }
  };
  const chooseKind = (next: RoomKind) => {
    setKind(next);
    setRounds((n) => Math.min(n, capOf(picks, joulz, next)));
    setError(null);
  };
  const minutes = estimateRoomMinutes({ picks, rounds, joulz });
  /** Why an extra can't be on (null when it can), and the extras that fit together as the sheet stands. */
  const fitting = fittingExtras(format, rounds, formatGames);
  const extraBlock = (extra: RoomExtra) => extraUnavailable(format, extra, rounds, formatGames);
  const drafting = draftOn && fitting.includes("draft");
  const toggleExtra = (extra: RoomExtra) => {
    setFormat((f) => ({ ...f, extras: EXTRAS.filter((e) => (e === extra ? !f.extras.includes(e) : f.extras.includes(e))) }));
    setError(null);
  };
  const extraRow = (extra: RoomExtra) => {
    const blocked = extraBlock(extra);
    const on = fitting.includes(extra);
    return (
      <Row
        key={extra}
        as="button"
        role="switch"
        aria-checked={on}
        aria-label={extraLabel(extra)}
        data-room-extra={extra}
        disabled={blocked !== null}
        onClick={() => toggleExtra(extra)}
      >
        <span className="jz-row-text items-start text-left">
          <span className="jz-row-title">{extraLabel(extra)}</span>
          <span data-room-extra-note className="jz-row-sub">
            {blocked ?? extraDetail(extra)}
          </span>
        </span>
        <SwitchKnob on={on} disabled={blocked !== null} />
      </Row>
    );
  };

  return (
    <Sheet
      title="Room settings"
      closeLabel="Close room settings"
      skin="room"
      onClose={onClose}
      quiet
      data={{ "data-room-settings-sheet": "" }}
      className="rss-sheet"
      footer={
        <div className="rss-footer shrink-0 px-4 pt-2">
          <Button
            variant="secondary"
            size={52}
            block
            data-room-settings-save
            onClick={() => void save()}
            loading={saving}
          >
            {saving ? "Saving" : "Save settings"}
          </Button>
        </div>
      }
    >
        <div
          data-scrollable
          className="rss-body flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-2 pt-1"
        >
          {kind ? (
            <section aria-label="Kind of room" data-room-kind-choice className="flex flex-col gap-2.5">
              <Segmented
                label="Kind of room"
                value={kind}
                onChange={chooseKind}
                options={ROOM_KINDS.map((id) => ({ value: id, label: KIND_WORDS[id].name, disabled: id !== "classic" && !partyGamesBuilt(), data: { "data-room-kind-option": id } }))}
              />
              <p className="rss-note">{kind === "mixed" ? `${mixedSplit(rounds).phones} rounds on phones, ${mixedSplit(rounds).tv} on the TV.` : KIND_WORDS[kind].detail}</p>
            </section>
          ) : null}
          {kind === "party" ? null : <section aria-label="Categories" className="flex flex-col gap-2.5">
            <Segmented
              label="Presets"
              value={preset}
              onChange={(id) => {
                const p = ROOM_PRESETS.find((x) => x.id === id);
                if (p) choosePicks([...p.picks], p.id);
              }}
              options={ROOM_PRESETS.map((p) => ({ value: p.id, label: kind && p.id === "mixed" ? "All" : p.label, data: { "data-room-preset": p.id } }))}
            />
            <div className="rss-picks" role="group" aria-label="Categories">
              {ROOM_PICKS.map((pick) => {
                const on = picks.includes(pick);
                return (
                  <Chip
                    key={pick}
                    cat={pick}
                    tint
                    data-room-pick={pick}
                    data-arcade-pick={isArcadePick(pick) ? "" : undefined}
                    selected={on}
                    aria-disabled={on && picks.length === 1 ? true : undefined}
                    onClick={() => toggle(pick)}
                  >
                    {pickLabel(pick)}
                  </Chip>
                );
              })}
              {kind === "mixed" ? null : <Chip
                cat="joulz"
                tint
                data-room-joulz=""
                selected={joulzOn}
                aria-disabled={hasArcade ? undefined : true}
                aria-describedby="rss-joulz-note"
                onClick={toggleJoulz}
              >
                Joulz final round
              </Chip>}
            </div>
            {kind === "mixed" ? null : <p id="rss-joulz-note" data-room-joulz-note className="rss-note" aria-live="polite">
                            {drafting
                ? "No Joulz final round with a draft: the players choose the last game."
                : !hasArcade
                ? "Tick an arcade group to end on a Joulz game."
                : joulzOn
                  ? "The last round is a Joulz game."
                  : "No Joulz games in this room."}
            </p>}
            <p className="rss-note">Keep at least one category.</p>
          </section>}

          <section aria-label="Rounds" className="flex flex-col gap-2.5">
            <div className="rs-head">
              <h3 className="jz-group-title">Rounds</h3>
              <span data-room-rounds-value className="rs-meta">
                {rounds} rounds{kind === "party" || kind === "mixed" ? null : `, about ${minutes} min`}
              </span>
            </div>
            <Segmented
              label="Rounds"
              value={rounds}
              onChange={chooseRounds}
              options={QUICK_ROUNDS.map((n) => ({ value: n, label: n, disabled: n > cap, data: { "data-room-rounds": n } }))}
            />
            <Slider
              data-rounds-slider
              aria-label="Rounds"
              min={MIN_ROUNDS}
              max={MAX_ROUNDS}
              step={1}
              value={[rounds]}
              onValueChange={([value]) => chooseRounds(value ?? rounds)}
              className="rss-slider"
              style={{
                ["--rss-cap" as string]: `${((MAX_ROUNDS - cap) / (MAX_ROUNDS - MIN_ROUNDS)) * 100}%`,
              }}
            />
            <p
              data-room-cap-note={cap < MAX_ROUNDS ? "" : undefined}
              className="rss-note"
              aria-live="polite"
            >
              {cap < MAX_ROUNDS
                ? `Only ${games} games in your picks, so up to ${cap} rounds.`
                : kind === "party"
                  ? "3 to 12 rounds, all live on the TV."
                  : "3 to 12 rounds, every one a different game."}
            </p>
          </section>
          {!formatsOn && draftOn ? (
            <section aria-label="Bans and picks" data-room-extras="" className="flex flex-col gap-2.5">
              <div className="rs-head">
                <h3 className="jz-group-title">Bans and picks</h3>
              </div>
              <Panel className="rss-extras">{extrasShown.map(extraRow)}</Panel>
              {drafting ? <p className="rss-note" data-room-draft-note>{DRAFT_NOTE}</p> : null}
            </section>
          ) : null}
          {formatsOn ? (
            <section aria-label="Format" data-room-format className="flex flex-col gap-2.5">
              <div className="rs-head">
                <h3 className="jz-group-title">Format</h3>
              </div>
              <Segmented
                label="Format"
                value={format.mode}
                onChange={(mode) => {
                  setFormat((f) => ({ ...f, mode }));
                  setError(null);
                }}
                options={ROOM_MODES.map((mode) => ({ value: mode, label: modeLabel(mode), data: { "data-room-mode": mode } }))}
              />
              <p data-room-mode-note className="rss-note">
                {format.mode === "knockout"
                  ? "The lowest scores drop out each round until one player is left."
                  : `Everyone plays every round. ${scoring === "placings" ? "Most points wins." : "Highest total wins."}`}
              </p>
              <h3 className="jz-group-title">Extras</h3>
              <Panel className="rss-extras" data-room-extras="">
                {extrasShown.map(extraRow)}
              </Panel>
            </section>
          ) : null}
          <section aria-label="Difficulty" data-room-level className="flex flex-col gap-2.5">
            <div className="rs-head">
              <h3 className="jz-group-title">Difficulty</h3>
              <LevelMark level={level} label />
            </div>
            <LevelSwitch
              value={level}
              onChange={(next) => {
                setLevel(next);
                setError(null);
              }}
              data={{ "data-room-level-switch": "" }}
            />
            <LevelIntro />
            <p data-room-level-note className="rss-note">
              {level === NORMAL
                ? "Everyone plays the same level."
                : "Everyone plays the same level. Games without it play Normal."}
            </p>
          </section>
          {scoring ? (
            <section aria-label="Scoring" className="flex flex-col gap-2.5">
              <div className="rs-head">
                <h3 className="jz-group-title">Scoring</h3>
              </div>
              <Segmented
                label="Scoring"
                value={scoring}
                onChange={(mode) => {
                  setScoring(mode);
                  setError(null);
                }}
                options={SCORING_MODES.map((mode) => ({ value: mode, label: scoringLabel(mode), data: { "data-room-scoring-mode": mode } }))}
              />
              <p data-room-scoring-note className="rss-note">
                {scoring === "placings"
                  ? "Each round gives points by place. Most points wins; level, the higher total score."
                  : "Every round’s score adds up. Highest total wins."}
              </p>
            </section>
          ) : null}
          {error ? (
            <p role="alert" className="jz-text-caption text-warn">
              {error}
            </p>
          ) : null}
        </div>
    </Sheet>
  );
}
