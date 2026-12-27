from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
jobs={'Acoin':(mint,False),'Bcoin':(mint,True),'Bjoules':(charge,False),'Cjoules':(charge,True),'Astar':(earned,False),'Bstar':(earned,True)}
jobs.update({key:(pass_piece,key) for key in ["Aticket","Bfreeze","Atitle","Btitle"]})
jobs.update({spec[0]:(badge_model,spec) for spec in badges})
jobs.update({v+name:(pilot,(name,v=="C")) for name in crew for v in "AC"})
for key,(fn,arg) in jobs.items():
    if args and key not in args:continue
    for obj in list(s.objects):
        if obj.type in ['MESH','EMPTY']:b.data.objects.remove(obj,do_unlink=True)
    fn(arg)
    b.ops.object.empty_add()
    root=b.context.object
    for obj in list(s.objects):
        if obj.type=='MESH':obj.parent=root
    root.rotation_euler=(.105,-.273 if fn==mint else .105 if key.startswith('B') else -.09,0)
    if fn==pilot:root.rotation_euler=(0,0,0)
    s.render.filepath=('/tmp/r2small/' if small else '/tmp/r2/')+key+'.png'
    b.ops.render.render(write_still=True)
