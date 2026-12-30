"""Orthographic plate rendered entirely in Blender from the optimized runtime GLB.
No source images pasted, no post-drawn silhouette or painted material corrections.
"""
import bpy as b, math, sys, json, struct, time
from pathlib import Path
from mathutils import Vector
here=Path(__file__).resolve().parent
source=here.parents[1]/'game/assets/azra-lite.glb'
draft='draft' in sys.argv
first=time.perf_counter()
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
b.ops.import_scene.gltf(filepath=str(source))
body,=[o for o in s.objects if o.type=='MESH']
assert abs(body.dimensions.z-1)<1e-5 and body.location.length==0
with source.open('rb') as f:
    f.seek(12);n,_=struct.unpack('<II',f.read(8));doc=json.loads(f.read(n))
prim=doc['meshes'][0]['primitives'][0]
tris=doc['accessors'][prim['indices']]['count']//3
assert len(body.data.polygons)==tris
s.render.engine='CYCLES'
s.render.resolution_x=3840;s.render.resolution_y=3360;s.render.resolution_percentage=40 if draft else 100
s.cycles.samples=4 if draft else 32
s.cycles.max_bounces=4;s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.017
s.cycles.adaptive_min_samples=4 if draft else 12
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='METAL';prefs.refresh_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new("Window bounce")
s.world.color=(.21,.22,.24)
s.render.image_settings.file_format='PNG'
d=b.data.cameras.new("Plate lens");d.type='ORTHO';d.ortho_scale=3.2
cam=b.data.objects.new("Turnaround",d);s.collection.objects.link(cam)
cam.location=(1.6,-5,1.4);cam.rotation_euler.x=math.pi/2;s.camera=cam
def sun(name,az,power,color,spread):
    l=b.data.lights.new(name,'SUN');l.color=color;l.energy=power;l.angle=math.radians(spread)
    o=b.data.objects.new(name,l);s.collection.objects.link(o)
    o.rotation_euler=(-Vector(az)).to_track_quat('-Z','Y').to_euler()
sun("Warm diffusion",(-.78,-1.86,1.30),2.82,(1,.886,.779),35)
sun("Leading edge",(.67,.88,1.56),3.8,(1,.808,.576),23)
sun("Cool bounce",(1.15,-1.86,.18),1.43,(.68,.858,1),38)
sun("Eye light",(-.18,-1,.04),.48,(1,.78,.64),12)
def ink(name,col):
    m=b.data.materials.new(name);nt=m.node_tree
    out=nt.nodes.get('Material Output')
    e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1)
    nt.links.new(e.outputs[0],out.inputs[0]);return m
bg=ink("Ink",(.014,.029,.038))
ivory=ink("Cotton",(3,2.48,1.89))
silver=ink("Zinc",(.66,.855,.865))
orange=ink("Signal",(1.66,.53,.14))
line=ink("Divider",(.116,.198,.213))
def surface(o,m):
    s.collection.objects.link(o);o.data.materials.append(m)
    for k in ['diffuse','glossy','transmission','volume_scatter','shadow']:setattr(o,'visible_'+k,False)
    return o
def rect(x,y,w,h,c=line,depth=-.55):
    mesh=b.data.meshes.new("Rule")
    mesh.from_pydata([(x,depth,2.8-y),(x+w,depth,2.8-y),(x+w,depth,2.8-y-h),(x,depth,2.8-y-h)],[],[(3,2,1,0)])
    return surface(b.data.objects.new("Rule",mesh),c)
rect(-.15,-.15,3.6,3.2,bg,1.2)
fonts={}
def label(string,x,y,H,color=ivory,font='DIN Alternate Bold.ttf',tracking=1,align='LEFT'):
    curve=b.data.curves.new('Type','FONT')
    curve.body=string;curve.align_x=align;curve.space_character=tracking
    o=surface(b.data.objects.new(string,curve),color)
    o.rotation_euler.x=math.pi/2
    b.context.view_layer.update()
    # Scale by the actual ink height. Baseline y in page space from the top.
    cap=max(pt[1] for pt in o.bound_box)
    o.scale=(H/cap,)*3
    o.location=(x,-.59,2.8-y)
    return o
def star(x,y,r):
    mesh=b.data.meshes.new("Star")
    pts=[(x+math.cos(a*math.pi/8)*r*(.2 if a%2 else .67 if a%4 else 1),-.58,2.8-y+math.sin(a*math.pi/8)*r*(.2 if a%2 else .67 if a%4 else 1)) for a in range(16)]
    mesh.from_pydata(pts,[],[tuple(range(16))])
    surface(b.data.objects.new("Star",mesh),orange)
star(.112,.115,.055)
label('AZRA',.193,.152,.078,ivory,'Georgia.ttf',1.19)
label('A UNIVERSE BETWEEN FRAMES',.193,.213,.018,silver,tracking=1.16)
rect(.705,.062,.001,.155)
label('The Sailmaker',.768,.149,.076,ivory,'Georgia.ttf')
label('PUPPET TURNAROUND',.77,.211,.019,orange,tracking=1.19)
label('FIGURE   01',3.12,.123,.033,ivory,tracking=1.13,align='RIGHT')
label('ORTHOGRAPHIC     /     REST POSE',3.12,.21,.018,silver,tracking=1.12,align='RIGHT')
rect(.08,.263,3.04,.0016)
clay=b.data.materials.new('Neutral cast')
pg=clay.node_tree.nodes['Principled BSDF']
pg.inputs['Base Color'].default_value=(.47,.47,.47,1)
pg.inputs['Roughness'].default_value=.7
columns=[(.448,'FRONT','0°',0),(1.215,'PROFILE','90°',90),(1.983,'REAR','180°',180),(2.75,'THREE-QUARTER','45°',45)]
for i,(cx,shot,angle,yaw) in enumerate(columns):
    if i>0:rect(cx-.383,.304,.001,.055)
    label(shot,cx-.25,.352,.025,ivory,tracking=1.12)
    label(angle,cx+.25,.352,.025,orange,align='RIGHT')
    for j in range(2):
        floor=(1.434,2.612)[j]
        o=body.copy();o.data=body.data
        if j:
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=clay
        s.collection.objects.link(o)
        o.rotation_mode='XYZ';o.rotation_euler.z=math.radians(yaw)
        o.location=(cx,0,2.8-floor)
        o.name=shot+(' • CLAY' if j else ' • FINISH')
        rect(cx-.305,floor+.008,.61,.001,line,.41)
        for dx in [-.305,.305]:
            rect(cx+dx,floor-.003,.0014,.02)
        for h in (.25,.5,.75,1):
            rect(cx-.305,floor-h,.012,.0012)
            rect(cx+.293,floor-h,.012,.0012)
b.data.objects.remove(body,do_unlink=True)
for y,word in [(1.421,"01   /   MATERIALS"),(2.60,"02   /   NEUTRAL CLAY")]:
    text=label(word,.088,y,.018,silver,tracking=1.21)
    text.rotation_euler[1]=-math.pi/2
rect(.08,1.519,3.04,.001)
rect(.08,2.675,3.04,.0016)
label('Same light and scale in both rows',.08,2.748,.023,ivory,'Georgia.ttf')
label(f'{tris:,} TRIANGLES     /     COMPACT MAPS     /     BASE MESH',3.115,2.748,.017,silver,tracking=1.08,align='RIGHT')
s.render.filepath=str(here/('compact-turnaround-proof.png' if draft else 'compact-turnaround.png'))
b.ops.render.render(write_still=True)
print('View pass',s.render.filepath,round(time.perf_counter()-first,3),'seconds',flush=True)
