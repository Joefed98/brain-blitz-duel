/**
 * What a TV shows before, as and after a room is put on it (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PR 958, round 4). Three pages:
 * waiting, with its code; the moment it connects, when the Captain turns round; and the room lost. Everything between is TvScreen's.
 */
import { useEffect, useMemo, useRef } from "react";

import { cardPlayerFromNameplate } from "@/design/identity/card";
import { PLAYER_COLOURS, resolvePlayerLooks } from "@/lib/duel/playerLook";
import type { RoomKind } from "@/lib/party/kind";
import { lostWords, pairLink, roomOf } from "@/lib/tv/pair/pair";
import type { TvCards, TvView } from "@/lib/tv/tv";

import { Beam, Captain, CodeStacks, PeopleStacks, Stage, StageQr, StageSet, StageTitle, type StagePerson, useStageScale } from "./Stage";

import "./pair.css";

/** The remote's OK, wherever the focus went: some TV browsers never give it to a button. */
function useOk(onOk: (() => void) | undefined): void {
  const last = useRef(onOk);
  last.current = onOk;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.defaultPrevented || e.target instanceof HTMLButtonElement) return;
      last.current?.();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}

export function WaitingStage({ code, scale, onType }: { code: string | null; scale: number; onType?: () => void }) {
  return (
    <Stage page="waiting" scale={scale}>
      <StageSet tone="cyan" light={0.42} dark={0.12} at={40} />
      <Beam x={1690} w={230} light={0.24} />
      <StageTitle line="Connect a TV" />
      <Captain pose="back" x={1690} base={950} h={740} light={0.72} />
      <h1 className="tp-h1" style={{ left: 48, top: 146, fontSize: 84 }}>
        Put your room on this TV
      </h1>
      {code ? (
        <>
          <div className="tp-qr-card">
            <StageQr link={pairLink(code)} size={316} />
            <p>
              Scan with the
              <br />
              host’s phone
            </p>
          </div>
          <p className="tp-tag" style={{ left: 466, top: 352 }}>
            TV code
          </p>
          <CodeStacks code={code} x={462} pitch={166} w={142} h={190} top={200} base={836} size={118} />
          <p className="tp-line" style={{ top: 900 }}>
            In your room, tap Connect a TV, then scan or type the TV code
          </p>
        </>
      ) : null}
      {onType ? (
        <button type="button" className="tp-line tp-ok" style={{ top: 966 }} onClick={onType}>
          Or press OK here to type a code from the phone
        </button>
      ) : (
        <p className="tp-line tp-ok" style={{ top: 966 }}>
          Or press OK here to type a code from the phone
        </p>
      )}
    </Stage>
  );
}

export function ConnectedStage({ host, roomCode, people, scale, sound, still }: { host: string; roomCode: string; people: readonly StagePerson[]; scale: number; sound: boolean; still?: boolean }) {
  return (
    <Stage page="connected" scale={scale}>
      <div className={still ? undefined : "tp-lights-up"}>
        <StageSet tone="gold" light={0.8} at={74} />
        {([1380, 1540, 1700, 1860] as const).map((x, i) => (
          <Beam key={x} x={x} w={150} tone={i === 1 || i === 2 ? "white" : "lamp"} light={0.32} />
        ))}
      </div>
      <StageTitle line={roomOf(host)} />
      <p className="tp-join">
        <span>Join at joulz.uk</span>
        <b>{roomCode}</b>
      </p>
      <h1 className="tp-h1" style={{ left: 48, top: 146, fontSize: 100, width: 1300 }}>
        {roomOf(host)} is on
      </h1>
      <PeopleStacks people={people} />
      <div className={still ? undefined : "tp-turn"}>
        <Captain pose="welcome" x={1610} base={962} h={800} />
      </div>
      <p className="tp-say">
        <i />
        <span>{sound ? "There you are." : "There you are. Press OK for sound."}</span>
      </p>
    </Stage>
  );
}

export function LostStage({ host, code, words, scale }: { host: string; code: string | null; words: ReturnType<typeof lostWords>; scale: number }) {
  return (
    <Stage page="lost" scale={scale}>
      <StageSet tone="rest" light={0.25} dark={0.66} at={84} />
      <Beam x={1640} w={300} tone="moon" light={0.32} />
      <StageTitle line={roomOf(host)} />
      <Captain pose="listen" x={1640} base={950} h={760} light={0.82} />
      <h1 className="tp-h1" style={{ left: 48, top: 156, fontSize: 108, width: 1300 }}>
        {words.title}
        <small>
          {words.safe}
          <br />
          {words.next}
        </small>
      </h1>
      {code ? (
        <>
          <p className="tp-tag" style={{ left: 70, top: 458 }}>
            TV code
          </p>
          <CodeStacks code={code} x={66} pitch={168} w={142} h={130} top={170} base={850} size={112} />
          <p className="tp-line" style={{ top: 912 }}>
            Not back? The host can scan or type the TV code
          </p>
          <span className="tp-qr-lone">
            <StageQr link={pairLink(code)} size={250} />
          </span>
        </>
      ) : null}
    </Stage>
  );
}

/** Everyone in the room, in the room's own colours, with the card each of them chose. */
export function peopleOf(view: Pick<TvView, "players">, cards: TvCards): StagePerson[] {
  const looks = resolvePlayerLooks(view.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon })));
  return view.players.map((p) => {
    const look = looks.get(p.slot);
    const seat = cards[String(p.slot)];
    return {
      slot: p.slot,
      name: p.name,
      colour: PLAYER_COLOURS[look?.colour ?? 0]!.hex,
      player: seat
        ? cardPlayerFromNameplate({ kind: "card", name: p.name, card: seat.card, playerNumber: seat.playerNumber, tier: seat.tier })
        : { kind: "guest" as const, name: p.name, guestColour: look?.colour ?? 0, guestIcon: look?.icon ?? null },
    };
  });
}

function Full({ children }: { children: (scale: number) => React.ReactNode }) {
  const scale = useStageScale();
  return <main className="game-screen tp-page">{children(scale)}</main>;
}

export function TvWaiting({ code, onType }: { code: string | null; onType: () => void }) {
  useOk(onType);
  return <Full>{(scale) => <WaitingStage code={code} scale={scale} onType={onType} />}</Full>;
}

export function TvConnected({ view, cards, host, soundOn, onSoundOn }: { view: TvView; cards: TvCards; host: string; soundOn: boolean; onSoundOn: () => void }) {
  useOk(soundOn ? undefined : onSoundOn);
  const people = useMemo(() => peopleOf(view, cards), [view, cards]);
  return <Full>{(scale) => <ConnectedStage host={host} roomCode={view.roomCode} people={people} scale={scale} sound={soundOn} />}</Full>;
}

export function TvLost({ host, code, kind, onTv, round }: { host: string; code: string | null; kind: RoomKind | null; onTv: boolean; round: number }) {
  return <Full>{(scale) => <LostStage host={host} code={code} words={lostWords(kind, onTv, round)} scale={scale} />}</Full>;
}
