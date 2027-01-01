/**
 * Vertigo's Tilt or Drag choice on a phone (Joe, 22 Dec 2026; input only, lib/arcade/vertigoSteer.ts): asked once in the
 * round intro, under the demo, before the first run, then one row in the game menu and in Settings. A computer draws none of it.
 */
import { useEffect, useState } from "react";
import { FitText } from "@/components/app/FitText";
import { Icon, Segmented } from "@/design/components";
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
  // Once asked, the row keeps the answer for the rest of this intro.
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
    // One line all the while the question is up, so an answer moves nothing; a phone that drags keeps the game's own line.
    howLine: asking ? "Tap to hop, swipe in the air to spin." : mine && steer === "tilt" ? "Tilt to steer, tap to hop, swipe in the air to spin." : undefined,
    onReadyTap: () => {
      if (mine && steer === "tilt") void takeStraight();
    },
  };
}

/**
 * The one question before the first run, under the demo. The tap on Tilt is also iPhone's motion permission, and sets
 * straight. It keeps its height through every answer, so nothing on the intro moves.
 */
export function VertigoSteerChoice() {
  const steer = useVertigoSteer();
  const motion = useVertigoMotion();
  const [failed, setFailed] = useState(false);
  const pick = (v: VertigoSteer) => {
    setFailed(false);
    if (v === "drag") setVertigoSteer("drag");
    else
      void pickTilt().then((ok) => {
        setFailed(!ok);
        if (!ok) setVertigoSteer("drag");
      });
  };
  const line =
    motion === "asking"
      ? "If your phone asks, allow motion."
      : failed
        ? `${noTilt(motion)}, so you’ll steer by drag.`
        : steer === "tilt"
          ? "Hold it how you like to play, then tap Ready."
          : steer === "drag"
            ? "Slide a thumb anywhere on the screen."
            : "Change it any time in the game menu or Settings.";
  return (
    <div data-vertigo-steer-choice={steer ?? "ask"} className="flex w-full shrink-0 flex-col gap-1 text-center">
      <h2 className="jz-label">How do you want to steer?</h2>
      <Segmented
        label="How do you want to steer?"
        radio
        value={steer}
        onChange={pick}
        options={[
          { value: "tilt", label: "Tilt the phone", data: { "data-vertigo-steer": "tilt" } },
          { value: "drag", label: "Drag a thumb", data: { "data-vertigo-steer": "drag" } },
        ]}
      />
      <div role="status">
        <FitText className="jz-caption">{line}</FitText>
      </div>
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
