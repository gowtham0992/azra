"""Ember. Procedural brass observation gauge for AZRA, in Y-up glTF coordinates."""
import bpy as b, math, random, json, struct
from mathutils import Vector as V
from pathlib import Path
from math import pi, sin, cos, tau
base=Path(__file__).resolve().parent
out=base.parent/"game/assets/instrument.glb"
assert (base.parent/'package.json').is_file()
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
rnd=random.Random(216)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def B(vec):return (vec[0],-vec[2],vec[1])
def rgb(h):return tuple((v/255)**2.2 for v in bytes.fromhex(h))
def tone(h,k):
    if isinstance(h,str):h=rgb(h)
    return tuple(max(.001,min(1,v*k)) for v in h)
def group(name,p,parent=None):
    o=b.data.objects.new(name,None);o.empty_display_size=.02
    s.collection.objects.link(o);o.parent=parent;o.location=B(p)
    return o
origin=V((0,0,0))
pivot=V((-.521,0,.192))
root=group("Ember",origin)
hinge=group("Hinge",pivot,root)
dial=group("Dial",origin,root)
brass="cb823f";rim="ffe095";gold="e3a54e";oil="603824";emerald="027384";night="081821";blue="073946";silver="e1c4a9";black="231913"
# Roughness, metallic fraction, per-vertex weathering
finishes={
    "Lamp brass":(.32,.75,.20),
    "Polished edge":(.196,.8,.08),
    "Oxide":(.44,.49,.35),
    "Seaglass enamel":(.26,.35,.30),
    "Void":(.41,.34,.13),
    "Heart":(.24,.04,0),
    "Crown":(.102,.08,0),
    "Reflected silk":(.26,.08,0)
}
metal,bright,dark,enamel,basecoat,lit,glass,reflex=finishes.keys()
batches={}
current=root
def geom(name,vs,fs,color,smooth=False,cols=None):
    vertices,faces,colors,normals=batches.setdefault((current,name),([],[],[],[]))
    offset=len(vertices)
    origin=pivot if current==hinge else V((0,0,0))
    rough,met,wear=finishes[name]
    for j,v in enumerate(vs):
        vertices.append(B(v-origin))
        x,y,z=v
        stain=.31*sin(x*129+y*85+z*111)+.42*sin(48*y+x*21+7*cos(x*16))+rnd.uniform(-.38,.38)
        colors.append(tone(cols[j] if cols else color,1+wear*stain))
    faces.extend([tuple(offset+i for i in face) for face in fs])
    normals.extend([smooth]*len(fs))
def radial(a):return V((cos(a),sin(a),0))
def revolve(p,profile,color,kind=metal,n=96,axis=Z,closed=False,variation=None):
    w=axis.normalized();u=Y.cross(w).normalized() if abs(w.y)<.9 else Z.cross(w).normalized()
    v=w.cross(u)
    pts=[];faces=[];cols=[]
    for i,(h,r) in enumerate(profile):
        for j in range(n):
            a=tau*j/n
            pts.append(p+w*h+r*(u*cos(a)+v*sin(a)))
            cols.append(variation(i,a) if variation else color)
            if i>0:
                k=n*(i-1)+j;l=n*(i-1)+(j+1)%n
                faces.append((k,l,l+n,k+n))
    geom(kind,pts,faces,color,True,cols)
    if closed:
        geom(kind,pts[:n]+pts[-n:],[tuple(reversed(range(n))),tuple(range(n,n*2))],color)
def ring(r,z,t,color=gold,kind=metal,n=84,p=origin,k=6):
    revolve(p,[(z+t*sin(tau*i/k),r+t*cos(tau*i/k)) for i in range(k+1)],color,kind,n)
def drum(p,r,h,c,kind=metal,n=16,axis=Z,bevel=0):
    d=h/2
    revolve(p,[(-d,r),(d,r)] if not bevel else [(-d,r-bevel),(-d+bevel,r),(d-bevel,r),(d,r-bevel)],c,kind,n,axis,True)
def case(r0,r1,a,b,bevel,c,kind,n=84):
    revolve(origin,[(a+bevel,r1),(b-bevel,r1),(b,r1-bevel),(b,r0+bevel),(b-bevel,r0),(a+bevel,r0),(a,r0+bevel),(a,r1-bevel),(a+bevel,r1)],c,kind,n)
def box(p,d,c,kind=metal,a=0):
    x=radial(a)*d[0]*.5;y=radial(a+pi/2)*d[1]*.5;z=Z*d[2]*.5
    geom(kind,[p+i*x+j*y+k*z for k in [-1,1] for j in [-1,1] for i in [-1,1]],
         [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],c)
def bolt(p):
    drum(p,.024,.005,black,dark)
    drum(p+.006*Z,.018,.009,silver,metal,14,Z,.002)
    box(p+.0108*Z,(.029,.0034,.0012),black,dark,rnd.uniform(0,pi))
# Lower housing with stepped knurling, reverse field and enamel band
revolve(origin,[(-.113,.434),(-.11,.459),(-.099,.484),(-.082,.496),(-.03,.496),(-.017,.481),(-.003,.49),(.013,.49),(.018,.475)],brass,metal,96,closed=True)
case(.49,.497,-.073,-.041,.002,black,dark)
for i in range(116):
    a=tau*i/116
    box(radial(a)*.498-Z*.056,(.006,.008,.029),gold,metal,a)
ring(.485,.011,.007,rim,bright)
ring(.489,-.086,.006,gold)
drum(-Z*.114,.374,.004,blue,enamel,88)
for r in [.374,.327,.065]:ring(r,-.118,.0048,gold,bright)
for i in range(12):
    a=tau*i/12
    box(radial(a)*.278-Z*.118,(.061,.005,.004),gold,metal,a)
case(.398,.478,.012,.045,.007,emerald,enamel)
for r,z,t,c in [(.468,.044,.005,gold),(.412,.046,.006,rim),(.382,.059,.004,gold),(.34,.078,.004,brass)]:
    ring(r,z,t,c,bright)
for i in range(96):
    a=tau*i/96
    if i%12==0:bolt(radial(a)*.44+Z*.045)
    elif i%3==0:drum(radial(a)*.44+Z*.046,.005,.005,rim,bright,8)
    box(radial(a)*.389+Z*.058,(.027 if i%4==0 else .013,.005,.004),rim if i%4==0 else silver,bright,a)
case(.346,.409,.014,.057,.004,night,basecoat)
case(.315,.371,.03,.098,.006,brass,metal)
ring(.366,.098,.005,rim,bright)
ring(.323,.099,.0045,gold,bright)
drum(.031*Z,.322,.032,night,basecoat,96)
for r in [.169,.294]:ring(r,.048,.0019,gold,metal,76)
for i in range(51):
    p=radial(rnd.random()*tau)*rnd.uniform(.178,.312)+Z*.049
    drum(p,rnd.uniform(.0018,.005),.003,rnd.choice([gold,silver,brass]),bright,8)
# Faceted compass points, four long and four short, on their own bearing
current=dial
for i in range(8):
    a=tau*i/8+pi/2;outer=.295 if i%2==0 else .209
    vs=[radial(a-.81)*.049+.063*Z,radial(a)*outer+.059*Z,radial(a+.81)*.049+.063*Z,radial(a)*.091+.111*Z]
    geom(metal,vs,[(3,1,2),(2,0,3)],gold,False,[rim,brass,oil,rim])
    geom(bright,[vs[0],vs[1],vs[3]],[(0,1,2)],rim)
    j=radial(a);k=radial(a+pi/2)
    geom(lit,[j*.069+Z*.113-k*.003,j*(outer*.78)+Z*.084,j*.069+Z*.113+k*.003],[(0,1,2)],rim)
ring(.068,.095,.013,brass,metal,48)
ring(.062,.103,.006,rim,bright,48)
revolve(origin,[(.097+.038*sin(t*pi/12),.061*cos(t*pi/12)) for t in range(7)],"ffa54b",lit,36)
current=root
# Optical caps on dial and lid. Flat transmission surrogate for one-pass alpha on WebGL.
def lens(r,z,depth):
    def height(radius):return z+depth*(1-(radius/r)**2)
    def sparkle(i,a):
        u=i/12;g=cos(a-.88)**16
        return tone('81c9e9',.1+.89*g*(1-u)**2+.5*(1-u)**3)
    revolve(origin,[(height(r*(1-i/12)),r*(1-i/12)) for i in range(13)],'9fdaf2',glass,72,variation=sparkle)
    for rad,a,width,span in [(.921,2.28,.032,.32),(.875,2.1,.011,.13),(.846,-.91,.008,.19)]:
        vs=[];fs=[]
        for k in range(25):
            d=k/24
            u=radial(a+span*(2*d-1))
            for sign in [-1,1]:
                radius=(rad+sign*width*sin(pi*d))*r
                vs.append(u*radius+Z*(height(radius)+.00078))
            if k:fs.append((2*k-2,2*k-1,2*k+1,2*k))
        geom(reflex,vs,fs,'c4f4ff')
lens(.323,.094,.07)
# Hinge pin, knuckles and stepped brass arms
for i in [-1,1]:
    p=pivot+Y*i*.084
    drum(p,.037,.08,brass,metal,24,Y,.005)
    box(p+V((.044,0,-.123)),(.031,.073,.245),brass,metal)
    box(p+V((.023,0,-.018)),(.063,.073,.028),brass,metal)
    box(p+V((.044,0,-.093)),(.033,.046,.082),blue,enamel)
    drum(p+Y*i*.05,.023,.023,silver,bright,14,Y,.003)
drum(pivot,.016,.279,oil,dark,12,Y)
current=hinge
drum(pivot,.036,.084,rim,bright,24,Y,.003)
box(pivot+.041*X,(.088,.067,.028),gold,metal)
# Enamel magnifier on the lid, reflected miniature constellations and datum lines
case(.35,.475,.17,.214,.006,brass,metal)
for i in [-1,1]:
    z=.192+i*.022
    ring(.458,z,.007,rim,bright,84)
    ring(.361,z,.005,rim,bright,84)
    case(.373,.445,z-.003,z+.003,.0016,'047683',enamel)
    for j in range(8):
        a=j*tau/8+.22
        drum(radial(a)*.411+Z*(z+i*.004),.012,.009,rim,bright,12)
        for k in range(4):
            b0=a+(k+1)*tau/40
            box(radial(b0)*.411+Z*(z+i*.004),(.037 if k%2 else .016,.005,.0032),brass,metal,b0)
    for j in range(4):
        a=j*pi/2
        box(radial(a)*.323+Z*(z+i*.002),(.066,.006,.004),gold,metal,a)
lens(.358,.19,.054)
box(V((.477,0,.19)),(.043,.084,.036),brass,metal)
for y in range(-3,4):box(V((.499,y*.01,.19)),(.004,.004,.029),rim,bright)
materials={}
for name,(rough,met,_) in finishes.items():
    mat=b.data.materials.new(name);materials[name]=mat
    bs=mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs['Metallic'].default_value=met
    bs.inputs['Roughness'].default_value=rough
    if name==lit:
        bs.inputs['Emission Color'].default_value=(1,.256,.032,1)
        bs.inputs['Emission Strength'].default_value=6
    if name in [glass,reflex]:
        mat.surface_render_method='BLENDED'
        bs.inputs['Alpha'].default_value=.163 if name==glass else .29
    v=mat.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Paint';v.location=(-350,200)
    mat.node_tree.links.new(v.outputs[0],bs.inputs['Base Color'])
for (parent,name),(vs,fs,cs,ns) in batches.items():
    mesh=b.data.meshes.new(name);mesh.from_pydata(vs,[],fs)
    attr=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[x for c in cs for x in (*c,1)])
    mesh.polygons.foreach_set('use_smooth',ns)
    mesh.update()
    ob=b.data.objects.new(parent.name+'_'+name,mesh);ob.parent=parent
    ob.data.materials.append(materials[name]);s.collection.objects.link(ob)
b.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_vertex_color='MATERIAL',export_yup=True,export_animations=False)
with out.open('rb') as f:
    f.seek(12);n,_=struct.unpack('<II',f.read(8));meta=json.loads(f.read(n))
groups={n['name']:n for n in meta['nodes'] if 'mesh' not in n}
prims=[p for mesh in meta['meshes'] for p in mesh['primitives']]
assert 'animations' not in meta
assert len(prims)<35
assert all('COLOR_0' in p['attributes'] for p in prims)
assert all(n in groups for n in ['Hinge','Dial','Ember'])
stats={'groups':groups,'triangles':sum(meta['accessors'][p['indices']]['count']//3 for p in prims),'draws':len(prims),'bytes':out.stat().st_size}
print(stats,flush=True)
assert stats['triangles']<65000
(base/'instrument.json').write_text(json.dumps(stats,indent=2)+'\n')
# Preview only. Excluded from the GLB.
s.render.engine='CYCLES';s.cycles.samples=14;s.cycles.max_bounces=5;s.cycles.use_denoising=True
prefs=b.context.preferences.addons['cycles'].preferences;prefs.compute_device_type="METAL";prefs.refresh_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU'
s.render.resolution_x=1440;s.render.resolution_y=820;s.render.resolution_percentage=100
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new("Night");s.world.color=(.043,.066,.087)
def aim(o,target):o.rotation_euler=(V(B(target))-o.location).to_track_quat('-Z','Y').to_euler()
def light(p,power,color,size):
    d=b.data.lights.new("Window","AREA");d.shape='DISK';d.size=size;d.energy=power;d.color=color
    ob=b.data.objects.new('Rig',d);s.collection.objects.link(ob);ob.location=B(p);aim(ob,(0,0,0))
light((-1.4,1.65,2),104,(1,.7,.38),1.1)
light((1.86,.2,1.9),74,(.48,.73,1),.78)
light((.72,-.99,1.6),66,(1,.9,.64),1.11)
light((-2,-.2,-1),93,(1,.72,.5),1.45)
cam=b.data.cameras.new("Inspection");cam.lens=66
o=b.data.objects.new('Camera',cam);s.collection.objects.link(o);s.camera=o
o.location=B((.15,.56,4));aim(o,(-.407,0,.307))
hinge.rotation_euler.z=-2.18166
s.render.filepath=str(base/'instrument-review.png')
b.ops.render.render(write_still=True)
