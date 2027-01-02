// Made-up players of three strengths, playing the real rules (sim.js) with a person's errors.
//   node tools/players.mjs <level> <deals.json> [grip=anywhere] [style=mixed|roll] [rounds]
// Every error below is a guess at a person, not a measurement of one.
import "../sim.js";
import { readFileSync } from "node:fs";

export const PLAYERS = {
  // think: s to have a first idea; again: s before another go; draw: px a hand is off at each end; ideas: lines weighed up;
  // reach: s to get the thumb from Drop to the pull; aim: how far off the pull starts (share) and the best it gets;
  // lean: degrees off; late: s the letting go is off on average, and its spread; lead: px off in reading a moving pot;
  // lost: how likely the first drop that wants a pluck gets none; thrift: how much it minds the ink goal.
  beginner: { think: 3.2, again: 1.8, draw: 13, ideas: 7, longer: 1.35, reach: 0.5, aim0: 0.24, aim: 0.09, lean: 5, bias: 0.05, spread: 0.105, lead: 24, learn: 0.86, lost: 0.5, thrift: 0.2 },
  average:  { think: 2.1, again: 1.1, draw: 7, ideas: 16, longer: 1.18, reach: 0.34, aim0: 0.17, aim: 0.05, lean: 3, bias: 0.03, spread: 0.06, lead: 13, learn: 0.85, lost: 0.15, thrift: 0.6 },
  strong:   { think: 1.2, again: 0.6, draw: 3.5, ideas: 40, longer: 1.05, reach: 0.24, aim0: 0.1, aim: 0.022, lean: 1.4, bias: 0.012, spread: 0.028, lead: 5, learn: 0.85, lost: 0, thrift: 1.3 },
};
// The three ways of taking hold: extra s to get there, how often the thumb misses the thing it must touch, and what
// hiding the landing does to the timing and the aim.
export const GRIPS = {
  bridge:   { reach: 0.3, miss: { beginner: 0.16, average: 0.08, strong: 0.03 }, time: 1.45, aim: 1.4 },
  ring:     { reach: 0.24, miss: { beginner: 0.1, average: 0.05, strong: 0.02 }, time: 1, aim: 1 },
  anywhere: { reach: 0, miss: { beginner: 0, average: 0, strong: 0 }, time: 1, aim: 1 },
};
const DEG = Math.PI / 180, { clamp } = RB;

const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** The pull and lean in the middle of what pots, from where the coin will meet the bridge. */
function aimFor(d, bridges, n, potAt, wide = 0, quick = false) {
  const br = bridges[n.i], [lo, hi] = RB.leanRoom(br, RB.along(br, n.x, n.y));
  const still = { ...d, pot: { ...d.pot, x: potAt, amp: 0, w: d.pot.w - wide } };
  let best = null;
  for (let lean = -36; lean <= 36; lean += 6) {
    if (lean < lo || lean > hi) continue;
    let from = -1;
    if (quick && lean) continue;
    const steps = quick ? 14 : 26;
    for (let k = 1; k <= steps + 1; k++) {
      const P = (br.most * k) / steps, ok = k <= steps && RB.throwWay(still, bridges, n.i, n.x, n.y, P, lean, 1, n.t, 300).end === "pot";
      if (ok && from < 0) from = k;
      if (!ok && from >= 0) {
        // Room in the pull itself, with a small liking for a straight pull.
        const mid = ((from + k - 1) / 2 / steps) * br.most, room = ((k - from) / steps) * br.most / mid - Math.abs(lean) / 400;
        if (!best || room > best.room) best = { pull: mid, lean, room };
        from = -1;
      }
    }
  }
  return best;
}
const line = (a, b) => RB.bridge([a, b]);
const rollsIn = (d, bridges, t) => RB.way(RB.spoutCoin(d), d, bridges, t + RB.RATTLE, 500).end === "pot";
function landing(d, bridges, t) {
  const s = RB.drop(d, "easy", bridges, t);
  return s.next;
}
const fits = (br) => br && br.pts.every((p) => p.x >= 4 && p.x <= RB.W - 4 && p.y <= RB.FLOOR_Y);

/** An idea of what to draw: a rolling line where one is seen to work, or a bridge to pluck. */
function plan(d, p, r, style, tried) {
  const dir = Math.sign(d.pot.x - d.spout.x), ideas = [];
  const still = { ...d, pot: { ...d.pot, amp: 0 } };
  if (d.kind === "two") {
    const { one, two } = d.proof.pluck, g = p.longer;
    const longer = (b, k) => { const m = { x: (b.a.x + b.b.x) / 2, y: (b.a.y + b.b.y) / 2 }; return [{ x: m.x + (b.a.x - m.x) * k, y: m.y + (b.a.y - m.y) * k }, { x: m.x + (b.b.x - m.x) * k, y: m.y + (b.b.y - m.y) * k }]; };
    return style === "roll" ? null : [[one.a, one.b], longer(two, Math.min(g, 1.2))];
  }
  for (let k = 0; k < p.ideas; k++) {
    const roll = style === "roll" || (d.kind !== "above" && r() < (d.kind === "ramp" ? 0.8 : 0.35));
    const y = d.spout.y + (roll ? 70 + r() * 260 : 150 + r() * 220), deg = roll ? 8 + r() * 44 : r() * 40, len = 50 + r() * (roll ? 200 : 170), back = roll ? 16 + r() * 24 : len / 2;
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    const a = { x: d.spout.x - dir * back * c, y: y - back * s }, b = { x: d.spout.x + dir * (len - back) * c, y: y + (len - back) * s }, br = line(a, b);
    if (!fits(br) || br.len > d.ink) continue;
    if (roll) { if (rollsIn(still, [br], 0)) ideas.push({ lines: [[a, b]], worth: 0.8 + (p.thrift * RB.inkPoints(br.len, d.goal)) / 8 - tried * 0.2 }); continue; }
    const n = landing(still, [br], 0);
    const best = n && aimFor(still, [br], n, d.pot.x, 0, true);
    if (best) ideas.push({ lines: [[a, b]], worth: Math.min(best.room, 0.5) * 2 + (p.thrift * RB.inkPoints(br.len, d.goal)) / 8 });
  }
  ideas.sort((x, y) => y.worth - x.worth);
  return ideas[0]?.lines ?? null;
}

/** One round. Returns the score and what each drop took. */
export function round(drops, level, who, grip, style, r) {
  const p = { ...PLAYERS[who] }, G = GRIPS[grip], L = RB.LEVELS[level];
  let clock = RB.SECONDS * 60, t = 0;
  const done = [], notes = [];
  const spend = (s) => { const k = Math.round(s * 60); clock -= k; t += k; };
  for (const d of drops) {
    let tries = 0, got = null, own = { bias: p.bias, spread: p.spread * G.time, aim: p.aim * G.aim, draw: p.draw };
    let bridges = null;
    const first = { tries: 0 };
    spend(p.think * (0.7 + r() * 0.6) * (d.kind === "two" ? 1.4 : 1));
    while (clock > 0 && !got) {
      if (!bridges) {
        const lines = plan(d, p, r, style, tries);
        if (!lines) { spend(1.2); if (style === "roll" && ++first.tries > 6) { clock = Math.min(clock, 0); } continue; }
        bridges = lines.map(([a, b]) => line({ x: a.x + normal(r) * own.draw * 0.7, y: a.y + normal(r) * own.draw }, { x: b.x + normal(r) * own.draw, y: b.y + normal(r) * own.draw })).filter(Boolean);
        for (const br of bridges) spend(0.35 + br.len / 420);
        if (bridges.reduce((n, b) => n + b.len, 0) > d.ink) { bridges = null; continue; }
      }
      // The beads show whether it rolls in and how far a full pull would go, so a hopeless line is drawn again.
      const roll = style === "roll" || rollsIn({ ...d, pot: { ...d.pot, amp: 0 } }, bridges, t);
      const target = d.kind === "two" ? bridges.length - 1 : 0;
      if (!roll && d.kind !== "two") {
        const n = landing(d, bridges, t);
        if (!n || !aimFor(d, bridges, n, d.pot.x, -10)) { spend(0.4); bridges = null; if (clock <= 0) break; continue; }
      }
      if (roll && d.pot.amp) {
        // Wait for the pot, and press a little off.
        for (let k = 0; k < d.pot.period; k += 6) if (rollsIn(d, bridges, t + k)) { spend(k / 60 + Math.abs(normal(r)) * own.spread); break; }
      }
      tries++;
      spend(0.25);
      const s = RB.drop(d, level, bridges, t);
      let hold = null;
      const lost = d.kind === "gap" && tries === 1 && r() < p.lost;
      const press = s.tick, from = press + Math.round((p.reach + G.reach) * (0.8 + r() * 0.4) * 60 + (r() < G.miss[who] ? 30 : 0));
      for (let k = 0; k < 900 && !s.end; k++) {
        RB.step(s);
        if (roll || lost) continue;
        const n = s.next;
        if (!hold && s.tick >= from && n && (n.i === target || (d.kind !== "two" && n))) {
          const at = d.pot.amp ? RB.potX(d, n.t + 58) + normal(r) * p.lead : d.pot.x;
          const best = aimFor(d, bridges, n, at, -8) ?? { pull: bridges[n.i].most, lean: 0 };
          RB.grab(s);
          // Each quarter second of looking halves how far off the pull is, down to this player's best with what the level shows.
          const looks = Math.max(0, (n.at - s.tick) / 15 - 1), blind = L.see > 200 || tries > 2 ? 1 : L.see > 60 ? 1.15 : L.see > 30 ? 1.45 : 1.8;
          const off = Math.max(own.aim * blind, p.aim0 * 0.5 ** looks);
          RB.pull(s, best.pull * (1 + normal(r) * off), best.lean + normal(r) * p.lean * blind);
          hold = { go: n.at + Math.round((own.bias + normal(r) * own.spread) * 60) };
        }
        if (hold && s.tick >= hold.go) {
          RB.release(s);
          hold = null;
          // One pluck a drop, but a coin that comes back down on a bridge may be plucked again.
        }
      }
      clock -= s.tick;
      t += s.tick;
      if (s.end === "pot") got = { used: bridges.reduce((n, b) => n + b.len, 0), goal: d.goal, tries };
      else {
        const y = RB.why(s);
        notes.push(`${d.kind}: ${y.head}`);
        own.bias *= 0.6; own.spread *= p.learn; own.aim *= p.learn; own.draw *= p.learn;
        spend(p.again * (0.7 + r() * 0.6));
        // Another line now and then; mostly the same one with a better pull.
        if (roll || r() < 0.3 || (y.head === "Nothing to land on")) bridges = null;
      }
    }
    done.push(got);
    if (!got) break;
  }
  while (done.length < 6) done.push(null);
  return { ...RB.score(level, done, clock / 60), left: clock / 60, done, notes };
}

if (process.argv[1]?.endsWith("players.mjs")) {
  const [level, file, grip = "anywhere", style = "mixed", most = "999"] = process.argv.slice(2);
  const deals = JSON.parse(readFileSync(file, "utf8")).slice(0, Number(most));
  const q = (a, f) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))];
  for (const who of Object.keys(PLAYERS)) {
    const all = deals.map((d, i) => round(d, level, who, grip, style, RB.random(77 + i * 13)));
    const tot = all.map((a) => a.total), mean = (f) => all.reduce((n, a) => n + f(a), 0) / all.length;
    const per = RB.KINDS.map((k, i) => { const got = all.map((a) => a.done[i]).filter(Boolean); const reached = i ? all.filter((a) => a.done[i - 1]).length : all.length; return `${k} ${reached ? Math.round((100 * got.length) / reached) : "-"}%${got.length ? `/${(got.reduce((n, g) => n + g.tries, 0) / got.length).toFixed(1)}` : ""}`; }).join("  ");
    const why = {};
    for (const a of all) for (const n of a.notes) why[n.split(": ")[1]] = (why[n.split(": ")[1]] ?? 0) + 1;
    console.log(`${level.padEnd(6)} ${grip}/${style} ${who.padEnd(8)} median ${q(tot, 0.5)} (${q(tot, 0.1)} to ${q(tot, 0.9)})  coins ${mean((a) => a.coins).toFixed(1)}  ink ${mean((a) => a.ink).toFixed(0)}  all six ${Math.round(100 * mean((a) => +(a.coins === 6)))}%, with ${Math.round(q(all.filter((a) => a.coins === 6).map((a) => a.left).concat(0), 0.5))} s left\n        potted of those who got there / tries: ${per}\n        misses: ${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  }
}

// How passable the first drop is for somebody who only draws "a slope from the spout towards the pot" and never looks at the beads.
if (process.argv[1]?.endsWith("players.mjs")) {
  const [level, file] = process.argv.slice(2), deals = JSON.parse(readFileSync(file, "utf8")), r = RB.random(5);
  let first = 0, three = 0, n = 0;
  for (let k = 0; k < 4000; k++) {
    const d = deals[k % deals.length][0], dir = Math.sign(d.pot.x - d.spout.x), far = Math.abs(d.pot.x - d.spout.x);
    let won = 0;
    for (let go = 1; go <= 3 && !won; go++) {
      const y = d.spout.y + 60 + r() * 190, a = { x: d.spout.x - dir * (8 + r() * 40), y }, b = { x: d.spout.x + dir * far * (0.3 + r() * 0.6), y: y + 15 + r() * 110 };
      if (rollsIn(d, [line(a, b)], 0)) won = go;
    }
    n++;
    if (won === 1) first++;
    if (won) three++;
  }
  console.log(`${level.padEnd(6)} drop 1, any slope at all, never looking at the beads: in first go ${Math.round((100 * first) / n)}%, within three ${Math.round((100 * three) / n)}%`);
}
