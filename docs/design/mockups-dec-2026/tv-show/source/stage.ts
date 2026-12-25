import * as T from "three"; import {captain3D} from "../c3/captain3d"; import {loadProps} from "../c3/loader"; import {HOST} from "./poses";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js"; import {Reflector} from "three/examples/jsm/objects/Reflector.js";
import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js"; import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js"; import {UnrealBloomPass} from "three/examples/jsm/postprocessing/UnrealBloomPass.js"; import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";
const W=1920,H=1080; let r:T.WebGLRenderer,env:T.Texture,props:any; const tex=new Map<string,T.Texture>();
const load=async(u:string)=>{if(!tex.has(u)){const t=await new T.TextureLoader().loadAsync(u);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;tex.set(u,t)}return tex.get(u)!};
const BOLT:[number,number][]=[[19,.5],[7,18.5],[13.5,18.5],[8,33.5],[21,13.5],[14.2,13.5]].map(([x,y])=>[(x-14)/16.5,(17-y)/16.5]) as any;
const boltShape=(k:number)=>{const s=new T.Shape();BOLT.forEach(([x,y],i)=>i?s.lineTo(x*k,y*k):s.moveTo(x*k,y*k));s.closePath();return s};
const boltTube=(k:number,rad:number)=>{const g=new T.Group();for(let i=0;i<BOLT.length;i++){const a=new T.Vector3(BOLT[i][0]*k,BOLT[i][1]*k,0),b0=BOLT[(i+1)%BOLT.length],b=new T.Vector3(b0[0]*k,b0[1]*k,0);const m=new T.Mesh(new T.CylinderGeometry(rad,rad,a.distanceTo(b),10));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());g.add(m);const s=new T.Mesh(new T.SphereGeometry(rad,10,8));s.position.copy(a);g.add(s)}return g};
const cone=(col:string,op:number,h:number,rad:number)=>{const m=new T.Mesh(new T.CylinderGeometry(.12,rad,h,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(col)},o:{value:op}},vertexShader:"varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",fragmentShader:"uniform vec3 c;uniform float o;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c*f*pow(u.y,1.5)*o,1.);}"}));m.position.y=-h/2;const g=new T.Group();g.add(m);return g};
const cellTex=(hh:number,cell:number)=>{const c=document.createElement("canvas");c.width=64;c.height=1024;const x=c.getContext("2d")!;const g=x.createLinearGradient(0,0,0,1024);g.addColorStop(0,"#ffffff");g.addColorStop(.35,"#9a9a9a");g.addColorStop(1,"#3c3c3c");x.fillStyle=g;x.fillRect(0,0,64,1024);const px=1024/hh;for(let y=cell;y<hh-.05;y+=cell){const Y=1024-y*px;x.fillStyle="#000";x.fillRect(0,Y,64,.035*px);x.fillStyle="rgba(255,255,255,.35)";x.fillRect(0,Y+.035*px,64,.018*px)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
/** Slab with the brand's angled cut, top left and bottom right. */
const slab=(w:number,h:number,d:number,cut:number)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2+cut,h);s.lineTo(-w/2,h-cut);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2});g.translate(0,0,-d);return g};
(window as any).init=async()=>{r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(W,H);document.body.append(r.domElement);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),0.04).texture;props=await loadProps("/3d/captain/captain.glb")};
(window as any).stage=async(q:any)=>{
 const sc=new T.Scene();const dark=q.dark??0;sc.background=new T.Color("#05070e");sc.environment=env;sc.environmentIntensity=.16*(1-dark*.8);sc.fog=new T.Fog("#070b18",16,34);
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=q.exposure??1.05;
 const cam=new T.PerspectiveCamera(q.fov??26,W/H,.1,80);cam.position.set(q.camX??0,q.camY??2.5,q.camZ??17);const pitch=q.pitch??0;cam.rotation.x=pitch;cam.setViewOffset(W,H,(q.shiftX??0),(q.shiftY??-10),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 const dirn=(c:string,i:number,x:number,y:number,z:number,sh=false)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);if(sh){l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-12,right:12,top:12,bottom:-4,near:.1,far:50});l.shadow.radius=6;l.shadow.bias=-.0005}sc.add(l)};
 const L=1-dark;dirn("#dfe8ff",1.5*L+.02,4,9,12,true);dirn("#7fa4ff",1.6*L+.25*dark,-9,6,-4);dirn("#7fa4ff",1.2*L+.25*dark,9,6,-5);
 // floor: a mirror under dark lacquer
 const mir=new Reflector(new T.PlaneGeometry(60,40),{textureWidth:W/2,textureHeight:H/2,color:"#ffffff"});mir.rotation.x=-Math.PI/2;sc.add(mir);
 const lac=new T.Mesh(new T.PlaneGeometry(60,40),new T.MeshStandardMaterial({color:"#0a1020",roughness:.55,metalness:.3,transparent:true,opacity:.84}));lac.rotation.x=-Math.PI/2;lac.position.y=.006;lac.receiveShadow=true;sc.add(lac);
 const acc=new T.Color(q.accent??"#5b78c8");
 // rings let into the floor
 for(const [ra,o] of [[6.2,.9],[8.4,.45],[10.6,.25]] as const){const m=new T.Mesh(new T.RingGeometry(ra,ra+.05,160),new T.MeshBasicMaterial({color:acc.clone().multiplyScalar(o*(1-dark*.85)),transparent:true}));m.rotation.x=-Math.PI/2;m.position.set(0,.012,-1);sc.add(m)}
 // back wall: an arc of slate fins with light between
 const finM=new T.MeshStandardMaterial({color:"#141c33",roughness:.5,metalness:.5});const nF=q.fins===false?0:41;
 for(let i=0;i<nF;i++){const a=(i/(nF-1)-.5)*2.5;const R=12.5;const m=new T.Mesh(new T.BoxGeometry(.5,11,.9),finM);m.position.set(Math.sin(a)*R,5.5,-Math.cos(a)*R+4.5);m.rotation.y=-a;m.castShadow=true;sc.add(m);
  if(i%2==0){const hh=2.2+3.4*Math.pow(Math.abs(Math.sin(i*1.7)),1.2);const lt=new T.Mesh(new T.BoxGeometry(.07,hh,.05),new T.MeshBasicMaterial({color:acc.clone().multiplyScalar((q.wall??1)*(1-dark*.93)*.85)}));lt.position.set(Math.sin(a+.031)*(R-.55),hh/2+.4,-Math.cos(a+.031)*(R-.55)+4.5);lt.rotation.y=-a;sc.add(lt)}}
 // the Core: the bolt in the wall
 const core=q.core??"rest";const cc=({rest:"#46588c",live:"#22E4FF",gold:"#ffc75a",out:"#10182c",none:"#000"} as any)[core];const ck=({rest:.8,live:1.25,gold:3.0,out:.6} as any)[core];
 const cg=new T.Group();const cx=q.coreX??0,cy=q.coreY??5.0,cs=q.coreS??2.1;const tube=boltTube(cs,.055);tube.traverse((o:any)=>o.isMesh&&(o.material=new T.MeshBasicMaterial({color:new T.Color(cc).multiplyScalar(ck)})));cg.add(tube);
 const back=new T.Mesh(new T.ExtrudeGeometry(boltShape(cs*.98),{depth:.2,bevelEnabled:false}),new T.MeshStandardMaterial({color:"#0c1326",metalness:.6,roughness:.35,emissive:cc,emissiveIntensity:core=="gold"?.9:core=="live"?.10:.03}));back.position.z=-.3;cg.add(back);cg.position.set(cx,cy,q.coreZ??-6.4);if(core!="none")sc.add(cg);
 if(core!="out"&&core!="none"){const p=new T.PointLight(cc,({rest:14,live:60,gold:90} as any)[core],26,1.6);p.position.set(cx,cy,-4.4);sc.add(p)}
 // spots
 for(const s of q.spots??[]){const g=cone(s.c??"#dfe8ff",s.o??.16,s.h??11,s.r??1.5);g.position.set(s.x,s.h??11,s.z??0);sc.add(g);const l=new T.SpotLight(s.c??"#fff",s.i??160,20,s.a??.16,.6,1.6);l.position.set(s.x,11,(s.z??0)+1.5);l.target.position.set(s.x,0,s.z??0);sc.add(l,l.target)}
 const out:any={cols:[]};const px=(v:T.Vector3)=>{const c=v.clone().project(cam);return [Math.round((c.x+1)/2*W),Math.round((1-c.y)/2*H)]};
 // the charge columns
 const cols=q.cols??[];const n=cols.length;const w=q.colW??(n<=2?1.9:n<=6?1.3:n<=8?1.0:.62);const gap=q.gap??(n<=2?4.6:n<=6?.42:n<=8?.36:.17);
 const slate=(e=0)=>new T.MeshPhysicalMaterial({color:"#1b2542",roughness:.34,metalness:.55,clearcoat:.7,clearcoatRoughness:.25,envMapIntensity:1.6});
 for(let i=0;i<n;i++){const c=cols[i];const x=c.abs??((i-(n-1)/2)*(w+gap)+(q.colsX??0)),z=c.z??0;const g=new T.Group();g.position.set(x,0,z);const d=w*.8;const h=c.h,lv=c.live??0;const col=new T.Color(c.c);
  const dim=c.dim??0;const cut=Math.min(.26,w*.2);
  const b=new T.Mesh(slab(w,h,d,cut),slate());b.castShadow=b.receiveShadow=true;g.add(b);
  // front channel: what is banked
  const cw=w*(q.chan??.76);const chh=Math.max(.05,h-.34);const cgx=slab(cw,chh,.02,cut*.8);{const P=cgx.getAttribute("position"),U=cgx.getAttribute("uv");for(let j=0;j<P.count;j++)U.setXY(j,P.getX(j)/cw+.5,P.getY(j)/chh)}const ch=new T.Mesh(cgx,new T.MeshPhysicalMaterial({color:col.clone().multiplyScalar(.10),emissive:col,emissiveMap:cellTex(chh,q.cell??.5),emissiveIntensity:(c.fill??.62)*(1-dim*.9),roughness:.22,clearcoat:1,clearcoatRoughness:.1}));ch.position.set(0,.16,.045);g.add(ch);
  // rungs every 100 points
  const step=q.rung??0;if(step)for(let y=step;y<h-.3;y+=step){const m=new T.Mesh(new T.BoxGeometry(cw,.018,.02),new T.MeshBasicMaterial({color:"#0b1226"}));m.position.set(0,.16+y,.06);g.add(m)}
  // the live charge: bright, on top, not yet banked
  if(lv>0){const m=new T.Mesh(slab(w*.9,lv-.05,d*.86,cut),new T.MeshStandardMaterial({color:col.clone().multiplyScalar(.25),emissive:col,emissiveIntensity:(c.glow??(n>8?.8:1.15))*(1-dim*.85),roughness:.25,transparent:true,opacity:.92}));m.position.set(0,h+.05,-.05);g.add(m);const l=new T.PointLight(col,(n>8?1.1:7)*(1-dim),4,1.7);l.position.set(0,h+lv/2,.9);g.add(l)}
  const topY=h+lv+(lv?.03:0);
  // the player's badge stands on top as a coin
  const R=c.r??Math.min(.62,w*.5);const yb=topY+R+.06;
  if(c.disc!==null){const coin=new T.Group();const e=new T.Mesh(new T.CylinderGeometry(R,R,.13,72),new T.MeshPhysicalMaterial({color:c.gold?"#E2C07A":"#8f9cc0",metalness:1,roughness:.24,emissive:c.gold?"#6b4d12":"#000",emissiveIntensity:.5}));e.rotation.x=Math.PI/2;e.castShadow=true;coin.add(e);
   if(c.blank){const f=new T.Mesh(new T.CircleGeometry(R*.93,72),new T.MeshStandardMaterial({color:"#0c1326",roughness:.5}));f.position.z=.068;coin.add(f)}
   else{const f=new T.Mesh(new T.CircleGeometry(R*.985,72),new T.MeshBasicMaterial({map:await load("/b/cards/disc-"+c.id+".png"),transparent:true,color:new T.Color(1,1,1).multiplyScalar(1-dim*.7),toneMapped:false}));f.position.z=.069;coin.add(f)}
   coin.position.set(0,yb,-.1);coin.rotation.y=c.turn??0;g.add(coin)}
  if(c.gold){const s=cone("#ffd98a",.26,10,1.5);s.position.set(0,Math.max(topY+9,10),-.2);g.add(s);const l=new T.SpotLight("#ffd98a",220,16,.2,.6,1.5);l.position.set(0,11,2);l.target.position.set(0,topY,0);g.add(l,l.target)}
  sc.add(g);const X=(yy:number,zz=0,dx=0)=>px(new T.Vector3(x+dx,yy,z+zz));
  out.cols.push({id:c.id,base:X(0,.05),mid:X(h/2,.05),top:X(h,.05),live:X(h+lv,.05),coin:X(yb,0),coinTop:X(yb+R,0),coinR:Math.abs(X(yb,0,R)[0]-X(yb,0)[0]),l:X(h,.05,-w/2)[0],r:X(h,.05,w/2)[0]})}
 // the Captain
 for(const k of [].concat(q.captain??[]) as any[]){const c=captain3D(props,{glow:k.glow??1,air:.5});c.pose(HOST[k.pose],k.sway??1);c.root.position.set(k.x,k.y??0,k.z??2.5);c.root.scale.setScalar(k.s??1);c.root.rotation.y=-Math.PI/2+(k.yaw??0);sc.add(c.root);
  if(k.lit!==0){const l=new T.SpotLight("#fff3d6",(k.lit??1)*130,16,.17,.7,1.6);l.position.set(k.x+1.5,8,(k.z??2.5)+5);l.target.position.set(k.x,1.1*(k.s??1)+(k.y??0),k.z??2.5);sc.add(l,l.target)}
  const rim=new T.SpotLight("#9fc4ff",(k.rim??1)*150,16,.25,.7,1.6);rim.position.set(k.x-3,6,(k.z??2.5)-4);rim.target.position.set(k.x,1.2+(k.y??0),k.z??2.5);sc.add(rim,rim.target);
  if(k.riser){const m=new T.Mesh(new T.CylinderGeometry(1.0,1.08,k.y,64),slate());m.position.set(k.x,k.y/2,k.z??2.5);m.receiveShadow=true;sc.add(m)}
  out.captain={feet:px(new T.Vector3(k.x,k.y??0,k.z??2.5)),head:px(new T.Vector3(k.x,(k.y??0)+1.9*(k.s??1),k.z??2.5))}}
 // floodlights (Match Night) 
 if(q.floods){for(const f of q.floods){const g=new T.Group();for(let a=0;a<f.nx;a++)for(let b=0;b<f.ny;b++){const m=new T.Mesh(new T.CircleGeometry(.15,24),new T.MeshBasicMaterial({color:new T.Color(f.c??"#eaf1ff").multiplyScalar(f.k??1.6)}));m.position.set((a-(f.nx-1)/2)*.42,(b-(f.ny-1)/2)*.42,.06);g.add(m)}const bk=new T.Mesh(new T.BoxGeometry(f.nx*.42+.2,f.ny*.42+.2,.1),new T.MeshStandardMaterial({color:"#0d1426",roughness:.6}));g.add(bk);g.position.set(f.x,f.y,f.z);g.rotation.set(f.rx??.25,f.ry??0,f.rz??0);sc.add(g)}}
 const comp=new EffectComposer(r,new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4}));comp.addPass(new RenderPass(sc,cam));comp.addPass(new UnrealBloomPass(new T.Vector2(W/2,H/2),q.bloom??.42,.6,q.thresh??.82));comp.addPass(new OutputPass());comp.render();
 comp.dispose();mir.dispose();mir.geometry.dispose();return out};
(window as any).done=1;
