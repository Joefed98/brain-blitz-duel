"""Adds the "art" parts (the hall alone, one hero alone, one stone alone) to the signed mockup's own scene.

    python3 -I scripts/three-art/curling/scene.py <the mockup's source-a/scenes>   writes curlart.ts beside its curl.ts
"""
import re,sys
p=sys.argv[1]; s=open(p+'/curl.ts').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b,n)
r('const small = c.small,','''const Q=(k:string,d:number)=>+(c.q.get(k)??d); const art=c.q.get("part")??"", up=Q("up",0);
  const small = c.small,''')
r('''const far = frame === "start" || frame === "mid" || motion > 0,''','''const far = frame === "start" || frame === "mid" || motion > 0 || art === "hall",''')
r('const w = 2 * SW * PX' if 'const w = 2 * SW * PX' in s else 'w = 2 * SW * PX','w = 2 * SW * PX')
# the ice: hidden for the hall alone; no stones or preview in any art part
r('ice.receiveShadow = true;\n  c.scene.add(ice);','ice.receiveShadow = true;\n  c.scene.add(ice);\n  if (art === "hall") ice.visible = false;')
r('const full = far || frame === "aim";','const full = far || frame === "aim" || !!art;')
r('if (frame === "aim" && p[1]! < 15) return;','if ((frame === "aim" || art === "house") && p[1]! < 15) return;')
r('const close = frame === "sweep" || motion === 3 || motion === 4;','const close = art ? Q("blur",0)>0 : frame === "sweep" || motion === 3 || motion === 4;')
r('small ? 5 : 5.5);','art ? Q("blur",0) : small ? 5 : 5.5);')
# boards out of the hall alone
r('  st.get("bulbs")!.material = K.lit("#ffffff", 1.2);','''  st.get("bulbs")!.material = K.lit("#ffffff", 1.2);
  if (art) for (const n of ["hall","bulbs"]) st.get(n)!.scale.x = 2.375/2.35;
  if (art === "hall") {
    const h = st.get("hall")!;
    const cutB = (m: T.Material) => { const n = m.clone(); n.onBeforeCompile = (q) => {
      q.vertexShader = q.vertexShader.replace("#include <common>","#include <common>\\nvarying vec3 vB;").replace("#include <begin_vertex>","#include <begin_vertex>\\nvB=(modelMatrix*vec4(position,1.)).xyz;");
      q.fragmentShader = q.fragmentShader.replace("#include <common>","#include <common>\\nvarying vec3 vB;").replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\\nif(abs(vB.x)<2.75&&vB.y<.5&&-vB.z<17.6)discard;"); }; return n; };
    h.material = Array.isArray(h.material) ? h.material.map(cutB) : cutB(h.material);
  }''')
r(')[motion ? "sweep" : frame === "aim" ? "mid" : frame]!;',')[motion ? "sweep" : frame === "aim" ? "mid" : frame]!;\n  if (art) { D1.h = []; delete D1.red; }')
r('''  // while aiming, the red throw's preview''','''  // while aiming''')
r('''  if (frame === "aim")
    D1.red = {''','''  if (frame === "aim" && !art)
    D1.red = {''')
r('  if (!fin) {\n    const t = K.canvas(384','  if (!fin && !art) {\n    const t = K.canvas(384')
r('  if (motion) {\n    const push','  if (art) {\n    // the camera comes from the query\n  } else if (motion) {\n    const push')
r('  const cq = c.q.get("cam");','''  const hide: T.Object3D[] = [];
  if (art === "hero") {
    // one pose alone on a clear ground, through the game's own camera
    const kit = c.q.get("kit")!, name = c.q.get("name")!;
    const a = (await K.kitOf(kit))(name);
    const x = Q("hx",0), y = Q("hy",0), rr = Q("hr",0);
    a.rotation.y = rr; a.receiveShadow = false; a.castShadow = true;
    const [ox, oy] = name === "sweep" ? spot.sweep : name === "slide" || name === "release" ? [spot.handle[0], spot.handle[1]] : [0, 0];
    const co = Math.cos(rr), si = Math.sin(rr);
    a.position.copy(b(x - (ox * co - oy * si), y - (ox * si + oy * co), 0));
    c.scene.add(a);
    for (const o of c.scene.children) if (o !== a && !(o as T.Light).isLight && !(o instanceof T.Object3D && o.type === "Object3D" && !o.children.length)) hide.push(o);
    const cx = a.position.x, cz = a.position.z;
    key.position.set(cx - 2.2, 7, cz + 1.6); key.target.position.set(cx, 0, cz - 0.6);
    rim.position.set(cx + 2.5, 4.5, cz - 7); rim.target.position.set(cx, 0, cz);
    // his shadow on the ice, alone
    const sm = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: 0.34, color: "#1b3a78" }));
    sm.rotation.x = -Math.PI / 2; sm.position.set(cx, 0.001, cz); sm.receiveShadow = true;
    if (c.q.get("shadow") !== "0") { c.scene.add(sm); c.scene.add(K.shade(new T.Vector3(cx, 0.002, cz), 1.1, 0.3)); }
    for (const o of hide) o.visible = false;
    c.scene.fog = null; c.scene.background = null;
    c.mirrors.length = 0;
    c.host.renderer.setClearColor(0, 0);
    (window as unknown as { __hero?: unknown }).__hero = a;
  }
  if (art === "stone") {
    // the stone alone, its handle left off (the game draws and turns that), from a height the query names
    const m = stone(0, 0, c.q.get("who") as "g" | "r", 0.4);
    m.material = (m.material as T.Material[]).map((q) => { const n = q.clone(); if (n.name !== "cap") return n; n.onBeforeCompile = (z) => {
      z.vertexShader = z.vertexShader.replace("#include <common>","#include <common>\\nvarying float vY;varying vec3 vP;").replace("#include <begin_vertex>","#include <begin_vertex>\\nvY=position.y;vP=position;");
      z.fragmentShader = z.fragmentShader.replace("#include <common>","#include <common>\\nvarying float vY;varying vec3 vP;").replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\\nif(vY>.9||vY>.8965-length(vP.xz)*.0238)discard;"); }; return n; });
    m.castShadow = false;
    for (const o of c.scene.children) if (o !== m && !(o as T.Light).isLight) o.visible = false;
    key.position.set(-2.2, 7, 1.6); key.target.position.set(0, 0, -0.6); rim.position.set(2.5, 4.5, -7); rim.target.position.set(0, 0, 0);
    c.scene.fog = null; c.scene.background = null; c.mirrors.length = 0; c.host.renderer.setClearColor(0, 0);
  }
  const cq = c.q.get("cam");''')
r('fov = v[4]!;','fov = v[4]!;\n    fov = (2 * Math.atan(Math.tan((fov * D) / 2) * Q("fk", 1))) / D;')
r('||abs(vHall.x)>${(SW + 2.95).toFixed(2)})discard;','||abs(vHall.x)>${(SW + 2.95).toFixed(2)}${art === "hall" ? "||(abs(vHall.x)<2.75&&vHall.y<.5&&-vHall.z<17.6)" : ""})discard;')
open(p+'/curlart.ts','w').write(s)
