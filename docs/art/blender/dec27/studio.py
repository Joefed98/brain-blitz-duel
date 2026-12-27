"""Offline Cycles studies. blender -b -t 4 -P studio.py [-- Acoin Bcoin ...]"""
import bpy as b, math, os, sys
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(os.getenv('SAMPLES','24'))
s.cycles.use_denoising=False
s.cycles.max_bounces=6
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=512
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new("Slate studio")
s.world.color=(.24,.31,.52)
b.ops.object.camera_add(location=(0,0,9))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=2.17
def light(pos,power,w,h,col):
 b.ops.object.light_add(type='AREA',location=pos)
 o=b.context.object
 o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h;o.data.energy=power;o.data.color=col
light((-3,4,4),480,3,1.8,(1,.92,.8))
light((3,1,2),165,.55,4,(.63,.84,1))
light((-2,-3,1),140,3,.32,(1,.57,.29))
light((1,2,-2),510,3,2,(.24,.7,1))
light((-4,0,-1),250,1,3,(.66,.42,1))
def mat(name,c,m=.75,r=.24,e=0,t=0):
 a=b.data.materials.new(name);a.use_nodes=True
 p=a.node_tree.nodes.get("Principled BSDF").inputs
 for k,v in [('Base Color',(*c,1)),('Metallic',m),('Roughness',r),('Coat Weight',.32),('Transmission Weight',t),('Emission Color',(*c,1)),('Emission Strength',e)]:p[k].default_value=v
 return a
gold=mat("Mint",(1,.52,.072),.93,.2)
pale=mat("Champagne",(1,.78,.32),.83,.19)
brass=mat("Recess",(.38,.105,.013),.9)
silver=mat("Iridium",(.62,.78,.97),.94,.19)
steel=mat("Titanium",(.088,.14,.245))
black=mat("Obsidian",(.006,.012,.033),.45,.19)
white=mat("Porcelain",(.83,.9,1),.27)
lime=mat("Peridot",(.37,1,.004),.14,.15,.37,.36)
acid=mat("Filament",(.61,1,.018),.12,.21,1.32)
green=mat("Emerald",(.018,.32,.007),.5)
ice=mat("Ice",(.04,.84,1),.22,.14,.57,.3)
blue=mat("Sapphire",(.008,.14,.62),.53)
red=mat("Chilli",(.87,.024,.058),.39)
pink=mat("Orchid",(.82,.022,.36),.48)
amber=mat("Amber",(1,.34,.007),.55,.17,.12,.18)
violet=mat("Iolite",(.32,.048,.78),.55)
copper=mat("Copper",(.85,.27,.111))
def finish(o,m,bevel=0):
 o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new("Rolled edge","BEVEL");mod.width=bevel;mod.segments=4;mod.harden_normals=True
  o.modifiers.new("Face normals","WEIGHTED_NORMAL")
 return o
def poly(p,z,h,m,bv=.025):
 n=len(p)
 if sum(x*p[(i+1)%n][1]-y*p[(i+1)%n][0] for i,(x,y) in enumerate(p))<0:p=p[::-1]
 f=[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 return mesh([(x,y,d) for d in [z-h,z] for x,y in p],f,m,bv)
def mesh(v,f,m,bv=0):
 a=b.data.meshes.new(m.name);a.from_pydata(v,[],f);a.update()
 o=b.data.objects.new(m.name,a);s.collection.objects.link(o)
 return finish(o,m,bv)
def move(p,r=1,x=0,y=0,a=0):return [(x+r*(u*cos(a)-v*sin(a)),y+r*(v*cos(a)+u*sin(a))) for u,v in p]
def radial(n,r=1,a=0,inner=1):return [((r if i%2==0 else r*inner)*sin(i*2*pi/n+a),(r if i%2==0 else r*inner)*cos(i*2*pi/n+a)) for i in range(n)]
def disc(r,z,h,m,bv=.025,x=0,y=0,n=96):return poly(move(radial(n),r,x,y),z,h,m,bv)
def ring(r,z,t,m,x=0,y=0):
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=(x,y,z))
 b.ops.object.shade_smooth();finish(b.context.object,m)
def ball(x,y,z,w,h,d,m):
 b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(x,y,z))
 o=b.context.object;o.scale=(w,h,d);b.ops.object.shade_smooth();return finish(o,m)
def ridge(p,z,h,m,centre=(0,0)):
 n=len(p)
 return mesh([(x,y,z) for x,y in p]+[(*centre,z+h)],[(n,(i+1)%n,i) for i in range(n)],m,.004)
def rect(x,y,w,h,a=0):return move([(-w,-h),(w,-h),(w,h),(-w,h)],1,x,y,a)
bolt=[(.36,1),(-.19,1),(-.66,-.17),(-.13,-.17),(-.38,-1),(.7,.21),(.12,.21)]
star=radial(10,1,0,.515)
def money(id,B):
 if id=='coin':
  disc(.972,.04,.314,brass,.055)
  for i in range(64):
   a=i*pi/32
   poly(rect(.958*cos(a),.958*sin(a),.032,.026,a),.03,.27,gold,.013)
  disc(.986,.145,.16,gold,.047);ring(.917,.145,.035,pale)
  disc(.864,.16,.06,brass)
  disc(.821,.18,.073,black if B else gold,.033)
  ring(.759,.181,.012,pale if B else brass)
  if B:
   for i in range(12):
    a=i*pi/6
    poly(rect(.692*sin(a),.692*cos(a),.021,.044,-a),.22,.06,pale,.01)
  poly(move(bolt,.68),.234,.08,brass if B else pale)
  poly(move(bolt,.61),.305,.09,gold if B else black,.022)
  if B:poly(move(bolt,.51),.313,.02,pale,.008)
 elif id=='joules':
  if B:
   p=[(0,1),(.81,.47),(.65,-.42),(0,-1),(-.65,-.42),(-.81,.47)]
   poly(p,.02,.29,green,.06);poly(move(p,.92),.084,.14,lime)
   ridge(move(p,.89),.09,.16,lime)
   poly(move(bolt,.73),.27,.21,black,.03);poly(move(bolt,.59),.33,.11,acid)
  else:
   poly(bolt,.04,.32,green,.052)
   poly(move(bolt,.96),.16,.19,lime,.047)
   poly(move(bolt,.79),.192,.064,acid)
   for k in [-1,1]:poly(move([(.48,.43),(.83,.83),(.66,.43)],k),.05,.12,lime,.012)
 elif id=='star':
  p=move(star,1.05,0,-.075)
  poly(p,.02,.24,brass,.052);poly(move(p,.98),.13,.16,pale,.045)
  poly(move(p,.855),.16,.065,brass)
  ridge(move(p,.805),.165,.31,gold)
  if B:
   poly(move(p,.727),.255,.13,black)
   ridge(move(p,.68),.26,.31,amber)
   poly(move(radial(4,1),.235),.57,.14,pale)
# Five existing competitive achievements, in rarity order.
slugs=['first-win','hot-streak','podium-regular','giant-slayer','lightning-strikes']
def insignia(i,B):
 m=[copper,silver,gold,silver,gold][i];c=[copper,green,red,violet,blue][i]
 p=radial(12,.89,pi/12) if B else [(0,.91),(.78,.65),(.73,-.25),(.54,-.57),(0,-.94),(-.54,-.57),(-.73,-.25),(-.78,.65)]
 if B:
  for k in [-1,1]:
   poly([(k*x,y) for x,y in [(.06,-.53),(.49,-.34),(.73,-.98),(.45,-.88),(.24,-1.02)]],-.12,.16,c)
 for j in range(i):
  for k in [-1,1]:
   poly([(k*x,y+j*.205) for x,y in [(.41,-.62),(.79,-.37),(1.045,-.004),(.52,-.17)]],-.19+j*.04,.17,m,.024)
 r=.97-i*.042
 poly(move(p,r),.07,.26,m,.053)
 poly(move(p,r*.88),.103,.09,black)
 poly(move(p,r*.809),.164,.114,c,.04)
 poly(move(p,r*.704),.19,.064,black if B or i==4 else c,.026)
 if B:ring(.618*r,.19,.013,m)
 if i==0: shapes=[[(-.51,.06),(-.32,.22),(-.13,.02),(.31,.46),(.5,.28),(-.13,-.39)]]
 if i==1:shapes=[[(-.06,.55),(.19,.33),(.32,.05),(.39,.19),(.44,-.13),(.23,-.38),(0,-.46),(-.27,-.36),(-.41,-.12),(-.32,.22),(-.23,.044),(-.05,.29)]]
 if i==2:shapes=[rect(-.291,-.073,.12,.235),rect(0,.043,.12,.35),rect(.291,-.16,.12,.15)]
 if i==3:shapes=[move([(-.105,.36),(0,.55),(.105,.36),(.105,-.133),(.28,-.133),(.28,-.26),(.083,-.26),(.083,-.51),(-.083,-.51),(-.083,-.26),(-.28,-.26),(-.28,-.133),(-.105,-.133)],1,0,0,-.72)]
 if i==4:shapes=[move(bolt,.48)]
 for sh in shapes:
  poly(move(sh,1.12),.228,.073,black,.015)
  poly(sh,.336,.12,pale if i in (2,4) else white,.021)
 if i==1:poly(move(bolt,.237,0,-.128),.36,.063,amber,.01)
 if i==4:
  poly([(-.44,.87),(-.2,.74),(0,1.04),(.2,.74),(.44,.87),(.31,.56),(-.31,.56)],.22,.23,gold)
  ridge(move(radial(4),.146,0,.75),.224,.12,ice,(0,.75))
 elif i>=2:
  for x in range(1-i,i,2):disc(.051,.261,.074,m,.01,x*.122,.553 if B else .56,8)
def portrait(id,B):
 fish=id=='coral-pop';ninja=id=='moon-climb';cap=id=='captain-joulz'
 m=pink if cap else black if ninja else gold if fish else white
 trim=ice if cap else red if ninja else pink if fish else amber
 disc(1.01,-.4,.12,steel,.044)
 disc(.962,-.365,.09,black)
 ring(.922,-.332,.016,trim)
 for k in [-1,1]:
  for j in range(3):
   poly(rect(.814*k,j*.154-.15,.038,.048,.31),-.288,.058,trim if j==1 else steel)
 if not fish:ball(0,-.607,-.103,.665,.322,.34,m)
 if not fish:ball(0,-.576,.04,.48,.203,.313,black)
 if fish:
  ball(-.667,.06,0,.268,.36,.16,pink)
  ball(-.31,.55,-.027,.34,.267,.16,pink)
  ball(.049,.074,.06,.768,.67,.6,amber)
  ball(.144,-.14,.268,.608,.417,.414,pale)
  for k in [-1,1]:
   x=.13+k*.278
   ball(x,.18,.578,.222,.252,.15,white)
   ball(x+.038,.165,.684,.141,.17,.081,black)
   ball(x+.008,.235,.756,.041,.048,.018,white)
  ball(.174,-.173,.662,.17,.076,.05,red)
  ball(.174,-.182,.683,.124,.045,.047,black)
  ball(-.426,-.254,.498,.201,.104,.115,pink).rotation_euler.z=.6
  for j in range(3):ball(-.549+.048*j,.086*j,.449,.028,.028,.03,pale)
  if B:
   poly(rect(.13,.199,.556,.048),.695,.085,steel)
   poly(rect(.13,.45,.473,.057,.08),.745,.11,pink)
   for k in [-1,1]:
    ring(.258,.735,.041,ice,.13+k*.278,.18)
  else:
   for i in range(2):ball(.61+i*.16,.655-i*.18,0,.096-.03*i,.096-.03*i,.096-.03*i,ice)
  return
 for k in [-1,1]:
  ball(k*.687,.041,.015,.151,.303,.204,steel)
  ball(k*.712,.042,.163,.11,.212,.111,trim)
 ball(0,.10,.019,.746,.747,.62,m if not ninja else steel)
 if ninja:
  for k in [1,-1]:poly([(-.55,.39),(-.935,.57+k*.179),(-.78,.441),(-.87,.348),(-.55,.25)],.066,.08,red)
  ball(0,.427,.419,.708,.109,.231,red)
  ball(0,-.198,.292,.659,.403,.387,black)
 if B or ninja:
  ball(0,.073,.336,.713,.454,.32,steel)
  ball(0,.073,.39,.673,.419,.326,black)
  for k in [-1,1]:
   eye=ball(k*.257,.081,.699,.08 if B else .173,.149 if B else .047,.045,ice if not ninja else pale)
   eye.rotation_euler.z=k*(.13 if B else .27)
   if B:ball(k*.411,-.119,.661,.079,.032,.025,pink if not ninja else red)
  if B and not ninja:
   for k in [-1,1]:poly(rect(k*.055,-.112,.066,.016,.44*k),.737,.03,ice,.009)
 else:
  if cap:
   v=[(-.705,.296),(0,.241),(.705,.296),(.615,-.14),(.289,-.106),(0,-.347),(-.289,-.106),(-.615,-.14)]
   for j,(r,m1) in enumerate([(1,steel),(.94,black),(.79,ice)]):poly(move(v,r),.657+j*.038,.265-j*.065,m1,.044)
   poly([(-.495,.139),(-.295,.11),(-.408,-.026),(-.47,-.045)],.745,.036,white,.012)
  else:
   ball(0,.043,.31,.672,.505,.364,steel)
   ball(0,.041,.372,.625,.456,.361,gold)
   ball(-.207,.235,.68,.174,.058,.046,white).rotation_euler.z=.31
   for k in [-1,1]:ball(k*.205,.014,.725,.048,.106,.03,black)
 if cap or ninja:
  poly(move(bolt,.163,0,.558),.684,.24,pale if ninja else ice,.013)
 if not ninja:
  for k in [-1,1]:poly(rect(.224*k,-.661,.149,.038,.3*k),.352,.12,trim)
  poly(move(bolt,.134,0,-.675),.398,.105,pale,.012)
def prize(id,B):
 m=gold if not B else silver
 if id=='ticket':
  p=[(-.96,-.52),(.96,-.52),(.96,-.19),(.82,0),(.96,.19),(.96,.52),(-.96,.52),(-.96,.19),(-.82,0),(-.96,-.19)]
  poly(move(p,1,0,0,.35),.07,.25,m,.055)
  poly(move(p,.86,0,0,.35),.12,.095,blue if B else black)
  for i in range(-2,3):poly(move(rect(.422,i*.145,.027,.046),1,0,0,.35),.177,.09,m,.01)
  poly(move(star if B else bolt,.372,-.146,-.06,.35),.226,.126,ice if B else pale)
 elif id=='freeze':
  if B:disc(.906,0,.21,blue,.06,n=6);disc(.82,.05,.1,black,.028,n=6)
  for i in range(6):
   p=[(-.077,0),(-.077,.39),(-.28,.545),(-.205,.689),(-.077,.586),(-.077,.879),(0,1),(.077,.879),(.077,.586),(.205,.689),(.28,.545),(.077,.39),(.077,0)]
   poly(move(p,.84 if B else 1,0,0,i*pi/3),.162,.24,ice)
  disc(.321,.224,.135,silver,n=6);ridge(radial(6,.263),.226,.161,blue)
 else:
  p=[(-.972,.508),(-.41,.11),(0,.79),(.41,.11),(.972,.508),(.734,-.45),(-.734,-.45)]
  poly(p,.09,.268,m,.049)
  poly(move(p,.78),.146,.119,violet if B else brass)
  poly(rect(0,-.543,.735,.107),.191,.22,m,.06)
  ridge(radial(4,.336),.167,.187,ice if B else red)
  for k in [-1,1]:disc(.087,.192,.09,m,x=k*.485,y=-.07)
ids=['coin','joules','star']+slugs+['captain-joulz','moon-climb','coral-pop','spacewalk','ticket','freeze','title']
if __name__ == "__main__":
 only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 for id in ids:
  for B in [False,True]:
   key=('B' if B else 'A')+id
   if only and key not in only:continue
   for o in list(s.objects):
    if o.type in ['MESH','EMPTY']:b.data.objects.remove(o,do_unlink=True)
   if id in ids[:3]:money(id,B)
   elif id in slugs:insignia(slugs.index(id),B)
   elif id in ids[-3:]:prize(id,B)
   else:portrait(id,B)
   b.ops.object.empty_add()
   root=b.context.object
   for o in list(s.objects):
    if o.type=='MESH':o.parent=root
   root.rotation_euler=(.12,-.3 if id=='coin' else .105 if B else -.105,0)
   s.render.filepath='/tmp/new/'+key+'.png'
   b.ops.render.render(write_still=True)
