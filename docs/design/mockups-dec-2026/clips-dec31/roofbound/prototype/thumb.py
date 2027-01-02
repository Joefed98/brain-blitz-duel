import random,math
r=random.Random(3);H=52
def sides(x,y): return (0 if y>580 else 1 if y>316 else 2) if x<195 else (5 if y>580 else 4 if y>316 else 3)
C=[(96,268),(-96,268),(-187,0),(-96,-262),(96,-262),(187,0)]
A=[math.atan2(y,x)%(2*math.pi) for x,y in C]
def spokes(x,y):
  a=math.atan2(y-452,x-195)%(2*math.pi)
  for i in range(6):
    a0=A[i];w=(A[(i+1)%6]-a0)%(2*math.pi)
    if (a-a0)%(2*math.pi)<w:return i
T={'sides':(sides,[(90,690),(60,450),(90,270),(300,270),(330,450),(300,690)]),'floor':(spokes,[(195,730),(60,610),(60,290),(195,180),(330,290),(330,610)])}
rest=[(85,640),(305,640)]
for n,(f,P) in T.items():
  assert [f(*p) for p in P]==list(range(6)),[f(*p) for p in P]
  tot=0
  for p in P: tot+=min(math.dist(p,q) for q in rest)
  out=[]
  for s in (.10,.14):
    bad=0;N=60000
    for k in range(N):
      i=k%6;p=P[i];d=min(math.dist(p,q) for q in rest);sg=10+s*d
      bad+= f(r.gauss(p[0],sg),r.gauss(p[1],sg))!=i
    out.append(round(100*bad/N,2))
  print(n,'mean thumb travel',round(tot/6),'wrong %',out,'roof travel',round(min(math.dist(P[3],q) for q in rest)))
print('--- best aims, zones follow the drawing')
def mk(C):
  A=[math.atan2(y,x)%(2*math.pi) for x,y in C]
  def f(x,y):
    a=math.atan2(y-452,x-195)%(2*math.pi)
    for i in range(6):
      if (a-A[i])%(2*math.pi)<(A[(i+1)%6]-A[i])%(2*math.pi):return i
  return f
W={'three a side, as drawn':mk([(0,286),(-186,186),(-186,-178),(0,-276),(186,-178),(186,186)]),'three a side, straight lines':sides,'flat floor, as drawn':spokes}
for n,f in W.items():
  for s in (.10,.14):
    res=[]
    for i in range(6):
      best=None
      for x in range(20,371,25):
        for y in range(75,830,25):
          if f(x,y)!=i: continue
          d=min(math.dist((x,y),q) for q in rest); sg=10+s*d
          if d>430: continue
          rr=random.Random(5); bad=sum(f(rr.gauss(x,sg),rr.gauss(y,sg))!=i for _ in range(250))/250
          c=bad*1000+d*.12
          if best is None or c<best[0]: best=(c,bad,d,(x,y))
      res.append(best)
    print(n,s,'wrong %',round(100*sum(b[1] for b in res)/6,1),'worst %',round(100*max(b[1] for b in res),1),'travel',round(sum(b[2] for b in res)/6),'worst',round(max(b[2] for b in res)),[b[3] for b in res])
