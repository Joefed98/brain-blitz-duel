import { envFrom, glb, mat, mesh, put, soldier, sun, T, type Shot } from "./kit";
const q = new URLSearchParams(location.search);
export const shots: Shot[] = [
  {
    name: "view",
    async run(c) {
      const names = q.get("m")!.split(",");
      c.scene.background = new T.Color(q.get("bg") ?? "#5b6472");
      envFrom(
        c.host,
        "#c8d4e8",
        "#8f97a6",
        "#3a3f4a",
        [{ dir: [-1, 1, 1], size: 12, color: "#fff", power: 6 }],
        0.7,
      );
      sun(c.scene, "#fff2dd", 2.6, [-6, 10, 8], [names.length * 0.6 - 0.6, 0, 0], 8);
      const f = mesh(new T.PlaneGeometry(60, 60), mat(q.get("floor") ?? "#6f7683", 0.9));
      f.rotation.x = -Math.PI / 2;
      c.scene.add(f);
      const gap = Number(q.get("gap") ?? 1.2),
        yaw = Number(q.get("yaw") ?? 0);
      const cols = Number(q.get("cols") ?? 99);
      for (const [i, n] of names.entries())
        put(
          c.scene,
          soldier(await glb(n)),
          [(i % cols) * gap, 0, -Math.floor(i / cols) * 2.4],
          yaw,
        );
      const n = Math.min(cols, names.length),
        cx = ((n - 1) * gap) / 2,
        d = Number(q.get("d") ?? 4.2),
        y = Number(q.get("y") ?? 0.95);
      c.cam([cx, y + Number(q.get("up") ?? 0.35), d], [cx, y, 0], Number(q.get("fov") ?? 30));
    },
  },
];
