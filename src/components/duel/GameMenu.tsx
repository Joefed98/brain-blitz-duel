import { lazy, memo, Suspense, useContext, useEffect, useState } from "react";
import { SchemeChooser } from "./ArenaGamePanel";
import { LeaveRound } from "./leaveRound";
import { VertigoSteerRow } from "./VertigoSteerChoice";
import { useDesktop } from "@/lib/desktop";
import { createPortal } from "react-dom";

import { VolumeSliders } from "@/components/app/VolumeSliders";
import { Icon, Panel, Row, Segmented, Sheet, SwitchKnob, type IconName } from "@/design/components";
import { ARROW_PAD_GAMES, setArrowControl, useArrowControl } from "@/lib/arrowControl";
import type { PuzzleType } from "@/lib/duel/types";
import { MENU_DIRECTION_GAMES, PADLESS_GAMES, useDirectionControls } from "@/lib/directionControls";
import { askTiltPermission, RACING_STEER_LABEL, RACING_STEER_SCHEMES, setRacingSteerScheme, tiltAvailable, useRacingSteerScheme } from "@/lib/arcade/racingSteer";
import { isMuted, isMusicMuted, onSoundSettingsChange, playCueSlot, setMusicMuted, setMuted } from "@/lib/sound";
import { enterFullscreen, exitFullscreen, fullscreenSupported, useFullscreen } from "@/lib/gameFrame/screenMode";
import { landscapeOffered, setLandscape, useLandscapeChosen } from "@/lib/gameFrame/landscape";

// The help copy (instructions.ts) is game code: loaded when the menu's own help first opens, never with the shell.
const PuzzleHelp = lazy(() => import("./PuzzleInstructions").then((m) => ({ default: m.PuzzleHelp })));

/**
 * The game menu (6 Nov 2026, presentation only): one ⋮ button in the game frame's header (a live round's GameLayout
 * and the round intro) in place of the separate "?" and sound buttons. It opens a small sheet (drag to dismiss) with
 * Sound effects and Music switches and a volume slider each (VolumeSliders, 8 Nov 2026; the same settings and stores
 * as the settings sheet; nothing new is saved) and How to play, which opens the game's existing help. Each row leads with its Joulz icon (sound / sound-off, music /
 * music-off, help; icon swap, 7 Nov 2026). The button is 36 px wide in the header, where the sound button was,
 * with a 44 × 44 hit area.
 *
 * `onHelp` opens the caller's own help (a live round's PuzzleHelp over the game region); without it (the intro) the
 * menu shows the game's PuzzleHelp itself, over the whole screen.
 */
export const GameMenu = memo(function GameMenu({ type, onHelp, onLeave }: { type?: PuzzleType | undefined; onHelp?: (() => void) | undefined; /** A no-clock round, which never ends by itself: a way out at the foot of the menu. */ onLeave?: (() => void) | undefined }) {
  // In a room, Leave is always here while a round is being played (Joe, 2 Jan 2027); the room asks first.
  const leaveRoom = useContext(LeaveRound);
  const leave = onLeave ?? leaveRoom;
  const [open, setOpen] = useState(false);
  const [ownHelp, setOwnHelp] = useState(false);
  const sound = useSoundSwitches();
  const desktop = useDesktop();
  const showHelp = onHelp ?? (type ? () => setOwnHelp(true) : undefined);
  // The Attention overhaul's arrows / joystick switch lives here (and in Settings), not beside the pad; Labyrinth has no pad
  // now (Dec 2026), so its menu leaves the choice out.
  const [direction, setDirection] = useDirectionControls();
  const full = useFullscreen();
  const [fullOk, setFullOk] = useState(false);
  useEffect(() => setFullOk(fullscreenSupported()), []);
  return (
    <div data-game-menu data-sound-controls="menu" className="game-frame-sound">
      <button
        type="button"
        data-game-menu-button
        className="press game-frame-icon-button game-menu-button"
        aria-label="Game menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Game menu"
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" size={20} />
      </button>
      {open ? (
        <Sheet
          title="Game menu"
          closeLabel="Close game menu"
          skin="room"
          onClose={() => setOpen(false)}
          data={{ "data-game-menu-sheet": "" }}
          className={leave ? "gap-3 nc-menu" : "gap-3"}
          style={{ paddingBottom: "max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))" }}
        >
          <div className="px-4">
            <Panel>
              <SwitchRow
                label="Sound effects"
                icon={sound.muted ? "sound-off" : "sound"}
                on={!sound.muted}
                menuSound
                onChange={(on) => setMuted(!on)}
              />
              <SwitchRow
                label="Music"
                icon={sound.musicMuted ? "music-off" : "music"}
                on={!sound.musicMuted}
                menuSound
                onChange={(on) => setMusicMuted(!on)}
              />
              <VolumeSliders />
              {/* Full screen (P4, desktop size PR 1): where the browser has it (Android, computers; never an iPhone). */}
              {fullOk ? (
                <SwitchRow label="Full screen" icon={full ? "collapse" : "expand"} on={full} onChange={(on) => (on ? void enterFullscreen() : void exitFullscreen())} />
              ) : null}
              {/* Pattern overhaul (15 Nov 2026): the arrows / joystick choice for the games played with the arrow pad,
                  the same setting as Settings → Game controls (lib/arrowControl.ts); the pad has no switch of its own. */}
              {type && !desktop && ARROW_PAD_GAMES.has(type) && !PADLESS_GAMES.includes(type) ? <DirectionRow /> : null}
              {/* Apex's steering (the Sports redesign, Dec 2026; lib/arcade/racingSteer.ts): stick, tilt or two thumbs on a
                  phone, kept on this device; every scheme sends the stick's own event, so replays are unchanged. */}
              {type === "racing" && !desktop ? <SteeringRow /> : null}
              {/* Vertigo's steering (22 Dec 2026; lib/arcade/vertigoSteer.ts): tilt or drag on a phone, the same choice as Settings'. */}
              {type === "vertigo" ? <VertigoSteerRow /> : null}
              {/* The Attention overhaul's switch (directionControls.ts, the same store) for a menu-switch game the arrow-pad
                  row above doesn't already cover (puzzle train combine). A game with no pad (PADLESS_GAMES) shows neither. */}
              {type && MENU_DIRECTION_GAMES.includes(type) && !ARROW_PAD_GAMES.has(type) && !PADLESS_GAMES.includes(type) ? (
                <SwitchRow
                  label="Joystick"
                  icon="settings"
                  on={direction === "joystick"}
                  onChange={(on) => setDirection(on ? "joystick" : "arrows")}
                />
              ) : null}
              {/* Game controls on a computer (lib/gameControls.ts): where the game offers a choice. */}
              {type && desktop ? (
                <div data-game-menu-controls className="px-4 py-3">
                  <SchemeChooser type={type} />
                </div>
              ) : null}
              {/* The landscape board (P4, desktop size PR 2; lib/gameFrame/landscape.ts): computers only, per game. */}
              {type && desktop && landscapeOffered(type) ? <LandscapeRow type={type} /> : null}
              {showHelp ? (
                <Row
                  as="button"
                  data-game-menu-help
                  onClick={() => {
                    setOpen(false);
                    showHelp();
                  }}
                >
                  <Icon name="help" size={20} tone="text-2" />
                  <span className="jz-row-title flex-1">How to play</span>
                  <Icon name="chevron-right" size={18} className="-m-px opacity-60" />
                </Row>
              ) : null}
              {leave ? (
                <Row
                  as="button"
                  data-game-menu-leave
                  onClick={() => {
                    setOpen(false);
                    leave();
                  }}
                >
                  <Icon name="back" size={20} tone="text-2" />
                  <span className="jz-row-title flex-1">{onLeave ? "Leave this puzzle" : "Leave this game"}</span>
                </Row>
              ) : null}
            </Panel>
          </div>
        </Sheet>
      ) : null}
      {!onHelp && type && ownHelp && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-40">
              <Suspense fallback={null}>
                <PuzzleHelp type={type} open onClose={() => setOwnHelp(false)} />
              </Suspense>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
});

/** Apex's steering: Stick, Tilt (where the phone has motion sensors) or Thumbs, from the next touch. */
function SteeringRow() {
  const value = useRacingSteerScheme();
  const schemes = RACING_STEER_SCHEMES.filter((s) => s !== "tilt" || tiltAvailable() || value === "tilt");
  return (
    <div className="jz-row st-seg-row" data-game-menu-steering>
      <Icon name="settings" size={20} tone="text-2" />
      <span className="jz-row-title flex-1">Steering</span>
      <Segmented
        label="Steering"
        radio
        value={value}
        onChange={(v) => {
          // iPhone asks before a page reads the motion sensors: asked from this tap; a refusal keeps the choice as it was.
          if (v === "tilt") void askTiltPermission().then((ok) => (ok ? setRacingSteerScheme("tilt") : undefined));
          else setRacingSteerScheme(v);
        }}
        options={schemes.map((s) => ({ value: s, label: RACING_STEER_LABEL[s] }))}
      />
    </div>
  );
}

/** Direction controls: Arrows or Joystick, applied to the pad at once. */
function DirectionRow() {
  const value = useArrowControl();
  return (
    <div className="jz-row st-seg-row" data-game-menu-direction>
      <Icon name="expand" size={20} tone="text-2" />
      <span className="jz-row-title flex-1">Direction controls</span>
      <Segmented
        label="Direction controls"
        radio
        value={value}
        onChange={(v) => setArrowControl(v)}
        options={[
          { value: "arrows", label: "Arrows" },
          { value: "joystick", label: "Joystick" },
        ]}
      />
    </div>
  );
}

/** One switch row (role="switch"), as the settings sheet's: the label left, the switch right; the whole row toggles. */
function LandscapeRow({ type }: { type: PuzzleType }) {
  const on = useLandscapeChosen(type);
  return <SwitchRow label="Landscape board" icon="expand" on={on} onChange={(next) => setLandscape(type, next)} />;
}

function SwitchRow({
  label,
  icon,
  on,
  onChange,
  menuSound = false,
}: {
  label: string;
  icon: IconName;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Joe's decision of 6 Dec 2026 (N141): the sound and music switches make one sound for on and off (moment.menu.switch) in place of the app's switch-on and switch-off sounds. */
  menuSound?: boolean;
}) {
  return (
    <Row
      as="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      {...(menuSound ? { "data-no-ui-sound": "" } : {})}
      onClick={() => {
        // Turning a channel off: the sound first, while it can still be heard; turning it on: after, once it is.
        if (menuSound && on) playCueSlot("moment.menu.switch");
        onChange(!on);
        if (menuSound && !on) playCueSlot("moment.menu.switch");
      }}
    >
      <Icon name={icon} size={20} tone="text-2" />
      <span className="jz-row-title flex-1">{label}</span>
      <SwitchKnob on={on} />
    </Row>
  );
}

/** The two mute switches, kept current from the sound settings (lib/sound.ts). */
function useSoundSwitches() {
  const [state, setState] = useState({ muted: false, musicMuted: false });
  useEffect(() => {
    const read = () => setState({ muted: isMuted(), musicMuted: isMusicMuted() });
    read();
    return onSoundSettingsChange(read);
  }, []);
  return state;
}
