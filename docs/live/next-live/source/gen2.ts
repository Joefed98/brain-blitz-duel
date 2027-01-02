/** Makes gen/puck3d.ts and gen/curl3d.ts: the two games' own 3D pictures, with the other player's pieces added. bun gen2.ts, from the repo root. */
const cut = async (path: string, swaps: [string, string][], out: string, dir: string) => {
  let t = (await Bun.file(path).text()).replaceAll('from "../', 'from "@/lib/three/').replaceAll('from "./', `from "${dir}/`).replaceAll('import("./', `import("${dir}/`);
  for (const [a, b] of swaps) { if (!t.includes(a)) throw new Error(`gone from ${path}: ${a}`); t = t.replace(a, b); }
  await Bun.write(`${import.meta.dir}/gen/${out}`, `// @ts-nocheck\n// Made by gen2.ts from ${path}. Not app code.\n${t}`);
};
/* Puck Rush: the keeper goes, the rival's stick (the same model, in their colour) stands at the far end, and your own end has a goal. */
await cut("src/lib/three/games/puckhall3d.ts", [
  ["class PuckHall implements", "export class PuckHall implements"],
  // The hood's ten lamps are Practice's: here five are yours and five theirs.
  ["    this.hoodLamps(rules.target);", "    this.hoodLamps(10);"],
  ["      const a = plLampGlow(s, f.fin, i);\n      l.bulb.material = a > 0 ? l.on : l.off;", `      const [ga, gb] = s.live.goals, mine = i < 5, lit = mine ? i < ga : 9 - i < gb, a = !lit ? 0 : s.live.fresh === (mine ? i : 9 - i) && s.live.lit === (mine ? "you" : "them") ? 0.95 : 0.3;
      if (!mine && !l.red) { l.red = l.on.clone(); l.red.emissive.set("#ff3018"); l.red.color.set("#4a0c04"); l.glow.material = l.glow.material.clone(); l.glow.material.color.set("#ff3a18"); }
      l.bulb.material = a > 0 ? (mine ? l.on : l.red) : l.off;`],
  ["    this.streak = this.buildStreak();", `    this.streak = this.buildStreak();
    this.keeper.visible = false;
    const dye = (m) => { const q = m.clone(); if (q.color) q.color.set(state.live.away ? "#6a7390" : "#ff6a34"); if (q.emissive) { q.emissive.set(state.live.away ? "#20263a" : "#ff4a14"); q.emissiveIntensity = 0.28; } return q; };
    this.stick.children.slice(0, 2).forEach((c) => this.rival.add(new Mesh(c.geometry, [].concat(c.material).map(dye))));
    this.rival.children[1].position.copy(this.stick.children[1].position); this.rival.children[1].rotation.copy(this.stick.children[1].rotation); this.rival.children[1].material = this.rival.children[1].material[0];
    this.knob.children.forEach((c) => this.rival.add(new Mesh(c.geometry, [].concat(c.material).map(dye))));
    this.rival.scale.setScalar(R.stick); this.rival.rotation.y = Math.PI;
    { const z = RAIL_H * 0.6, gh = GOAL.half, lit = state.live.lit; scene.add(kit.halo(b(-gh, -HL, z), b(gh, -HL, z), 0.2, lit === "them" ? "#ff8657" : "#ffb21c", 1), kit.halo(b(-gh, -HL, z), b(gh, -HL, z), 0.05, "#fff2cc", 1)); }`],
  ["this.moving = [this.keeper, this.puck, this.stick,", "this.moving = [this.rival, this.keeper, this.puck, this.stick,"],
  ["  private readonly keeper = new Group();", "  private readonly keeper = new Group();\n  private readonly rival = new Group();"],
  ["    const flex = plKnobFlex(s);", "    this.rival.position.copy(b(s.live.x, s.live.y, 0));\n    const flex = plKnobFlex(s);"],
  ["    this.glass.set(plGlassLights(s, f));", "    this.glass.set([...plGlassLights(s, f).filter((q) => !(q.rgb === null && Math.abs(q.y - k.y) < 0.02 && Math.abs(q.x - k.x) < 0.02)), { x: s.live.x, y: s.live.y, r: R.stick * 1.42, rgb: null, a: 0.78 }, ...(s.live.glow ?? [])]);"],
  ["    drawPuckLookOver(ctx, state as PrState, size, this);", ""],
], "puck3d.ts", "@/lib/three/games");
/* Curl Champ: on the rival's turn the stone waiting in the hand is red, and so are their rail, line and target. */
await cut("src/lib/three/games/curling3dHall.ts", [
  ["    if (setting) put(startX, HOG_NEAR - CURL_RAIL_Z * 100, true,", "    if (setting) put(startX, HOG_NEAR - CURL_RAIL_Z * 100, !s.rivalTurn,"],
  ["    if (held) put(held.x, held.y, true,", "    if (held) put(held.x, held.y, !s.rivalTurn,"],
  ["this.rail.set([[-edge, lineZ], [0, lineZ], [edge, lineZ]], setting ? 0.0225 : 0.03, new Color(BLUE)", "this.rail.set([[-edge, lineZ], [0, lineZ], [edge, lineZ]], setting ? 0.0225 : 0.03, new Color(s.rivalTurn ? RED : BLUE)"],
], "curl3d.ts", "@/lib/three/games");
