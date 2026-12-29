"""High Rise's parts, one sprite each, from the signed scene's own models (skyline.py).  python skyparts.py <part>"""
import sys
PART=sys.argv[1]; sys.argv=[sys.argv[0],"fix-mid","48","3"]

from skyline import *
import bpy, math
OUTD=ASSETS/"sky"; OUTD.mkdir(parents=True,exist_ok=True)
SM=48
def base(): 
    reset(SM,"Khronos PBR Neutral","None"); return mats()
def lamps(work=(0,60,30), e=0):
    world_gradient("#0a1030","#5a3a72","#2a1b3e",.55); sun((.55,.35,.75),.55,"#9fb6ff",3); sun((-.5,-.8,.25),.35,"#ff9fb0",8)
    d=bpy.data.lights.new("fill","SUN"); d.energy=.8; d.color=hx("#ffd0ac")[:3]; d.angle=.5; o=bpy.data.objects.new("fill",d); bpy.context.collection.objects.link(o); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector((.1,-1,.35)).normalized().to_track_quat("Z","Y")
    if e:
        d=bpy.data.lights.new("work","SPOT"); d.energy=e; d.color=hx("#fff0d2")[:3]; d.spot_size=math.radians(62); d.spot_blend=.8; d.shadow_soft_size=.6; o=bpy.data.objects.new("work",d); bpy.context.collection.objects.link(o); o.location=work; o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector((0,-.16,1)).to_track_quat("Z","Y")
def cam(cx,cz,w,h,up=14.0,dist=150.0,front=-DEP/2):
    """A window w x h metres on the plane y=front centred (cx,cz); eye `up` metres above cz."""
    ez=cz+up; o=camera((cx,front-dist,ez),(cx,0,ez),fov=2*math.degrees(math.atan(h/2/dist)),up="Y"); o.rotation_mode="XYZ"; o.rotation_euler=(math.pi/2,0,0); m=max(w,h)
    o.data.sensor_fit="VERTICAL" if h>=w else "HORIZONTAL"; o.data.sensor_width=36; o.data.sensor_height=36; o.data.angle=2*math.atan(m/2/dist); o.data.shift_y=-up/m; o.data.clip_start=1
def shoot(name,w,h,px): render(f"sky/{name}.webp",int(round(w*px)),int(round(h*px)),quality=95)
def rooms_(k): return [collect(f"room{i}",lambda i=i:room(i,k)) for i in range(14)]
def bay(i,lit,up):
    """Bay i with a neighbour each side, so its posts are whole."""
    k=base(); rs=rooms_(k); e=empty((0,0,0)); w=7.5; yf=-DEP/2; b=2.5
    box((w,DEP,.34),(0,0,.17),mat=k.slab,bev=.05); box((w,DEP-.5,.24),(0,0,FH-.12),mat=k.roof,bev=.03); box((w,.3,.3),(0,yf+.33,FH-.15),mat=k.bronze,bev=.04); box((w,.05,.055),(0,yf+.34,.37),mat=k.led,bev=0)
    box((w,.14,.13),(0,yf+.32,FH+.01),mat=k.slab,bev=.03)
    for n in (-1,0,1):
        cx=n*b; stand(rs[i],(cx,yf+.42+2.1,FH/2+.1),lit=lit); box((b-.12,.035,2.95),(cx,yf+.36,FH/2+.1),mat=k.glass,bev=0); box((b-.1,.06,.09),(cx,yf+.33,.98),mat=k.bronze,bev=.01)
    for n in (-1,0,1,2): box((.26,.30,3.02),((n-.5)*b,yf+.30,FH/2+.1),mat=k.bronze,bev=.03)
    lamps((0,-6,24),14000); cam(0,1.8,2.5,3.6,up)
if PART.startswith("bay"):
    i=int(PART[3:]); 
    for lit,n in ((1.0,"on"),(.05,"off")): bay(i,lit,14); shoot(f"bay-{n}-{i}",2.5,3.6,36)
elif PART=="brace":
    k=base(); e=braces(k,-1.25-2.5,7.5,0); lamps((0,-6,24),14000); cam(0,1.8,2.5,3.6,14); shoot("brace",2.5,3.6,36)
elif PART=="fold":
    k=base(); e=empty((0,0,0)); folded(k,-1,0,0,e); lamps((0,-6,24),14000); cam(-.68,1.8,1.5,3.6,2); shoot("fold",1.5,3.6,36)
elif PART=="jib":
    k=base(); lattice(k,(-46,0,0),(46,0,0),1.7,1.9,k.crane,t=.2); lamps(); q=92/round(92/1.9)*2; cam(0,0,q*3,2.4,-14,front=-.85); shoot("jib",q*3,2.4,30); print("PERIOD",q)
elif PART.startswith("lamps"):
    k=base(); warning(k,0,-1.12,0,int(PART[5:])); lamps(); cam(0,0,7.0,2.3,-14,front=-1.5); shoot(PART,7.0,2.3,36)
elif PART=="mast":
    k=base(); lattice(k,(0,0,-30),(0,0,30),2.4,2.6,k.crane,t=.26); lamps(); q=60/round(60/2.6)*2; cam(0,0,3.2,q*2,2,front=-1.2); shoot("mast",3.2,q*2,24); print("PERIOD",q)
elif PART=="trolley":
    k=base(); box((3.0,2.3,.55),(0,0,-1.25),mat=k.steel,bev=.08); box((2.4,1.6,.5),(0,0,-1.7),mat=k.dark,bev=.08); [cyl(.28,.3,(s*1.1,-1.15,-1.0),(math.pi/2,0,0),k.dark,20,.04) for s in (-1,1)]; cyl(.62,.30,(0,-.3,-2.05),mat=k.steel,seg=28,bev=.05); lamps(); cam(0,-1.5,3.4,1.7,-10,front=-1); shoot("trolley",3.4,1.7,36)
elif PART.startswith("spire"):
    k=base(); spire(k,0,0,PART=="spire1"); lamps((0,-6,40),30000); cam(0,8.6,9,17.8,6,front=-3); shoot(PART,9,17.8,24)
elif PART=="hook":
    k=base(); box((1.5,.7,.8),(0,0,.3),mat=k.crane,bev=.12); box((30,.42,.42),(0,0,-.5),mat=k.crane,bev=.06); lamps((0,-6,12),14000); cam(0,-.1,4,2,2,front=-.3); shoot("hook",4,2,36)
elif PART.startswith("lobby"):
    w=int(PART[5:])/10; k=base(); lobby(k,None,-w/2,w); lamps((0,-6,40),20000); cam(0,1.9,w+2,4.2,34); shoot(PART,w+2,4.2,30)
elif PART=="street": # the start frame's own view, without the tower
    k=base(); street(k,None,34,base=(9500,20000)); [neighbour(k,None,*a) for a in [(-17.6,13.5,14,5.0,4,"brick",1),(17.9,13.5,14,6.0,5,"stone",2)]]; roof=FH; zt=roof+67.0; lights(zt-8.4,-6.8,True); view(zt,10.0,0,horizon=250)
    bpy.context.scene.render.use_border=True; bpy.context.scene.render.use_crop_to_border=True; b=bpy.context.scene.render; b.border_min_x=0; b.border_max_x=1; b.border_min_y=0; b.border_max_y=(792-420)/792; render("sky/street.webp",int(390*2.4),int(792*2.4),quality=95)
elif PART in ("streetfront","widefront"): # what stands in front of the tower's foot: the fence, the lamps, the trees and the cars
    wide=PART=="widefront"; k=base(); street(k,None,60 if wide else 34,base=(9500,20000))
    for o in list(bpy.data.objects):
        if o.type=="MESH" and o.data.materials and o.data.materials[0] and o.data.materials[0].name.split(".")[0] in ("pave","road","kerb","kerb2","paint","yl"): bpy.data.objects.remove(o)
    r=bpy.context.scene.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=0; r.border_max_x=1
    if wide: lights(90,0,False); view(111,6.6,0,horizon=260); r.border_min_y=(792-780)/792; r.border_max_y=(792-680)/792; render("sky/widefront.webp",int(700*2),int(792*2),quality=95)
    else: lights(FH+67-8.4,-6.8,True); view(FH+67.0,10.0,0,horizon=250); r.border_min_y=(792-760)/792; r.border_max_y=(792-620)/792; render("sky/streetfront.webp",int(390*2.4),int(792*2.4),quality=95)
elif PART=="wide": # the pulled-back street
    k=base(); street(k,None,60,base=(9500,20000)); [neighbour(k,None,*a) for a in [(-19.0,13.5,14,5,5,"brick",1),(19.0,13.5,14,6,6,"stone",2),(-33.5,14.5,14,6,8,"slate",3),(34,14.5,14,6,7,"plum",4),(-48.5,14.5,14,7,6,"stone",5),(49,14.5,14,7,9,"brick",6)]]
    lights(90,0,False); sc=6.6; view(111,sc,0,horizon=260); r=bpy.context.scene.render; o=bpy.context.scene.camera
    # Twice as wide a window on the same eye, for a smaller scale.
    r.use_border=True; r.use_crop_to_border=True; r.border_min_x=0; r.border_max_x=1; r.border_min_y=0; r.border_max_y=(792-480)/792; render("sky/wide.webp",int(700*2),int(792*2),quality=95)
