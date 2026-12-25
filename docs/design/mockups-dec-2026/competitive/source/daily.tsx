/** The Daily results card: six categories, five squares of 40 points. The page after the sixth game, the picture a player shares, and the text. */
import type { CSSProperties, ReactNode } from "react";
import { Button, FitText, Head, Icon, n, puzzleName, Disc, name } from "./kit";
import { GameMotif } from "@/design/components/GameMotif";
const v = (o: Record<string, string | number>) => o as CSSProperties, G = (t: string) => puzzleName(t as never);
export type Day = "perfect" | "middling" | "poor" | "long" | "empty";
const CATS = ["Word", "Number", "Speed", "Attention", "Pattern", "Logic"], COL = CATS.map((c) => `var(--category-${c.toLowerCase()})`);
const GAMES = ["wordsmith", "checkout", "snap", "spotdiff", "flow", "queens"], LONGG = ["letterwheel", "numpyramid", "chain", "commonground", "blockparty", "balltrack"];
const DAYS: Record<Day, { s: (number | null)[]; place: string; streak: string; date: string; short: string }> = {
  perfect: { s: [200, 200, 200, 200, 200, 200], place: "1st of 214", streak: "Day 12 streak", date: "Friday 25 December", short: "25 Dec" },
  middling: { s: [180, 164, 118, 152, 92, 130], place: "61st of 214", streak: "Day 12 streak", date: "Friday 25 December", short: "25 Dec" },
  poor: { s: [74, 38, 52, null, 110, 20], place: "198th of 214", streak: "Day 1 streak", date: "Friday 25 December", short: "25 Dec" },
  empty: { s: [0, 0, 0, 0, 0, 0], place: "214 have played", streak: "Day 12 streak", date: "Friday 25 December", short: "25 Dec" },
  long: { s: [180, 164, 118, 152, 92, 130], place: "61st of 214", streak: "Day 128 streak", date: "Wednesday 30 December", short: "30 Dec" },
};
const get = (d: Day) => { const D = DAYS[d]; return { ...D, d, g: d === "long" ? LONGG : GAMES, total: D.s.reduce<number>((a, b) => a + (b ?? 0), 0) }; };
type DD = ReturnType<typeof get>;
/** Five squares, each worth 40, by the app's own rule today (dailySquares): full for all 40, half from 20. 180 is four and a half, and only 200 fills all five. */
const fill = (s: number | null, k: number) => { const p = (s ?? 0) - k * 40; return p >= 40 ? 1 : p >= 20 ? 0.5 : 0; };
const Sq = ({ s, i }: { s: number | null; i: number }) => <span className="dq" style={v({ "--c": COL[i]! })} role="img" aria-label={`${s ?? 0} of 200`}>{[0, 1, 2, 3, 4].map((k) => { const f = fill(s, k); return <i key={k} data-full={f === 1 ? "" : undefined}>{f > 0 ? <u style={{ width: `${f * 100}%` }} /> : null}</i>; })}</span>;
const Score = ({ s }: { s: number | null }) => s === 0 ? null : (s === null ? <b className="ds ms">Missed</b> : <b className="ds" data-max={s === 200 ? "" : undefined}>{s}</b>);
const Btns = ({ D }: { D: DD }) => D.d === "empty" ? <div className="db"><Button variant="gold" size={56} block>Play today’s Daily</Button><Button variant="secondary" size={52} block>Today’s board</Button></div> : <div className="db"><Button variant="gold" size={56} block>Share</Button><Button variant="secondary" size={52} block>Today’s board</Button></div>;
const Total = ({ D, cls = "" }: { D: DD; cls?: string }) => <div className={`dt ${cls}`}><strong>{n(D.total)}</strong><span>of 1,200</span></div>;
const Meta = ({ D }: { D: DD }) => <p className="dm"><span>{D.place}</span><span>{D.streak}</span></p>;
const Mark = ({ c = "#EEF2FF" }: { c?: string }) => <span className="wm" style={{ color: c }}>JOULZ</span>;
const Motif = ({ t, s }: { t: string; s: number }) => <GameMotif type={t as never} size={s} />;

/* A. The grid */
const RowA = ({ D, i }: { D: DD; i: number }) => <div className="ga" data-e={D.d === "empty" ? "" : undefined} style={v({ "--c": COL[i]! })}><div><b>{CATS[i]}</b><FitText as="small">{G(D.g[i]!)}</FitText></div><Sq s={D.s[i]!} i={i} /><Score s={D.s[i]!} /></div>;
const PageA = ({ D }: { D: DD }) => <div className="pg dy a" data-day={D.d}><Head title="Daily Puzzle" right={D.short} /><Total D={D} /><Meta D={D} /><div className="pn ga-p">{CATS.map((c, i) => <RowA key={c} D={D} i={i} />)}</div><Btns D={D} /></div>;
const CardA = ({ D }: { D: DD }) => <div className="sc a"><div className="sc-h"><Mark /><span>Daily Puzzle, {D.short}</span></div><div className="sc-t"><strong>{n(D.total)}</strong><span>of 1,200</span></div><div className="sc-g">{CATS.map((c, i) => <div key={c} style={v({ "--c": COL[i]! })}><b>{c}</b><Sq s={D.s[i]!} i={i} /></div>)}</div><p className="sc-f"><b>Can you beat {n(D.total)}?</b><span>joulz.uk/daily</span></p></div>;

/* B. The wall: the squares are the page */
const PageB = ({ D }: { D: DD }) => <div className="pg dy b" data-day={D.d}><Head title="Daily Puzzle" right={D.short} /><div className="b-h"><Total D={D} /><Meta D={D} /></div><div className="wall">{CATS.map((c, i) => <div key={c} className="wr" style={v({ "--c": COL[i]! })}><Sq s={D.s[i]!} i={i} /><div><b>{c}</b><FitText as="small">{G(D.g[i]!)}</FitText><Score s={D.s[i]!} /></div></div>)}</div><Btns D={D} /></div>;
const CardB = ({ D }: { D: DD }) => <div className="sc b"><div className="sc-g">{CATS.map((c, i) => <Sq key={c} s={D.s[i]!} i={i} />)}</div><div className="sc-b"><div><strong>{n(D.total)}</strong><span>Can you beat it?</span></div><div className="r"><Mark /><span>Daily Puzzle, {D.short}</span><span>joulz.uk/daily</span></div></div></div>;

/* C. The bands: each category is a strip of its own colour, edge to edge */
const PageC = ({ D }: { D: DD }) => <div className="pg dy c" data-day={D.d}><Head title="Daily Puzzle" right={D.short} /><div className="b-h"><Total D={D} /><Meta D={D} /></div><div className="bnds">{CATS.map((c, i) => <div key={c} className="bn" style={v({ "--c": COL[i]! })}><span className="mo"><Motif t={D.g[i]!} s={30} /></span><div><p><b>{c}</b><FitText as="small">{G(D.g[i]!)}</FitText></p><Sq s={D.s[i]!} i={i} /></div><Score s={D.s[i]!} /></div>)}</div><Btns D={D} /></div>;
const CardC = ({ D }: { D: DD }) => <div className="sc c"><div className="sc-h"><div><Mark /><span>Daily Puzzle, {D.short}</span></div><strong>{n(D.total)}</strong></div>{CATS.map((c, i) => <div key={c} className="bn" style={v({ "--c": COL[i]! })}><b>{c}</b><Sq s={D.s[i]!} i={i} /><b className="ds">{D.s[i] ?? 0}</b></div>)}<div className="sc-w"><Disc id="me" s={34} /><FitText as="b">{name("me")}</FitText><span>Can you beat it?<br />joulz.uk/daily</span></div></div>;

export const DailyPage = ({ dir, day = "middling" }: { dir: "A" | "B" | "C"; day?: Day }) => { const D = get(day); return dir === "A" ? <PageA D={D} /> : dir === "B" ? <PageB D={D} /> : <PageC D={D} />; };
const Card = ({ dir, D }: { dir: string; D: DD }) => (dir === "A" ? <CardA D={D} /> : dir === "B" ? <CardB D={D} /> : <CardC D={D} />);
/** The picture alone: 4:5, as every share picture is today (1080 by 1350). */
export const DailyCardOnly = ({ dir, day = "middling" }: { dir: "A" | "B" | "C"; day?: Day }) => <div className="only"><Card dir={dir} D={get(day)} /></div>;

/** Emoji have no half square and no pink or teal one. Every category gets one of the six colours that exist as both a square and a circle; the circle is the half. */
const EM = [["🟦", "🔵"], ["🟩", "🟢"], ["🟧", "🟠"], ["🟥", "🔴"], ["🟪", "🟣"], ["🟨", "🟡"]];
export const line = (s: number | null, i: number) => { const h = [0, 1, 2, 3, 4].reduce((a, k) => a + fill(s, k) * 2, 0), f = Math.floor(h / 2); return EM[i]![0]!.repeat(f) + (h % 2 ? EM[i]![1] : "") + "⬛".repeat(5 - f - (h % 2)); };
const Text = ({ dir, D }: { dir: string; D: DD }): ReactNode => <>
  <p>Joulz Daily Puzzle {D.short}, {n(D.total)}</p>{dir === "A" ? <p>{D.streak}</p> : null}
  <div className="em">{D.s.map((s, i) => <p key={i}><span>{line(s, i)}</span>{dir === "A" ? null : <em>{dir === "B" ? s ?? 0 : `${CATS[i]} ${s ?? 0}`}</em>}</p>)}</div>
  <p>Can you beat {n(D.total)}?</p><p className="lk">joulz.uk/daily</p></>;
/** How it lands in a chat: the picture, then the text on its own for apps that take words only. The chat is only a stand-in. */
export const DailyChat = ({ dir, day = "middling" }: { dir: "A" | "B" | "C"; day?: Day }) => { const D = get(day); return <div className="chat"><div className="ch-t"><Icon name="back" size={22} /><b>Quiz friends</b></div><div className="bub pic"><Card dir={dir} D={D} /></div><div className="bub"><Text dir={dir} D={D} /></div></div>; };
