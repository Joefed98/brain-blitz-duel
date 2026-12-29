"""Packs the rendered pieces into the game's files: field.webp, wide.webp, kit.webp + its data, breach.webp."""
import sys, json, os
import numpy as np
from PIL import Image
D='out/'; O=sys.argv[1] if len(sys.argv)>1 else 'dist/'; L=Image.LANCZOS
TW=[160,195,232]; GK=.78; DIAL=(203.5,736.0)       # a hull's width head-on, px; the gun's size against the signed picture; its dial there
cw,ch,px=9*90,6*90,90
load=lambda n: Image.open(D+n+'.png').convert('RGBA')
bbox=lambda im,t=24: im.getchannel('A').point(lambda a:255 if a>t else 0).getbbox()
def cells(f,cols,rows=3):
    im=load(f); out=[]
    for r in range(rows):
        for c in range(cols): x,y=int(c*cw),int(r*ch); q=im.crop((x,y,int(x+cw),int(y+ch))); b=bbox(q,110); out.append((q.crop(b),(x+b[0],y+b[1])))
    return out
def deck(q):                                        # a hull from its deck down: what stands on the deck would be outside the hull's own area
    im,o=q; A=np.asarray(im)[...,3]>110; y=int(np.argmax(A.sum(1)>.5*im.width)); return im.crop((0,y,im.width,im.height)),(o[0],o[1]+y)
items=[]
def put(n,im,extra=None): items.append([n,im,extra])
def size(im,k): return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),L)
H=[deck(q) for q in cells('hulls',5)]; T=cells('turrets',2); G=cells('turrets-gone',2); W=cells('wrecks',2); mz=json.load(open(D+'turrets.png.json'))
for r in range(3):
    k=TW[r]/H[r*5][0].width; t=T[r*2]; m=mz[r*2]
    for c in range(5): put(f'h{r}{c}',size(H[r*5+c][0],k))
    put(f't{r}',size(t[0],k),[round((m[0]-t[1][0])/t[0].width,3),round((m[1]-t[1][1])/t[0].height,3)]); put(f'd{r}',size(G[r*2][0],k)); put(f'w{r}',size(W[r*2][0],k))
place=lambda b: [round((b[0]/2-200-DIAL[0])*GK,1),round((b[1]/2+440-DIAL[1])*GK,1)]          # its corner from the dial, world px
for n in ('left','right'): im=load(n); b=bbox(im); put(n,size(im.crop(b),GK),place(b))
a,c=load('right'),load('right1'); d=np.abs(np.asarray(a).astype(int)-np.asarray(c).astype(int)).max(2)>14; ys,xs=np.where(d); b=(int(xs.min()),int(ys.min()),int(xs.min())+46,int(ys.max())+1); q=np.asarray(c.crop(b)).copy(); f=d[b[1]:b[3],b[0]:b[2]]; w=np.where(f.any(1),1,0)
for y in range(q.shape[0]): xx=np.where(f[y])[0]; q[y,:,3]=0 if len(xx)==0 else np.where((np.arange(q.shape[1])>=xx.min())&(np.arange(q.shape[1])<=xx.max()),255,0)
put('shell',size(Image.fromarray(q),GK),place(b))
for i in range(8): im=load(f'boom{i}'); put(f'boom{i}',im.crop((20,0,220,184)))      # 200 x 184 px, the blast's own foot at 100,160
for n in ('puff0','puff1','dust0','steam0'): im=load(n); b=bbox(im); put(n,size(im.crop(b),.8))
for i in range(3): put(f'flame{i}',load(f'flame{i}').crop((75,55,165,185)))           # foot at 40,120
im=load('flash'); b=bbox(im); put('flash',im.crop(b))
im=load('x7')
for i in range(8): q=im.crop((i*150,0,i*150+150,180)); b=bbox(q); put(f'bit{i}',size(q.crop(b),.34))
items.sort(key=lambda i:(-i[1].height,i[0])); W0=1024; x=y=rh=0; pos={}
for n,im,e in items:
    if x+im.width+2>W0: x=0; y+=rh+2; rh=0
    pos[n]=[x,y,im.width,im.height]+(e or []); x+=im.width+2; rh=max(rh,im.height)
A=Image.new('RGBA',(W0,y+rh)); [A.paste(im,tuple(pos[n][:2])) for n,im,_ in items]; A.save(O+'kit.webp',quality=80,method=6,alpha_quality=80); A.save(D+'kit.png')
Image.open(D+'plate.png').convert('RGB').save(O+'field.webp',quality=80,method=6)
if os.path.exists(D+'wide.png'): Image.open(D+'wide.png').convert('RGB').save(O+'wide.webp',quality=72,method=6)
hv,hp=load('heavy'),load('heap'); hb,pb=bbox(hv),bbox(hp); hv,hp=size(hv.crop(hb),.75),size(hp.crop(pb),.75); B=Image.new('RGBA',(max(hv.width,hp.width),hv.height+hp.height+2)); B.paste(hv,(0,0)); B.paste(hp,(0,hv.height+2)); bx=hv.width+6; by=4; parts={}
im=load('x7')
for i,n in ((3,'bag0'),(4,'bag1'),(5,'bag2'),(6,'block0'),(7,'block1')):
    q=im.crop((i*150,0,i*150+150,180)); q=q.crop(bbox(q))
    if bx+q.width>B.width: bx=hv.width+6; by+=136
    B.paste(q,(bx,by)); parts[n]=[bx,by,q.width,q.height]; bx+=q.width+6
B.save(O+'breach.webp',quality=78,method=6,alpha_quality=75)
guns=[]; gx=0; gi=[]
for i in range(9):
    im=load(f'y{i}'); b=bbox(im); q=size(im.crop(b),GK); A8=np.asarray(q)[...,3]>110; row=A8[14]; m=(np.where(row)[0].min()+np.where(row)[0].max())/2; p=place(b); guns.append([gx,0,q.width,q.height,*p,round(p[0]+m/2,1),round(p[1]+7,1)]); gi.append(q); gx+=q.width+2
Q=Image.new('RGBA',(gx,max(q.height for q in gi))); [Q.paste(q,(g[0],0)) for q,g in zip(gi,guns)]; Q.save(O+'gun.webp',quality=78,method=6,alpha_quality=80)
data=dict(gun=guns,kit=pos,breach=dict(**parts,heavy=[0,0,hv.width,hv.height,hb[0]/2-85,hb[1]/2+300],heap=[0,hv.height+2,hp.width,hp.height,pb[0]/2-85,pb[1]/2+300]))
json.dump(data,open(D+'data.json','w')); print(A.size,B.size,{n:os.path.getsize(O+n) for n in sorted(os.listdir(O))}); print(data['breach'],{n:pos[n] for n in pos if n[:3] in('gun','lef','rig','she','fla')})
