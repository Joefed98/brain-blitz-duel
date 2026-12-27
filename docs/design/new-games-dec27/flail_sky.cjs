/* Flail's floor and fireballs, baked once. The fire is the mockup's own noise (PR 986, source/art.js A.fire); the floor is its
   scorched red arena (27 Dec 2026): charred plates, the heat under them showing through the cracks, and the arcs old swings cut.
     node docs/design/new-games-dec27/flail_sky.cjs OUT_DIR */
const { chromium } = require("playwright");
const fs = require("fs");
const FLOOR = `precision highp float; uniform vec2 V;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} vec2 h2(vec2 p){return vec2(h(p),h(p+vec2(37.,91.)));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(17.,5.);a*=.5;}return s;}
/* The distance to the nearest edge between plates, and the plate's own number. */
vec2 plates(vec2 p){vec2 i=floor(p),f=fract(p),mg,mr;float md=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.12+.76*h2(i+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=h(i+g+7.);}}md=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(float(x),float(y)),r=g+.12+.76*h2(i+g)-f;if(dot(mr-r,mr-r)>.0001)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec2(md,id);}
vec2 bend(vec2 p){return p+(vec2(fb(p/34.+3.),fb(p/34.+40.))-.5)*30.;}
float high(vec2 p){vec2 a=plates(bend(p)/92.),b=plates(bend(p*1.0+300.)/31.);return smoothstep(0.,.10,a.x)*1.5+a.y*.9+smoothstep(0.,.13,b.x)*.42*step(.35,a.y)+fb(p/9.)*.75+fb(p/2.6)*.28;}
float cut(vec2 p,vec2 c,float r,float a0,float a1){vec2 q=p-c;float a=atan(q.y,q.x);return smoothstep(1.7,.2,abs(length(q)-r-(n(q/6.)-.5)*1.5))*smoothstep(a0,a0+.35,a)*smoothstep(a1,a1-.35,a);}
void main(){vec2 p=gl_FragCoord.xy/V*vec2(390.,844.);p.y=844.-p.y;
 vec2 a=plates(bend(p)/92.),b=plates(bend(p+300.)/31.);float heat=smoothstep(.40,.70,fb(p/120.+11.)),e=.9;
 vec2 g=vec2(high(p+vec2(e,0.))-high(p-vec2(e,0.)),high(p+vec2(0.,e))-high(p-vec2(0.,e)));vec3 N=normalize(vec3(-g*.85,1.));
 float lit=max(0.,dot(N,normalize(vec3(-.55,-.62,.62)))),f=fb(p/40.+a.y*9.);
 vec3 col=mix(vec3(.040,.020,.022),vec3(.150,.052,.044),smoothstep(.25,.75,f))*(.45+.75*a.y);col*=.30+1.35*lit;col*=mix(1.,.45,smoothstep(.45,.75,fb(p/70.+60.)));
 float gash=cut(p,vec2(120.,250.),104.,-2.6,.4)+cut(p,vec2(262.,560.),132.,-.3,2.7)+cut(p,vec2(250.,130.),78.,.2,3.0)+cut(p,vec2(90.,690.),90.,-2.9,-.4)+cut(p,vec2(195.,425.),168.,-1.9,.3);
 col*=1.-.45*min(1.,gash);col+=vec3(.16,.05,.04)*gash*lit*.55;
 float big=smoothstep(.055,.0,a.x),halo=exp(-a.x*11.),fine=smoothstep(.075,.0,b.x)*step(.35,a.y);
 col+=vec3(.62,.020,.045)*halo*(.10+.48*heat);col+=mix(vec3(.42,.012,.035),vec3(.98,.115,.045),heat*heat)*big*(.18+.80*heat);col+=vec3(.62,.05,.05)*fine*heat*.45;
 col+=vec3(.20,.010,.026)*pow(smoothstep(.35,.85,fb(p/170.+27.)),1.5);
 float ash=step(.9965,h(floor(p*1.6)));col+=vec3(1.,.36,.12)*ash*(.25+.6*heat);
 col=1.-exp(-col*1.30);gl_FragColor=vec4(pow(col,vec3(.90)),1.);}`;
const floor = (frag) => {
  const c = document.createElement("canvas"); c.width = 780; c.height = 1688;
  const g = c.getContext("webgl", { preserveDrawingBuffer: true });
  const sh = (t, q) => { const o = g.createShader(t); g.shaderSource(o, q); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
  const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); g.attachShader(pr, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
  g.uniform2f(g.getUniformLocation(pr, "V"), 780, 1688); g.viewport(0, 0, 780, 1688); g.drawArrays(g.TRIANGLES, 0, 3); return c.toDataURL("image/png");
};
const draw = () => {
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const noise = (seed) => { const r = rng(seed), T = Array.from({ length: 4096 }, () => r()), v = (a, b) => T[((a * 73 + b * 179) % 4096 + 4096) % 4096]; const n = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return lerp(lerp(v(i, j), v(i + 1, j), u), lerp(v(i, j + 1), v(i + 1, j + 1), u), w); }; return (a, b, o = 5) => { let s = 0, k = 0.5, q = 0; for (let e = 0; e < o; e++) { s += k * n(a, b); q += k; a = a * 2.03 + 17; b = b * 2.03 + 5; k *= 0.5; } return s / q; }; };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const hex = (s) => [1, 3, 5].map((q) => parseInt(s.slice(q, q + 2), 16));
  const out = {};
  const R = [[0, [20, 8, 6]], [0.18, [70, 16, 8]], [0.38, [210, 52, 10]], [0.6, [255, 140, 26]], [0.8, [255, 222, 110]], [1, [255, 255, 240]]];
  [4, 9, 12].forEach((seed, at) => { const N = 300, c = cv(N, N), x = c.getContext("2d"), d = x.createImageData(N, N), n = noise(seed); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i - N / 2) / (N / 2), v = (j - N / 2) / (N / 2), rr = Math.hypot(u, v), a = Math.atan2(v, u), w = n(u * 2.4 + 9 + Math.cos(a) * 0.7, v * 2.4 + 9 + Math.sin(a) * 0.7, 6), w2 = n(u * 6 + 30, v * 6 + 40, 4), e = 1 - rr * 1.22 + (w - 0.5) * 1.25; const t = clamp(e * 1.15 + (w2 - 0.5) * 0.7, 0, 1); let k = 0; while (k < R.length - 2 && t > R[k + 1][0]) k++; const f = clamp((t - R[k][0]) / (R[k + 1][0] - R[k][0]), 0, 1), q = (j * N + i) * 4; for (let z = 0; z < 3; z++) d.data[q + z] = lerp(R[k][1][z], R[k + 1][1][z], f); d.data[q + 3] = 255 * clamp((e + 0.06) * 5, 0, 1) * clamp((1 - rr) * 6, 0, 1); } x.putImageData(d, 0, 0); out[`fire-${at}`] = c.toDataURL("image/png"); });
  return out;
};
(async () => {
  const dir = process.argv[2];
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await b.newPage();
  const baked = { ...(await page.evaluate(draw)), sky: await page.evaluate(floor, FLOOR) };
  for (const [k, v] of Object.entries(baked)) fs.writeFileSync(`${dir}/${k}.png`, Buffer.from(v.split(",")[1], "base64"));
  await b.close();
})();
