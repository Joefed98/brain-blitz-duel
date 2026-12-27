/* Swallow the Sun's pictures, baked once from the shader in the mockup Joe chose (PR 986, source/looks/swallow.js), so the
   phone draws a few cached images a frame in place of a full-screen shader.
     node docs/design/new-games-dec27/swallow_art.cjs OUT_DIR
   Writes PNGs; swallow_pack.py packs them into public/retro/swallow/. Every world is baked lit from the right (+x), so the
   renderer turns each one to face its sun. */
const { chromium } = require("playwright");
const fs = require("fs");
const NOISE = `precision highp float; uniform float P,S,K; uniform vec2 V;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(17.,5.);a*=.5;}return s;} float rg(vec2 p){return 1.-abs(2.*fb(p)-1.);}
vec3 tone(vec3 c){c=1.-exp(-c*1.25);return pow(c,vec3(.93));}
/* Gold, never green: a yellow this dark or see-through would read as olive. */
vec3 warm(vec3 c,float k){c.g=min(c.g,c.r*k);return c;}`;
const BODY = NOISE + `
void main(){ vec2 d=(gl_FragCoord.xy/V*2.-1.)*K; d.y=-d.y; float l=length(d),ty=P,s=S; vec3 L=normalize(vec3(.92,0.,.55)); float aa=2.6/V.x*K;
 if(l>1.+aa){gl_FragColor=vec4(0.);return;} float z=sqrt(max(0.,1.-l*l)); vec3 N3=vec3(d,z); vec2 q=d/(.5+z*.8); vec3 col;
 if(ty<.5){float f=fb(q*2.4+s*31.);col=mix(vec3(.62,.44,.26),vec3(1.,.88,.62),f);N3.xy+=(vec2(fb(q*3.+s*9.),fb(q*3.+s*9.+4.))-.5)*1.3;}
 else if(ty<1.5){float f=fb(q*2.+s*31.),cr=0.;for(int i=0;i<6;i++){vec2 o2=vec2(h(vec2(float(i),s)),h(vec2(s,float(i)+3.)))*1.6-.8;float e=length(q-o2)/(.14+.2*h(o2+2.));cr+=smoothstep(1.,.75,e)*.35-smoothstep(1.3,1.02,e)*smoothstep(.85,1.,e)*.4;}col=mix(vec3(.60,.52,.46),vec3(1.,.95,.86),f)*(1.-cr);N3.xy+=(vec2(fb(q*4.+s),fb(q*4.+s+4.))-.5)*.9;}
 else if(ty<2.5){float f=fb(q*1.7+s*17.);float ld=smoothstep(.49,.53,f);col=mix(mix(vec3(.02,.17,.20),vec3(.06,.48,.46),smoothstep(.3,.5,f)),mix(vec3(.46,.20,.09),vec3(.86,.60,.30),smoothstep(.55,.72,f)),ld);float cl=smoothstep(.52,.74,fb(q*vec2(1.6,3.)+s*5.+9.));col=mix(col,vec3(.95,.98,1.),cl*.85);}
 else {float w=fb(q*vec2(1.2,4.)+s*7.),y=q.y*(ty<3.5?6.:4.6)+w*1.5;float f=.5+.5*sin(y*2.1+s*9.);float g=fb(vec2(q.x*2.+w*2.,q.y*13.)+s);vec3 a=ty<3.5?vec3(.86,.70,.50):vec3(.52,.075,.085),b2=ty<3.5?vec3(1.,.95,.80):vec3(1.,.62,.26),c2=ty<3.5?vec3(.46,.24,.15):vec3(.19,.018,.045);col=mix(mix(c2,a,f),b2,smoothstep(.45,.75,g)*.75);vec2 e=(q-vec2(.32,.30))/vec2(.34,.19);float st=length(e);col=mix(col,b2*vec3(1.1,.75,.7),smoothstep(1.,.5,st)*.8);}
 float df=max(0.,dot(normalize(N3),L)); vec3 am=ty<.5?vec3(.42,.24,.14):vec3(.16,.070,.045); col=col*(am+vec3(1.18,1.02,.88)*pow(df,.85)*1.25); float fr=pow(1.-z,3.); vec3 at=ty<1.5?vec3(.9,.62,.3):ty<2.5?vec3(.5,.9,.8):ty<3.5?vec3(1.,.72,.36):vec3(1.,.36,.16); col+=at*fr*(.25+1.2*df);
 float al=clamp((1.-l)/aa+.5,0.,1.); gl_FragColor=vec4(tone(col),al); }`;
const SUN = NOISE + `
void main(){ vec2 d=(gl_FragCoord.xy/V*2.-1.)*K; d.y=-d.y; float l=length(d),s=S;
 if(P>.5){ if(l<.97){gl_FragColor=vec4(0.,0.,0.,1.);return;} float lx=max(l,1.); vec2 u=d/l; float c=exp(-(lx-1.)*3.2)*(.65+.6*fb(u*2.6+vec2(0.,lx*1.4)+s)); float ray=pow(fb(u*5.),2.)*exp(-(lx-1.)*1.3); vec3 col=vec3(1.,.55,.13)*c+vec3(1.,.42,.1)*ray*.8; col*=smoothstep(K,K*.62,l); col.g*=mix(.62,1.,smoothstep(.1,1.1,col.r)); gl_FragColor=vec4(warm(tone(col),.74),1.); return; }
 float aa=2.6/V.x*K; if(l>1.+aa){gl_FragColor=vec4(0.);return;} float z=sqrt(max(0.,1.-l*l)); vec2 q=d/(.55+z*.75);float f=fb(q*3.6+fb(q*5.)*1.3),g=rg(q*6.+f);vec3 col=mix(vec3(1.25,.30,.012),vec3(1.9,.82,.09),smoothstep(.3,.62,f));col=mix(col,vec3(3.2,2.0,.62),smoothstep(.70,1.,g)*.85);col*=.75+.55*z; gl_FragColor=vec4(tone(col),clamp((1.-l)/aa+.5,0.,1.)); }`;
/* The hole's disc seen face on (the renderer turns it, then flattens and tilts it), and the light bent over the top. */
const DISC = NOISE + `
vec3 disc(vec2 d,float r,out float al){ float a=atan(d.y,d.x); float w=log(r)*9.; vec2 c1=vec2(cos(a*3.+w),sin(a*3.+w)),c2=vec2(cos(a+w*.5),sin(a+w*.5)); float f=fb(c1*.55+vec2(r*3.5,r*3.5)+3.)*.6+fb(c2*1.2+vec2(r*11.,r*9.))*.5; float e=smoothstep(1.28,1.5,r)*smoothstep(3.3,1.7,r); vec3 c=mix(vec3(1.35,.70,.20),vec3(1.1,.48,.07),smoothstep(1.4,2.05,r)); c=mix(c,vec3(.98,.20,.05),smoothstep(1.95,3.,r)); al=e*clamp(.35+1.1*f,0.,2.)*step(r,3.3); return c*max(0.,1.9-.32*r); }
void main(){ vec2 d=(gl_FragCoord.xy/V*2.-1.)*K; d.y=-d.y; float r=length(d),al;
 if(P<.5){ vec3 c=disc(d,r,al); al=clamp(al,0.,1.); c=c*1.35; c.g*=mix(.62,1.,smoothstep(.25,1.,al)); gl_FragColor=vec4(warm(tone(c),.70),al); return; }
 /* the rim and the arc over the top, on black, to be added */
 float ab=r; vec3 c=vec3(0.); float rim=exp(-pow((r-1.1)*11.,2.)); c+=vec3(1.,.78,.36)*rim*1.35; c+=vec3(1.,.5,.12)*exp(-max(0.,r-1.)*2.1)*step(1.,r)*.55; vec3 bk=disc(d,ab*1.02+.18,al); c+=bk*al*smoothstep(.1,-.5,d.y)*smoothstep(1.95,1.12,ab)*step(1.02,ab)*.95; c*=smoothstep(K,K*.7,r)*step(.98,r); c.g*=mix(.62,1.,smoothstep(.1,1.1,c.r)); gl_FragColor=vec4(warm(tone(c),.80),1.); }`;
/* Its own setting (27 Dec 2026): a sky on fire, dust and gas in gold and orange, dark enough where the worlds are for them to read. */
const SKY = NOISE + `
void main(){ vec2 p=gl_FragCoord.xy/V*vec2(468.,936.); p.y=936.-p.y; vec2 u=p/390.; vec2 k=vec2(fb(u*1.7+3.),fb(u*1.7+21.)); float w=fb(u*2.3+k*2.1),e=rg(u*2.6+k*1.6),d=fb(u*5.2+k*3.+9.),v=fb(u*1.1+vec2(4.,8.)+k*.5);
 vec3 c=mix(vec3(.040,.009,.006),vec3(.30,.052,.008),smoothstep(.30,.70,w)); c=mix(c,vec3(.86,.21,.015),smoothstep(.56,.92,w*.62+e*.44)*.78);
 c+=vec3(1.30,.52,.07)*pow(smoothstep(.64,1.02,e*(.50+.80*w)),2.6)*1.15; c+=vec3(1.1,.40,.05)*pow(smoothstep(.86,1.,rg(u*3.4+k*2.4+5.)),2.5)*smoothstep(.48,.72,w)*.40; c+=vec3(.36,.02,.03)*pow(smoothstep(.42,.80,v),1.6)*.5;
 c*=mix(.34,1.,smoothstep(.32,.64,d)); c*=.42+.80*smoothstep(.28,.72,v); gl_FragColor=vec4(warm(tone(c),.62),1.); }`;
(async () => {
  const out = process.argv[2];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await b.newPage();
  const bake = async (name, frag, w, h, P, S, K) => {
    const url = await page.evaluate(([frag, w, h, P, S, K]) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("webgl", { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
      const sh = (t, q) => { const o = g.createShader(t); g.shaderSource(o, q); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
      const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); g.attachShader(pr, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(pr); g.useProgram(pr);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
      const U = (n) => g.getUniformLocation(pr, n); g.uniform1f(U("P"), P); g.uniform1f(U("S"), S); g.uniform1f(U("K"), K); g.uniform2f(U("V"), w, h); g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 3); return c.toDataURL("image/png");
    }, [frag, w, h, P, S, K]);
    fs.writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(",")[1], "base64"));
  };
  const looks = [[0, 3, 48], [1, 4, 96], [2, 4, 128], [3, 4, 224], [4, 3, 288]];
  for (const [k, n, size] of looks) for (let i = 0; i < n; i++) await bake(`world${k}-${i}`, BODY, size, size, k, 0.137 + i * 0.211 + k * 0.05, 1.04);
  await bake("sun", SUN, 512, 512, 0, 0.3, 1.02);
  await bake("corona", SUN, 512, 512, 1, 0.3, 3);
  await bake("disc", DISC, 768, 768, 0, 0, 3.35);
  await bake("rim", DISC, 512, 512, 1, 0, 3);
  await bake("sky", SKY, 702, 1404, 0, 0, 1);
  await b.close();
})();
