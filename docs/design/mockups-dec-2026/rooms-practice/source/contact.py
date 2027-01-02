import sys,glob
from PIL import Image
out,h=sys.argv[1],int(sys.argv[2]);rows=[r.split(',') for r in sys.argv[3:]];R=[]
for r in rows:
    fs=[f for p in r for f in sorted(glob.glob(p))];R.append([Image.open(f).convert('RGB') for f in fs])
R=[[i.resize((i.width*h//i.height,h)) for i in r] for r in R if r]
W=max(sum(i.width+8 for i in r) for r in R);s=Image.new('RGB',(W,len(R)*(h+8)),'white')
for y,r in enumerate(R):
    x=0
    for i in r:s.paste(i,(x,y*(h+8)));x+=i.width+8
s.save(out)
