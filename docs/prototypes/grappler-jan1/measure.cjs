/**
 * Measures the Grappler prototype with the made-up players of players.cjs (none of them is a person).
 *   node measure.cjs bank 40      proves the page's courses: the best run found on each, kept with its thumb list, and how the others did   -> bank.json
 *   node measure.cjs table 24     the three strengths on the first 24 of them
 *   node measure.cjs skills 24    the master on the same courses without one skill at a time
 *   node measure.cjs routine 24   can one learned set of moves win? One run's thumb list on other courses, and a fixed routine
 *   node measure.cjs camera 24    does the picture ever jump, where he stands in it, how many rings are in sight
 * table, skills, routine and camera are added to measured.json.
 */
const { Worker, isMainThread, parentPort } = require("node:worker_threads"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const S = require("./sim.cjs"), P = require("./players.cjs"), Cam = require("./camera.cjs"), D = require("./deal.cjs");
const at = (f) => path.join(__dirname, f), read = (f, or) => { try { return JSON.parse(fs.readFileSync(at(f), "utf8")); } catch { return or; } };
const ROOM = 3001; // the page's courses are dealt for rooms 3001, 3002 and so on; the last tuning was checked on some of the same courses
const sum = (s) => ({ t: s.finished ? +s.finished.toFixed(2) : 0, far: +Math.min(1, s.x / s.c.finish).toFixed(4), falls: s.falls, ...s.n });
function follow(c, next, each) { const s = S.start(c, { quiet: true }); s.n = { ...s.n }; while (s.mode !== S.DONE) { const i = next(s); S.step(s, i); if (each) each(s, i); } return s; }
function tape(log) { let i = 0, now = { down: false, pull: 0 }; return (s) => { while (i < log.length && log[i][0] <= s.tick) { now = { down: !!log[i][1], pull: log[i][2] }; i++; } return now; }; }
const JOB = {
  deal: (j) => D.deal(j.room),
  run: (j) => { const s = P.play(j.who, j.seed, { no: j.no || {}, salt: j.salt || 0, log: !!j.log }); return { ...sum(s), log: j.log ? s.log : undefined }; },
  tape: (j) => sum(follow(S.course(j.seed), tape(j.tape))),
  routine: (j) => sum(D.run(S.course(j.seed), D.routine(j.r))),
  camera: (j) => {
    const c = S.course(j.seed); let cam, pvx = 0, pvy = 0, was = S.RUNNING; const o = { jolt: 0, go: 0, xs: [], two: 0, one: 0, n: 0, head: 0 };
    follow(c, tape(j.tape), (s) => {
      cam ||= Cam.make(s, 390, 650); Cam.step(cam, s, S); const z = Cam.size(cam), dx = (cam.vx - pvx) * z.k, dy = (cam.vy - pvy) * z.k, d = Math.sqrt(dx * dx + dy * dy); pvx = cam.vx; pvy = cam.vy;
      o.jolt = Math.max(o.jolt, d); if (was === S.ROPE && s.mode === S.AIR && !s.bonk) o.go = Math.max(o.go, d); was = s.mode;
      const px = (s.x - cam.x) / z.w, py = (s.y - cam.y) / z.h; o.xs.push(+px.toFixed(3)); o.n++; if (px < 0.04 || px > 0.96 || py < 0.05 || py > 0.96) o.head++;
      let k = 0; for (const q of c.rings) if (q.x > s.x + 20 && q.x < cam.x + z.w - 8 && q.y > cam.y && q.y < cam.y + z.h) k++; if (k >= 2) o.two++; if (k >= 1) o.one++;
    });
    return o;
  },
};
if (!isMainThread) { parentPort.on("message", ([i, j]) => parentPort.postMessage([i, JOB[j.job](j)])); return; }
function all(jobs) {
  return new Promise((done) => {
    const out = []; let next = 0, left = jobs.length;
    for (let k = 0; k < Math.min(os.cpus().length, jobs.length); k++) { const w = new Worker(__filename); const give = () => { if (next < jobs.length) { const i = next++; w.postMessage([i, jobs[i]]); } else w.terminate(); }; w.on("message", ([i, r]) => { out[i] = r; give(); if (!--left) done(out); }); w.on("error", (e) => { throw e; }); give(); }
  });
}
const mid = P.mid, sec = (t) => (t / 60).toFixed(1), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
async function main() {
  const [what = "table", count = "24"] = process.argv.slice(2), n = +count, saved = read("measured.json", {});
  if (what === "bank") {
    const list = await all(Array.from({ length: n }, (_, i) => ({ job: "deal", room: ROOM + i }))), jobs = list.flatMap((seed) => [{ job: "run", who: "best", seed, log: true }, { job: "run", who: "master", seed, log: true }, { job: "run", who: "good", seed }, { job: "run", who: "beginner", seed }]);
    const r = await all(jobs), bank = [];
    list.forEach((seed, i) => { const [a, m, g, b] = r.slice(i * 4, i * 4 + 4), top = a.t && (!m.t || a.t < m.t) ? a : m; bank.push({ seed, best: top.t, master: m.t || m.far, good: g.t || g.far, beginner: b.t || b.far, all: { master: { ...m, log: undefined }, good: g, beginner: b }, log: top.log }); });
    fs.writeFileSync(at("bank.json"), "[\n" + bank.map((b) => JSON.stringify(b)).join(",\n") + "\n]\n"); console.log(bank.length, "courses,", bank.filter((b) => b.best).length, "with a proved run; best runs", sec(Math.min(...bank.map((b) => b.best))), "to", sec(Math.max(...bank.map((b) => b.best)))); return;
  }
  const bank = read("bank.json", []).slice(0, n);
  if (what === "table") {
    saved.table = Object.fromEntries(["master", "good", "beginner"].map((who) => { const r = bank.map((b) => b.all[who]), home = r.filter((q) => q.t), t = home.map((q) => q.t), far = r.map((q) => q.far); return [who, { courses: r.length, home: home.length, fastest: t.length ? +sec(Math.min(...t)) : null, middle: t.length ? +sec(mid(t)) : null, slowest: t.length ? +sec(Math.max(...t)) : null, mean: t.length ? +sec(mean(t)) : null, toSpare: t.length ? +(90 - mean(t) / 60).toFixed(1) : null, far: [Math.min(...far), mid(far), Math.max(...far)].map((v) => Math.round(v * 100)), ...Object.fromEntries(["falls", "catches", "pulls", "kicks", "leaps", "turns", "bonks", "bird"].map((k) => [k, +mean(r.map((q) => q[k])).toFixed(1)])) }]; }));
    console.table(saved.table);
  }
  if (what === "skills") {
    const offs = { "the pump": { pump: 1 }, "his feet": { feet: 1 }, "the canopy": { top: 1 }, "over the top": { over: 1 }, "when to let go": { timing: 1 } }, names = Object.keys(offs);
    const r = await all(names.flatMap((k) => bank.map((b) => ({ job: "run", who: "master", seed: b.seed, no: offs[k] }))));
    // Out of time counts as what is left at his own pace, so a course he no longer finishes still counts.
    const full = (q) => q.t || S.CLOCK / q.far;
    saved.skills = Object.fromEntries(names.map((k, i) => { const d = bank.map((b, j) => (full(r[i * n + j]) - full(b.all.master)) / 60); const sd = Math.sqrt(mean(d.map((v) => (v - mean(d)) ** 2)) / (d.length - 1)); return [k, { seconds: +mean(d).toFixed(1), giveOrTake: +(2 * sd).toFixed(1), middle: +mid(d).toFixed(1), worseOn: d.filter((v) => v > 0).length, of: d.length, stillHome: bank.filter((b, j) => r[i * n + j].t).length }]; }));
    console.table(saved.skills);
  }
  if (what === "routine") {
    const tapes = await all(bank.flatMap((b, i) => [1, 5, 11].map((k) => ({ job: "tape", seed: b.seed, tape: bank[(i + k) % n].log })))), rs = []; for (const go of [0.35, 0.5, 0.65, 0.8]) for (const pull of [-0.45, -0.25]) for (const sd of [0, 2.6]) rs.push({ go, pull, sd });
    const r = await all(rs.flatMap((q) => bank.map((b) => ({ job: "routine", seed: b.seed, r: { ...q, seed: b.seed } })))), full = (q) => q.t || S.CLOCK / q.far, per = rs.map((q, i) => { const a = r.slice(i * n, i * n + n); return { ...q, home: a.filter((v) => v.t).length, seconds: +sec(mean(a.map(full))), falls: +mean(a.map((v) => v.falls)).toFixed(1) }; }).sort((a, b) => a.seconds - b.seconds);
    saved.routine = { otherCourse: { tries: tapes.length, home: tapes.filter((q) => q.t).length, farMiddle: +mid(tapes.map((q) => q.far)).toFixed(3) }, fixed: per }; console.log(saved.routine.otherCourse); console.table(per);
  }
  if (what === "camera") {
    const r = await all(bank.map((b) => ({ job: "camera", seed: b.seed, tape: b.log }))), xs = r.flatMap((q) => q.xs).sort((a, b) => a - b), N = xs.length, add = (k) => r.reduce((a, q) => a + q[k], 0);
    saved.camera = { ticks: N, mostChangeInATick: +Math.max(...r.map((q) => q.jolt)).toFixed(2), mostAtARelease: +Math.max(...r.map((q) => q.go)).toFixed(2), acrossTheScreen: [0.05, 0.5, 0.95].map((f) => Math.round(xs[Math.floor(f * N)] * 100)), nearOrPastAnEdge: +((100 * add("head")) / N).toFixed(2), twoRingsAhead: Math.round((100 * add("two")) / N), oneRingAhead: Math.round((100 * add("one")) / N) }; console.log(saved.camera);
  }
  const now = read("measured.json", {}); now[what] = saved[what]; fs.writeFileSync(at("measured.json"), JSON.stringify(now, null, 1) + "\n"); // two runs side by side keep each other's numbers
}
main();
