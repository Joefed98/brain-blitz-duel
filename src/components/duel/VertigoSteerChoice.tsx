/**
 * Vertigo's Tilt or Drag choice on a phone (Joe, 22 Dec 2026; input only, lib/arcade/vertigoSteer.ts): asked once in the
 * round intro's demo box before the first run, then one row in the game menu and in Settings. A computer draws none of it.
 */
import { useEffect, useState } from "react";
import { FitText } from "@/components/app/FitText";
import { Icon, ModeButton, Segmented } from "@/design/components";
import {
  forgetStraight,
  pickTilt,
  setVertigoSteer,
  takeStraight,
  useSteersByHand,
  useVertigoMotion,
  useVertigoSteer,
  VERTIGO_STEER_LABEL,
  type VertigoMotion,
  type VertigoSteer,
} from "@/lib/arcade/vertigoSteer";

/** Why tilt isn't on, in plain words. */
const noTilt = (motion: VertigoMotion) => (motion === "denied" ? "Motion wasn’t allowed" : "This phone gives no motion readings");

/** The intro's part: whether to ask, the how line for the way this phone steers, and what the Ready tap does. */
export function useVertigoIntro(vertigo: boolean, startedAt: number) {
  const hand = useSteersByHand();
  const steer = useVertigoSteer();
  const mine = vertigo && hand;
  // Once asked, the box keeps the answer for the rest of this intro.
  const [askedAt, setAskedAt] = useState<number | null>(null);
  const asking = mine && (steer === null || askedAt === startedAt);
  useEffect(() => {
    if (mine && steer === null) setAskedAt(startedAt);
  }, [mine, steer, startedAt]);
  useEffect(() => {
    if (vertigo) forgetStraight();
  }, [vertigo, startedAt]);
  return {
    asking,
    howLine: !mine || steer === "drag" ? undefined : `${steer === "tilt" ? "Tilt the phone to steer. " : ""}Tap to hop, swipe up to boost.`,
    onReadyTap: () => {
      if (mine && steer === "tilt") void takeStraight();
    },
  };
}

/** The one question before the first run. The tap on Tilt is also iPhone's motion permission, and sets straight. */
export function VertigoSteerChoice() {
  const steer = useVertigoSteer();
  const motion = useVertigoMotion();
  const [failed, setFailed] = useState(false);
  const waiting = steer === null && motion === "asking";
  const [title, line] = waiting
    ? ["One moment", "If your phone asks, allow motion."]
    : steer === "tilt"
      ? ["Tilt it is", "Hold the phone how you like to play, then tap Ready. That angle is straight."]
      : failed
        ? ["You’ll steer by dragging", `${noTilt(motion)}. Slide a thumb in the strip at the bottom.`]
        : ["Drag it is", "Slide a thumb in the strip at the bottom."];
  return (
    <div data-vertigo-steer-choice={steer ?? "ask"} className="flex w-full max-w-sm flex-col gap-3 p-4 text-center" aria-live="polite">
      {steer === null && !waiting ? (
        <>
          <h2 className="jz-heading">How do you want to steer?</h2>
          <ModeButton
            data-vertigo-steer="tilt"
            label="Tilt"
            detail="Lean the phone"
            onClick={() =>
              void pickTilt().then((ok) => {
                if (ok) return;
                setFailed(true);
                setVertigoSteer("drag");
              })
            }
          />
          <ModeButton data-vertigo-steer="drag" label="Drag" detail="Slide a thumb" onClick={() => setVertigoSteer("drag")} />
        </>
      ) : (
        <>
          <h2 className="jz-heading">{title}</h2>
          <div className="jz-label">{line}</div>
          {waiting ? null : <div className="jz-caption">Change it any time in the game menu or Settings.</div>}
        </>
      )}
    </div>
  );
}

/** The game menu's row, and Settings' (`settings`): Tilt or Drag, from the next touch. */
export function VertigoSteerRow({ settings = false }: { settings?: boolean }) {
  const hand = useSteersByHand();
  const steer = useVertigoSteer();
  const motion = useVertigoMotion();
  const [failed, setFailed] = useState(false);
  if (!hand) return null;
  const pick = (v: VertigoSteer) => {
    setFailed(false);
    if (v === "drag") setVertigoSteer("drag");
    else void pickTilt().then((ok) => setFailed(!ok));
  };
  return (
    <div className="jz-row st-seg-row" {...(settings ? { "data-setting": "vertigo-steer" } : { "data-game-menu-steering": "" })}>
      {settings ? (
        <span className="jz-row-text">
          <span className="jz-row-title">Vertigo steering</span>
          <FitText className="jz-row-sub">Tilt the phone, or drag</FitText>
        </span>
      ) : (
        <>
          <Icon name="settings" size={20} tone="text-2" />
          <span className="jz-row-title flex-1">Steering</span>
        </>
      )}
      <Segmented
        label="Vertigo steering"
        radio
        value={steer ?? "drag"}
        onChange={pick}
        {...(settings ? { className: "st-seg" } : {})}
        options={(["tilt", "drag"] as const).map((s) => ({ value: s, label: VERTIGO_STEER_LABEL[s] }))}
      />
      {failed ? (
        <p role="status" data-vertigo-no-tilt="" className="jz-caption w-full">
          {noTilt(motion)}, so Vertigo steers by drag.
        </p>
      ) : null}
    </div>
  );
}
