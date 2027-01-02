import subprocess,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as E
S,D=sys.argv[1:3]
import json
st=json.loads(subprocess.check_output(["node","-e","import('./story.mjs').then(m=>console.log(JSON.stringify([m.BEATS,m.BKEY,m.KEYS.flatMap(k=>k[1].map(x=>x[0])),m.PHONES.map(p=>p[0])])))"]))
B,BK,K,P=st;J=[]
for i,b in enumerate(B):
    n=f"{b[0]}-{b[1]}.webp";J+=[(f"fa/s{b[0]}.png","frames/a/"+n),(f"fb/{BK[i]}.png","frames/b/"+n),(f"fc/s{b[0]}.png","frames/c/"+n)]
for k in K:J+=[(f"fb/{k}.png",f"key/1080/{k}.webp"),(f"fb720/{k}.png",f"key/720/{k}.webp")]
for h in "123":J+=[(f"fh/h{h}_live.png",f"host/h{h}-live.webp"),(f"fh/h{h}_rev.png",f"host/h{h}-reveal.webp")]
J+=[(f"fp/{p}.png",f"phones/{p}.webp") for p in P]+[("poses.jpg","host/poses.webp")]
def f(j):Image.open(S+"/"+j[0]).convert("RGB").save(D+"/"+j[1],quality=86,method=4)
list(E(4).map(f,J));print(len(J))
