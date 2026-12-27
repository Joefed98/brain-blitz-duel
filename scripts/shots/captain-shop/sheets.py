from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
out=Path('docs/design/captain-shop-dec26')
scratch=Path(sys.argv[2]).resolve()
work=scratch/'review'
def plate(w,h): return Image.new('RGB',(w,h),'#0D1224')
def text(a,x,y,s,size=14,c='#e8f4ff',center=True):
    ImageDraw.Draw(a).text((x,y),s,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',size),fill=c,anchor='mm' if center else 'lm')
def paste(a,p,x,y,w,h):
    b=Image.open(p).convert('RGBA')
    b=b.resize((w,h),Image.Resampling.LANCZOS)
    a.paste(b,(int(x-w/2),int(y-h/2)),b)
labels=['Idle','Run','Hit','Fall','Win']
if 'study' in sys.argv:
    for i in range(40):
        a=plate(640,352)
        text(a,320,28,labels[i//8],21,'#ffc456')
        for j,s in enumerate(['old','new']):
            x=160+320*j
            paste(a,f'{scratch}/{s}/{2*i:02}.webp',x,175,280,280)
            text(a,x,321,['Before','After'][j])
        a.save(work/f'study{i:02}.png')
    a=plate(1100,504)
    for i,k in enumerate([8,20,36,56,72]):
        text(a,112+i*220,27,labels[i],18,'#ffc456')
        for j,s in enumerate(['old','new']):
            paste(a,f'{scratch}/{s}/{k:02}.webp',112+i*220,146+j*225,204,204)
            text(a,112+i*220,245+j*225,['Before','After'][j])
    a.save(out/'motion-keys.webp',quality=95)
    for w,h in ((375,667),(390,844)):
        a=plate(2*w,h)
        for j,s in enumerate(['Before','After']):
            x=int(w*(j+0.5))
            text(a,x,24,s+'   ·   '+str(w)+' × '+str(h),14,'#ffc456')
            text(a,x,56,'Opening',13)
            for k,n in enumerate(['ready','win']):
                paste(a,Path(scratch/'before' if not j else '.')/f'public/identity/captain/{n}.webp',x-78+156*k,159,144,192)
            text(a,x,278,'2D body   ·   90 and 30 px',13)
            paste(a,work/(s+'.png'),x,370,350,180)
            text(a,x,478,'Impact and salute',13)
            for k,n in enumerate([14,39]):
                p=Path(scratch/'before/docs/design/room-moments/captain' if not j else scratch/'final')/f'land-{n}.webp'
                paste(a,p,x-90+180*k,566 if h==667 else 620,180,180)
            if h>700:
                text(a,x,737,'Stride',13)
                for k in range(4):
                    paste(a,Path(scratch/'new' if j else scratch/'old')/f'{16+4*k}.webp',x-141+94*k,794,94,94)
        a.save(out/f'captain-{w}x{h}.webp',quality=96)
if 'land' in sys.argv:
    for i in range(40):
        a=plate(920,510)
        for j,p in enumerate([scratch/'before/docs/design/room-moments/captain',scratch/'final']):
            paste(a,Path(p)/f'land-{i:02}.webp',230+460*j,267,460,460)
            text(a,230+460*j,30,['Before','After'][j],19,'#ffc456')
        a.save(work/f'landing{i:02}.png')
if 'shop' in sys.argv:
    for w,h in ((375,667),(390,844)):
        a=plate(w*4,h)
        for i,k in enumerate(['cards','frames']):
            for j,s in enumerate(['Before','After']):
                a.paste(Image.open(work/f'{k}-{s}-{w}-00.png'),((2*i+j)*w,0))
        a.save(out/f'shop-{w}x{h}.webp',quality=96)
