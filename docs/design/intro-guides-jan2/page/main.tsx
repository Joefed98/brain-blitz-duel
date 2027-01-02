import "@/styles.css";
import "./page.css";

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { Button } from "@/design/components/Button";
import { Icon } from "@/design/components/Icon";
import { Segmented } from "@/design/components/Segmented";
import { GameMotif } from "@/design/components/GameMotif";

import { Board } from "./Board";
import { Film, loadFilm, type Loaded } from "./Film";
import { GAMES } from "./games";
import { Ladder } from "./Ladder";
import { familyStyle, GameLine } from "./parts";
import type { Mode } from "./useLesson";

const board = window.__treatment !== "ladder";
const SIZES = { small: [375, 667], tall: [390, 844] } as const;
const asked = new URLSearchParams(location.hash.slice(1));

const films = new Map<string, Promise<Loaded>>();
const filmOf = (i: number) => {
  const game = GAMES[i]!;
  if (!films.has(game.id)) films.set(game.id, loadFilm(game));
  return films.get(game.id)!;
};

/** What a player who has played it before meets: the goal in a line, Ready, and the way back into the lesson. */
function Again({ film, onShow, onReady }: { film: Loaded; onShow: () => void; onReady: () => void }) {
  const last = film.game.steps.length - 1;
  const [again, setAgain] = useState(0);
  return (
    <div className="g-screen g-again" style={familyStyle(film.game)}>
      <GameLine game={film.game} />
      <div className="g-words">
        <h1 className="jz-title">{film.game.goal}</h1>
      </div>
      <div className="g-picture">
        <Film film={film} step={last} again={again} onEnd={() => setAgain((a) => a + 1)} />
        <p className="jz-label g-worth">{film.game.steps[last]!.title}</p>
      </div>
      <div className="g-foot">
        <Button variant="secondary" size={48} block onClick={onShow}>
          <Icon name="help" /> Show me how
        </Button>
        <Button variant="gold" size={52} block onClick={onReady}>
          Ready
        </Button>
      </div>
    </div>
  );
}

function Phone() {
  const [pick, setPick] = useState<number | null>(asked.has("game") ? GAMES.findIndex((g) => g.id === asked.get("game")) : null);
  const [mode, setMode] = useState<Mode>((asked.get("mode") as Mode) ?? "first");
  const [film, setFilm] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState<"short" | "lesson" | "over">(mode === "again" ? "short" : "lesson");
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (pick === null) return setFilm(null);
    let live = true;
    setFailed(false);
    filmOf(pick).then((f) => live && setFilm(f), (e) => {
      console.error(e);
      if (live) setFailed(true);
    });
    return () => void (live = false);
  }, [pick]);
  const start = (i: number) => {
    setStage(mode === "again" ? "short" : "lesson");
    setRun((r) => r + 1);
    setPick(i);
  };
  if (pick === null)
    return (
      <div className="g-screen g-index">
        <h1 className="jz-title">{board ? "One thing at a time" : "The whole lesson"}</h1>
        <p className="jz-body g-quiet">{board ? "The guide fills the phone and plays itself, one step after another. Tap the picture to go on, hold it to stop it." : "Every step is on the page from the start. Tap a step to open it; the last one is the master’s."}</p>
        <Segmented label="Who is watching" value={mode} onChange={(v) => setMode(v as Mode)} options={[{ value: "first", label: "First time" }, { value: "room", label: "In a room" }, { value: "again", label: "Played before" }]} />
        <p className="jz-caption g-quiet g-mode">{{ first: "A player’s first time at the game, on their own.", room: "Five players on one clock, then 3-2-1. The other four are pretend.", again: "The short screen, and the way back into the guide." }[mode]}</p>
        <div className="g-games">
          {GAMES.map((g, i) => (
            <button key={g.id} type="button" className="g-game" style={familyStyle(g)} onClick={() => start(i)}>
              <GameMotif type={g.id} size={40} />
              <span className="jz-heading">{g.name}</span>
              <span className="jz-caption g-quiet">{g.steps.length} steps</span>
            </button>
          ))}
        </div>
      </div>
    );
  const game = GAMES[pick]!;
  const ready = film && film.game.id === game.id ? film : null;
  const Lesson = board ? Board : Ladder;
  return (
    <div className="g-play">
      {!ready ? (
        <div className="g-screen g-wait jz-body">{failed ? "This game did not load. Go back and try again." : `Loading ${game.name}`}</div>
      ) : stage === "over" ? (
        <div className="g-screen g-done" style={familyStyle(game)}>
          <GameMotif type={game.id} size={40} />
          <h1 className="jz-title">{game.name} starts here</h1>
          <p className="jz-body g-quiet">Next time, this player gets the short screen with “Show me how” on it.</p>
          <Button variant="secondary" size={52} block onClick={() => start(pick)}>See it again</Button>
          <Button variant="secondary" size={52} block onClick={() => start((pick + 1) % GAMES.length)}>Next game, {GAMES[(pick + 1) % GAMES.length]!.name}</Button>
        </div>
      ) : stage === "short" ? (
        <Again key={run} film={ready} onShow={() => setStage("lesson")} onReady={() => setStage("over")} />
      ) : (
        <Lesson key={`${run}-${game.id}`} film={ready} mode={mode} onOver={() => setStage("over")} />
      )}
      <button type="button" className="g-close" aria-label="All six games" onClick={() => setPick(null)}>
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}

function App() {
  const [size, setSize] = useState<keyof typeof SIZES>((asked.get("size") as keyof typeof SIZES) ?? "small");
  const [wide, setWide] = useState(() => window.innerWidth > 560 && !asked.has("bare"));
  useEffect(() => {
    const fit = () => setWide(window.innerWidth > 560 && !asked.has("bare"));
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  if (!wide) return <Phone />;
  const [w, h] = SIZES[size];
  return (
    <div className="g-desk">
      <Segmented label="Phone size" value={size} onChange={(v) => setSize(v as keyof typeof SIZES)} options={[{ value: "small", label: "375 × 667" }, { value: "tall", label: "390 × 844" }]} />
      <div className="g-phone" style={{ width: w, height: h }}>
        <Phone />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
