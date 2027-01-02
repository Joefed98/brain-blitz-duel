/**
 * Connect a TV, on a phone in the room (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PR 958, round 4): point the camera at the TV or type its
 * code; or, behind the link, a code to type on the TV with its remote (the room's TV code, as "Show on a TV" gives it). Then the moment it
 * connects, with Disconnect under it. Over the room, which carries on beneath.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { FitText } from "@/components/app/FitText";
import { SubPageHeader } from "@/components/home/SubPageHeader";
import { Button, CodeInput, LoadingMark } from "@/design/components";
import { APP_URL } from "@/config/appUrl";
import { claimRefusalLine, lostWords, roomOf, roomTvLink, type RoomTvStatus } from "@/lib/tv/pair/pair";
import { useScanner } from "@/lib/tv/pair/scan/useScanner";
import { normaliseTvCode, TV_CODE_LENGTH, TV_PATH, tvCodeShown } from "@/lib/tv/tv";
import { tvQrPath } from "../TvJoinQr";
import { ConnectedStage, LostStage, WaitingStage } from "./TvPages";
import { STAGE_W, type StagePerson } from "./Stage";

import "./connect.css";

const SITE = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

function Page({ name, label, className, onClose, children }: { name: string; label: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus();
    const on = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", on);
    return () => {
      window.removeEventListener("keydown", on);
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} data-skin="room" data-results-screen="" data-connect-tv={name} className={`ct-page${className ? ` ${className}` : ""}`}>
      <div aria-hidden="true" className="ct-back jz-results-bg" />
      {children}
    </div>,
    document.body,
  );
}

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <p className="ct-step">
    <i>{n}</i>
    <span>{children}</span>
  </p>
);

/** The TV itself, small: the very page it is showing. */
function Shot({ children }: { children: (scale: number) => ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(322);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const size = new ResizeObserver(read);
    size.observe(el);
    return () => size.disconnect();
  }, []);
  return (
    <span aria-hidden="true" className="ct-tv">
      <span ref={ref} className="ct-tv-screen">
        {children(w / STAGE_W)}
      </span>
      <i />
      <i />
    </span>
  );
}

const Beams = ({ at }: { at: readonly number[] }) => (
  <>
    {at.map((x) => (
      <i key={x} aria-hidden="true" className="ct-beam" style={{ left: `${x}%` }} />
    ))}
  </>
);

export interface ConnectRoom {
  id: string;
  code: string;
  host: string;
  people: readonly StagePerson[];
}

export function ConnectTv({ room, tv, known, onAsk, onClose }: { room: ConnectRoom; tv: RoomTvStatus; known: boolean; onAsk: () => void; onClose: () => void }) {
  const [page, setPage] = useState<"scan" | "code">("scan");
  // A claim the server has just granted: the TV's own next ask, a second or so later, makes it `on`.
  const [claimed, setClaimed] = useState(false);
  const [letGo, setLetGo] = useState(false);
  const on = !letGo && (claimed || tv.tv === "on");
  const drop = () => {
    setLetGo(true);
    setClaimed(false);
    setPage("scan");
    void import("@/lib/tv/pair/pair.functions")
      .then(({ dropRoomTvFn }) => dropRoomTvFn({ data: { roomId: room.id } }))
      .then((answer) => {
        // Not let go (it belongs to somebody else, or no answer): what the room really has is shown again.
        if (!answer?.ok) setLetGo(false);
        onAsk();
      })
      .catch(() => setLetGo(false));
  };
  // Let go, and the room's status has caught up: the next TV counts.
  useEffect(() => {
    if (letGo && tv.tv === "none") setLetGo(false);
  }, [letGo, tv.tv]);
  // Nothing is asked of the camera until the room is known to have no TV on.
  if (!known && !claimed) return <Page name="loading" label="Connect a TV" onClose={onClose}><div className="ct-col ct-wait"><LoadingMark label="Loading" /></div></Page>;
  if (on) return <ConnectedPage room={room} mine={claimed || tv.mine} onDrop={drop} onClose={onClose} />;
  if (page === "code") return <CodePage roomId={room.id} onScan={() => setPage("scan")} onClose={onClose} />;
  return (
    <ScanPage
      roomId={room.id}
      onCode={() => setPage("code")}
      onClose={onClose}
      onClaimed={() => {
        setLetGo(false);
        setClaimed(true);
        onAsk();
      }}
    />
  );
}

/** Asks the server for the TV showing this code. Null: it has the room; else why not. */
export async function claimTv(roomId: string, code: string): Promise<string | null> {
  try {
    const { pairClaimFn } = await import("@/lib/tv/pair/pair.functions");
    const answer = await pairClaimFn({ data: { roomId, code } });
    return answer?.ok ? null : claimRefusalLine(answer?.reason ?? "busy");
  } catch {
    return "No answer just now. Check your connection and try again.";
  }
}

function ScanPage({ roomId, onCode, onClose, onClaimed }: { roomId: string; onCode: () => void; onClose: () => void; onClaimed: () => void }) {
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const claim = async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    setAsking(true);
    setProblem(null);
    const refused = await claimTv(roomId, code);
    busy.current = false;
    setAsking(false);
    if (refused === null) return onClaimed();
    // Wrong is cheap: the boxes empty, the line says why, and the camera goes on looking.
    setTyped("");
    setProblem(refused);
  };
  const { video, camera } = useScanner(true, (code) => void claim(code));
  return (
    <Page name="scan" label="Connect a TV" onClose={onClose}>
      <div className="ct-col">
        <SubPageHeader title="Connect a TV" onBack={onClose} />
        <div className="ct-steps">
          <Step n={1}>
            Open <b>{`${SITE}${TV_PATH}`}</b> on your TV
          </Step>
          <Step n={2}>{camera === "off" ? "Type the code on it here" : "Point your phone at the code on it"}</Step>
        </div>
        <div className="ct-finder" data-camera={camera}>
          <video ref={video} muted playsInline aria-label="What the camera sees" />
          {camera === "on" ? (
            <i aria-hidden="true" className="ct-aim" />
          ) : (
            <>
              <span aria-hidden="true" className="ct-example">
                <Shot>{(scale) => <WaitingStage code={null} scale={scale} />}</Shot>
              </span>
              {camera === "off" ? <p>The camera is off for Joulz. Type the code instead.</p> : null}
            </>
          )}
        </div>
        <p className="ct-or" data-problem={problem ? "" : undefined} role={problem ? "alert" : undefined}>
          {problem ?? (asking ? "Connecting" : "or type the TV code")}
        </p>
        <CodeInput
          ref={input}
          aria-label="TV code"
          className="ct-code"
          length={TV_CODE_LENGTH}
          // Room for a pasted "K7R 4MX".
          maxLength={12}
          value={typed}
          disabled={asking}
          autoCapitalize="characters"
          placeholder=" "
          inputMode="text"
          onChange={(e) => {
            const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, TV_CODE_LENGTH);
            setTyped(next);
            if (next) setProblem(null);
            if (next.length < TV_CODE_LENGTH) return;
            const code = normaliseTvCode(next);
            if (code) void claim(code);
            else {
              setTyped("");
              setProblem(claimRefusalLine("code"));
            }
          }}
        />
        <button type="button" className="ct-link" onClick={onCode}>
          Show a code for the TV instead
        </button>
      </div>
    </Page>
  );
}

function CodePage({ roomId, onScan, onClose }: { roomId: string; onScan: () => void; onClose: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void import("@/lib/tv/tv.functions")
      .then(({ tvCodeFn }) => tvCodeFn({ data: { roomId } }))
      .then((answer) => live && (answer?.code ? setCode(answer.code) : setFailed(true)))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [roomId]);
  const qr = code ? tvQrPath(roomTvLink(code)) : null;
  return (
    <Page name="code" label="Code for the TV" className="ct-dark" onClose={onClose}>
      <div aria-hidden="true" className="ct-hero" data-light="night" data-full="">
        <Beams at={[50]} />
      </div>
      <div className="ct-col ct-col-code">
        <SubPageHeader title="Code for the TV" onBack={onScan} />
        <div className="ct-steps">
          <Step n={1}>
            Open <b>{`${SITE}${TV_PATH}`}</b> on your TV
          </Step>
          <Step n={2}>Type this code with the remote</Step>
        </div>
        <div className="ct-card" data-tv-sheet-code={code ?? ""}>
          <b aria-live="polite" data-wide={code && /[MW]/.test(code) ? "" : undefined}>
            {code ? tvCodeShown(code) : failed ? "No code" : "–"}
          </b>
          {qr ? (
            <svg viewBox={`4 4 ${qr.size - 8} ${qr.size - 8}`} shapeRendering="crispEdges" role="img" aria-label="Square to scan with the laptop or tablet on the TV">
              <path d={qr.d} />
            </svg>
          ) : null}
        </div>
        <p className="ct-note">{failed ? "Couldn’t make a code just now. Scan the TV instead, or try again in a moment." : "Laptop or tablet on the TV? Scan the square instead."}</p>
        <span className="ct-grow" />
        <Button variant="secondary" size={50} block onClick={onScan}>
          Scan the TV instead
        </Button>
      </div>
    </Page>
  );
}

function ConnectedPage({ room, mine, onDrop, onClose }: { room: ConnectRoom; mine: boolean; onDrop: () => void; onClose: () => void }) {
  return (
    <Page name="connected" label={`${roomOf(room.host)} is on`} onClose={onClose}>
      <div aria-hidden="true" className="ct-hero" data-light="up">
        <Beams at={[22, 78]} />
        <Shot>{(scale) => <ConnectedStage host={room.host} roomCode={room.code} people={room.people} scale={scale} sound={false} still />}</Shot>
      </div>
      <div className="ct-col ct-under">
        <FitText as="h1" className="ct-title">{`${roomOf(room.host)} is on`}</FitText>
        <p className="ct-words">Everyone can look up. Press OK on the TV’s remote for sound.</p>
        <span className="ct-grow" />
        <Button variant="gold" size={58} block onClick={onClose}>
          Back to the lobby
        </Button>
        {mine ? (
          <button type="button" className="ct-link" data-tv-disconnect="" onClick={onDrop}>
            Disconnect the TV
          </button>
        ) : null}
      </div>
    </Page>
  );
}

/** A Party round whose TV has gone (only once Party rounds wait for it: PARTY_WAITS_FOR_TV). */
export function TvLostPage({ room, round, onScan, onPhones }: { room: ConnectRoom; round: number; onScan: () => void; onPhones: () => void }) {
  const words = lostWords("party", true, round, true);
  return (
    <Page name="lost" label={words.title} onClose={onPhones}>
      <div aria-hidden="true" className="ct-hero" data-light="night">
        <Beams at={[50]} />
        <Shot>{(scale) => <LostStage host={room.host} code={null} words={words} scale={scale} />}</Shot>
      </div>
      <div className="ct-col ct-under">
        <h1 className="ct-title">{words.title}</h1>
        <p className="ct-words">{`${words.safe} ${words.next}`}</p>
        <span className="ct-grow" />
        <Button variant="gold" size={58} block onClick={onScan}>
          Scan the TV again
        </Button>
        <Button variant="secondary" size={48} block onClick={onPhones}>
          Finish on our phones
        </Button>
      </div>
    </Page>
  );
}
