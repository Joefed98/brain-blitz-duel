/**
 * Gridlock's wide banks in short form (2 Jan 2027, unblockWideBank.server.ts): three characters a vehicle in id order (a, b, c, d
 * for a two- or three-space car across, then down; row; column), the gates' ends, then two characters a slide (the vehicle in
 * base 36, the bay it stops in). Its length is the par. Unpacks to the joint bank's own text. Server only.
 */
const SHAPES = ["h2", "h3", "v2", "v3"] as const;

/** "layout|gates|par|slides" as the builders write it, packed. */
export function packJoint(entry: string): string {
  const [layout = "", gates = "", , line = ""] = entry.split("|");
  const cars = layout.split(",").map((v, i) => {
    const m = /^(\d+)([hv])(\d)(\d)(\d)$/.exec(v);
    const shape = m ? SHAPES.indexOf(`${m[2]}${m[3]}` as (typeof SHAPES)[number]) : -1;
    if (!m || Number(m[1]) !== i || shape < 0) throw new Error(`can't pack ${v}`);
    return `${"abcd"[shape]}${m[4]}${m[5]}`;
  });
  const slides = line.split(";").map((s) => s.split(":")).map(([car, to]) => `${Number(car).toString(36)}${to}`);
  return `${cars.join("")}|${gates.replace(/\d/g, "")}|${slides.join("")}`;
}

export function unpackJoint(packed: string): string {
  const [cars = "", ends = "", line = ""] = packed.split("|");
  const layout = (cars.match(/.../g) ?? []).map((v, i) => `${i}${SHAPES["abcd".indexOf(v[0]!)]}${v.slice(1)}`);
  const slides = (line.match(/../g) ?? []).map((s) => `${parseInt(s[0]!, 36)}:${s[1]}`);
  return [layout.join(","), [...ends].map((e, i) => `${i}${e}`).join(""), slides.length, slides.join(";")].join("|");
}
