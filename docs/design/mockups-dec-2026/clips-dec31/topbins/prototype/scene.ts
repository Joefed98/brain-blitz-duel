/**
 * The picture: the app's own signed stadium (freekick10View.ts), its footballers and its ball, with a pitch wide enough to pass on.
 * It draws one frame of a recorded play; it never changes the play.
 */
import { AdditiveBlending, Color, DoubleSide, Fog, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SphereGeometry, Vector3, type DirectionalLight, type SkinnedMesh } from "three";
import { createHost, type ThreeHost } from "@/lib/three/host";
import { loadProps } from "@/lib/three/loader";
import { cameraMatrices, project, type CameraMatrices, type CameraPose } from "@/lib/three/projection";
import { FREEKICK_3D_URL } from "@/lib/three/games/freekick3d.data";
import { Footballer, KEEP, NAVY, RED, loadFaces } from "@/lib/three/games/footballers";
import { Wake, aimSun, canvasTex, contact, crowdAtlas, dome, envFrom, mesh, nightSky, sun } from "@/lib/three/games/nightKit";
// @ts-expect-error opened by bundle.ts
import { FOG, GH, Goal, HW, Stadium, ballMaterial, pitch } from "@/lib/three/games/freekick10View";
import { manPose } from "./poses";
import type { Snap } from "./sim";

export const W = 390, H = 792; // the world under the 52 px header
/** Life size up close; drawn up to 1.8 times life in the long passing view, so a runner is never a speck. */
export const menScale = (ppm: number): number => Math.max(1, Math.min(1.8, 52 / (1.8 * ppm)));
const BALL = 0.11;
/** The ball is drawn larger the further it is, so it is never under 9 px across. */
export const ballScale = (ppm: number): number => Math.max(BALL, Math.min(0.34, 4.6 / ppm));

export const cam = (p: CameraPose): CameraMatrices => cameraMatrices({ near: 0.5, far: 1200, up: [0, 1, 0], ...p }, W, H);
export const px = (c: CameraMatrices, x: number, y: number, z: number) => project(c, [x, y, z]);
export const ppm = (c: CameraMatrices, x: number, y: number, z: number): number => {
  const e = c.pose.eye, t = c.pose.target, dx = t[0] - e[0], dy = t[1] - e[1], dz = t[2] - e[2], l = Math.hypot(dx, dy, dz);
  const d = ((x - e[0]) * dx + (y - e[1]) * dy + (z - e[2]) * dz) / l;
  return H / 2 / Math.tan((c.pose.fovY * Math.PI) / 360) / Math.max(0.5, d);
};

export class Picture {
  private readonly men = new Map<string, Footballer>();
  private readonly patches: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly rings: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  private readonly ball: Mesh;
  private readonly ballPatch: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly wake = new Wake(40, 0.16, 0.5);
  private readonly root = new Group();
  private readonly marks: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly offside: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private meet!: Mesh<RingGeometry, MeshBasicMaterial>;
  private used = new Set<string>();
  private constructor(readonly host: ThreeHost, private readonly props: Awaited<ReturnType<typeof loadProps>>, private readonly faces: Awaited<ReturnType<typeof loadFaces>>, private readonly key: DirectionalLight, private readonly fill: DirectionalLight, private readonly stadium: InstanceType<typeof Stadium>, private readonly goal: InstanceType<typeof Goal>, private readonly turf: Group) {
    const s = host.scene;
    s.add(this.root);
    for (let i = 0; i < 16; i++) { const c = contact(0.6); this.patches.push(c); s.add(c); }
    this.ball = mesh(new SphereGeometry(1, 40, 28), ballMaterial(), undefined, true, true);
    this.ballPatch = contact(0.8);
    s.add(this.ball, this.ballPatch, this.wake.mesh);
    for (let i = 0; i < 8; i++) {
      const r = new Mesh(new RingGeometry(0.62, 0.72, 48), new MeshBasicMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide, fog: false }));
      r.rotation.x = -Math.PI / 2; r.renderOrder = 2; this.rings.push(r); s.add(r);
    }
    const chev = canvasTex(64, 64, (g) => { g.lineWidth = 15; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.beginPath(); g.moveTo(10, 46); g.lineTo(32, 18); g.lineTo(54, 46); g.stroke(); });
    for (let i = 0; i < 24; i++) {
      const m = new Mesh(new PlaneGeometry(0.9, 0.9), new MeshBasicMaterial({ map: chev, color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
      m.rotation.order = "YXZ"; m.rotation.x = -Math.PI / 2; m.renderOrder = 2; this.marks.push(m); s.add(m);
    }
    this.offside = new Mesh(new PlaneGeometry(52, 0.2), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
    this.offside.rotation.x = -Math.PI / 2; this.offside.renderOrder = 2; s.add(this.offside);
    this.meet = new Mesh(new RingGeometry(0.88, 1, 56), new MeshBasicMaterial({ color: "#ffc83d", transparent: true, opacity: 0.95, depthWrite: false, side: DoubleSide, fog: false }));
    this.meet.rotation.x = -Math.PI / 2; this.meet.renderOrder = 3; s.add(this.meet);
  }
  static async make(canvas: HTMLCanvasElement): Promise<Picture> {
    const [props, faces] = await Promise.all([loadProps(FREEKICK_3D_URL), loadFaces()]);
    const host = createHost(canvas, () => console.error("lost"))!;
    const { scene, renderer } = host, R = new Group();
    scene.add(R);
    scene.fog = new Fog(FOG, 60, 190);
    envFrom(renderer, scene, "#24386e", "#31508f", "#163a1c", [{ dir: [-0.8, 0.9, 0.5], size: 7, color: "#f2f6ff", power: 13 }, { dir: [0.9, 0.9, 0.4], size: 7, color: "#f2f6ff", power: 13 }, { dir: [0, 0.75, -1], size: 9, color: "#dbe7ff", power: 9 }], 0.62);
    const key = sun(scene, "#f3f7ff", 2.5, [-13, 24, 15], [0, 0, 12], 22, 2048, 3), fill = sun(scene, "#e8f0ff", 1.5, [15, 22, 9], [0, 0, 12]);
    sun(scene, "#a9c8ff", 1.9, [3, 16, -22], [0, 0, 0]);
    scene.add(dome(nightSky()));
    const { turf } = pitch(R, 9000), goal = new Goal(R, true);
    const atlas = crowdAtlas(renderer, props, [{ shirt: "#1b3f9c" }, { shirt: "#22418f" }, { shirt: "#e9edf6" }, { shirt: "#152a66" }, { shirt: "#d8a63c" }, { shirt: "#2f6bd8" }, { shirt: "#c23342" }, { shirt: "#39415a" }], { power: 2.6, amb: 1.3, from: [1, 5, 5] });
    const st = new Stadium(R, atlas, false);
    for (const l of st.lamps) l.g.visible = false;
    st.roof.position.y = 7.6;
    return new Picture(host, props, faces, key, fill, st, goal, turf);
  }
  private man(team: number, num: string, look: number): Footballer {
    const id = `${team}:${num}`;
    let f = this.men.get(id);
    if (!f) {
      f = new Footballer(this.props, this.faces, look, team === 2 ? KEEP : { ...(team ? RED : NAVY), num }, team === 2, true);
      this.men.set(id, f);
      this.root.add(f.g);
    }
    this.used.add(id);
    return f;
  }
  draw(s: Snap, c: CameraMatrices, ratio: number, sec: number): void {
    const e = c.pose.eye;
    this.used.clear();
    let pi = 0, ri = 0, mi = 0;
    for (const m of s.men) {
      const f = this.man(m.team, m.num, m.look), p = manPose(m, sec);
      f.pose(p.pose);
      const big = menScale(ppm(c, m.x, 0.9, m.z));
      f.put(p.x, p.y, p.z, p.yaw, big * (m.team === 2 ? 1 : 1.03));
      const q = this.patches[pi++]!, a = p.px ?? p.x, b = p.pz ?? p.z;
      q.visible = true; q.position.set(a, 0.006, b); q.scale.set(0.95 * big, 0.85 * big, 1); q.material.opacity = Math.max(0.15, 0.62 - 0.5 * (p.up ?? 0));
      if (m.ring) {
        const r = this.rings[ri++];
        if (r) { r.visible = true; r.position.set(m.x, 0.012, m.z); r.scale.setScalar(0.8 + 0.4 * big); r.material.opacity = 0.75 * m.ring; r.material.color.set(m.off ? "#ff5a4f" : "#d8efff"); }
      }
      for (const k of m.ahead ?? []) {
        const x = this.marks[mi++];
        if (!x) break;
        x.visible = true; x.position.set(k.x, 0.014, k.z); x.rotation.y = k.yaw; { const u = menScale(ppm(c, k.x, 0, k.z)); x.scale.set(1.05 * u, 1.5 * u, 1); } x.material.opacity = k.a; x.material.color.set(m.off ? "#ff5a4f" : "#ffffff");
      }
    }
    for (const [id, f] of this.men) if (!this.used.has(id)) f.g.visible = false;
    for (; pi < this.patches.length; pi++) this.patches[pi]!.visible = false;
    for (; ri < this.rings.length; ri++) this.rings[ri]!.visible = false;
    for (; mi < this.marks.length; mi++) this.marks[mi]!.visible = false;
    this.offside.visible = s.offside !== null;
    if (s.offside) { this.offside.position.set(0, 0.011, s.offside.z); this.offside.material.opacity = s.offside.a; this.offside.material.color.set(s.offside.red ? "#ff5a4f" : "#ffffff"); }
    this.meet.visible = s.meet !== null;
    if (s.meet) { this.meet.position.set(s.meet.x, 0.016, s.meet.z); this.meet.scale.setScalar((0.42 + 0.95 * s.meet.close) * menScale(ppm(c, s.meet.x, 0, s.meet.z))); this.meet.material.opacity = 0.95 * s.meet.a; }
    const b = s.ball, r = ballScale(ppm(c, b.x, b.y, b.z));
    this.ball.position.set(b.x, Math.max(b.y, r), b.z);
    this.ball.scale.setScalar(r);
    this.ball.rotation.set(-b.roll, b.turn, 0, "YXZ");
    const low = 1 - Math.min(1, b.y / 3);
    this.ballPatch.position.set(b.x, 0.009, b.z);
    this.ballPatch.scale.setScalar((0.3 + 0.2 * (1 - low)) * (r / BALL) ** 0.8);
    this.ballPatch.material.opacity = 0.35 + 0.45 * low;
    this.wake.set(s.trail.map((q) => [q[0], Math.max(q[1], r), q[2]] as const), e, s.trailA);
    this.goal.push(s.net?.x ?? 0, s.net?.y ?? 0, s.net?.d ?? 0, s.net?.age ?? 0);
    this.goal.corners.forEach((k: { g: Group; fill: MeshBasicMaterial; rim: MeshBasicMaterial }, i: number) => {
      const hit = s.corner === (i ? 1 : -1);
      k.g.position.set((i ? 1 : -1) * 2.96, 1.74, -0.02);
      k.g.scale.setScalar(0.62);
      k.fill.opacity = hit ? 0.5 : 0.13 * s.shot; k.rim.opacity = hit ? 1 : 0.3 + 0.5 * s.shot;
    });
    this.turf.position.set(b.x, 0, b.z);
    const mid = [e[0] * 0.4 + c.pose.target[0] * 0.6, 0, s.sun] as const;
    aimSun(this.key, mid); aimSun(this.fill, mid);
    const u = this.stadium.people.material.uniforms;
    u["eye"]!.value.set(...e); u["up"]!.value = s.cheer; u["hush"]!.value = s.hush; u["t"]!.value = sec; u["dim"]!.value = 1;
    u["cap"]!.value.set(0, 1e6);
    this.stadium.wave(sec, s.cheer);
    this.host.setCamera(c);
    this.host.render(W, H, ratio);
  }
}
