import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { TvScreen } from "@/components/tv/TvScreen";
import { Button, CodeInput } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { ensureSession } from "@/lib/duel/session";
import { normaliseTvCode, tvRefusalLine, tvSeatKey, TV_CODE_LENGTH, TV_POLL_MS, type TvAnswer, type TvCards, type TvView } from "@/lib/tv/tv";

import "@/components/tv/tv.css";

/**
 * The room TV (stage 3, 4 Dec 2026; src/lib/tv/tv.ts): a TV or second screen opens joulz.uk/tv, enters the code a player
 * got from "Show on a TV" in the lobby, then shows the room (TvScreen), asking the server every TV_POLL_MS. The code is
 * kept in the address (?code=), so a reload carries on. Never joins the room: it's not a player and sends nothing but
 * the code.
 */
export const Route = createFileRoute("/tv")({
  ssr: false,
  head: () => ({ meta: [{ title: `${APP_NAME} TV` }, { name: "robots", content: "noindex" }] }),
  validateSearch: (search: Record<string, unknown>): { code?: string } => {
    const code = normaliseTvCode(search["code"]);
    return code ? { code } : {};
  },
  component: TvPage,
});

function TvPage() {
  const { code } = Route.useSearch();
  const navigate = useNavigate({ from: "/tv" });
  const [typed, setTyped] = useState("");
  const [view, setView] = useState<TvView | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const shownFor = useRef<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ask = async () => {
      try {
        await ensureSession();
        const { tvViewFn } = await import("@/lib/tv/tv.functions");
        const answer: TvAnswer = await tvViewFn({ data: { code } });
        if (!live) return;
        if (answer.ok) {
          shownFor.current = code;
          setView(answer);
          setOffset(answer.serverNowMs - Date.now());
          setRefusal(null);
        } else if (shownFor.current !== code || answer.reason === "ended") {
          // A refusal before anything was shown (or the room closed): back to the entry with its line.
          setView(null);
          setRefusal(tvRefusalLine(answer.reason));
          if (answer.reason !== "busy") {
            void navigate({ search: {}, replace: true });
            return;
          }
        }
      } catch {
        /* a dropped request: try again on the next poll */
      }
      if (live) timer = setTimeout(() => void ask(), TV_POLL_MS);
    };
    void ask();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [code, navigate]);

  // The players' cards (the look pass, 5 Dec 2026): asked for once, and again only when the seats change, never on
  // every poll. A failure leaves everyone on their colour and initial.
  const seats = view ? tvSeatKey(view) : "";
  const [cards, setCards] = useState<TvCards>({});
  useEffect(() => {
    if (!code || !seats) return;
    let live = true;
    void import("@/lib/tv/tv.functions")
      .then(({ tvCardsFn }) => tvCardsFn({ data: { code } }))
      .then((answer) => live && setCards(answer && typeof answer === "object" ? answer : {}))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [code, seats]);

  // The round's clock: once a second, only while a round's clock runs.
  const ticking = view?.phase === "puzzle" && view.timeLimitMs !== null;
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ticking]);

  if (code && view) return <TvScreen view={view} nowMs={now + offset} cards={cards} />;
  const submit = () => {
    const next = normaliseTvCode(typed);
    if (!next) {
      setRefusal(tvRefusalLine("code"));
      return;
    }
    setRefusal(null);
    shownFor.current = null;
    void navigate({ search: { code: next }, replace: true });
  };
  return (
    <form
      data-tv-entry=""
      className="tv-entry"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h1 className="tv-entry-title">Show a room on this screen</h1>
      <p className="tv-entry-note">On a phone in the room, open the lobby’s menu and tap Show on a TV. Then enter its code here.</p>
      <CodeInput
        aria-label="TV code"
        value={typed}
        length={TV_CODE_LENGTH}
        autoFocus
        onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, TV_CODE_LENGTH))}
      />
      {refusal ? (
        <p data-tv-refusal="" role="alert" className="tv-entry-error">
          {refusal}
        </p>
      ) : null}
      <Button type="submit" variant="gold" size={52} disabled={typed.length !== TV_CODE_LENGTH || !!code}>
        {code ? "Opening" : "Show the room"}
      </Button>
    </form>
  );
}
