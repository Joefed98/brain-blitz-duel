/** A die as the phone shows it (signed 27 Dec 2026: docs/design/mockups-dec-2026/party-games, tv-round): ivory, a little turned, its one a bolt. */
const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
/** A number that can stand beside it on a real die. */
const BESIDE = [2, 2, 6, 6, 6, 6, 3] as const;

export function PartyDie({ face, lit }: { face: number; lit?: boolean | undefined }) {
  return (
    <svg className="party-die" viewBox="0 0 100 100" data-lit={lit === undefined ? undefined : lit ? "on" : "off"} aria-hidden="true">
      <g transform="rotate(-11 50 50) translate(50 45)">
        <path className="party-die-side" d="M-34 18h68l-4 29q-1 6-7 6h-46q-6 0-7-6z" />
        {PIPS[BESIDE[face]!]!.map(([x, y], i) => <ellipse key={i} className="party-die-pip" cx={x * 17} cy={39 + y * 7.5} rx="5.4" ry="2.8" />)}
        <rect className="party-die-top" x="-36" y="-40" width="72" height="70" rx="13" />
        {face === 1 ? <path className="party-die-bolt" d="M5-28-13-1h12L-6 20 14-9H2z" /> : PIPS[face]!.map(([x, y], i) => <circle key={i} className="party-die-pip" cx={x * 19} cy={-5 + y * 19} r="7" />)}
      </g>
    </svg>
  );
}
