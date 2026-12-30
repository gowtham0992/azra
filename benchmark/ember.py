"""AZRA / Ember gauge. Rebuild an articulated instrument, light it, benchmark Cycles."""
import bpy as b, math as m, random, sys, json, time, os
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, tau
out=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
draft="draft" in args
device="CPU" if "cpu" in args else "METAL"
start=time.perf_counter()
rng=random.Random(34)
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.temporary_directory=os.environ['TMPDIR']
s=b.context.scene
s.render.engine='CYCLES'
s.render.fps=24
s.frame_end=72
s.render.resolution_x,s.render.resolution_y=(720,450) if draft else (1280,800)
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.cycles.samples=6 if draft else 36
s.cycles.use_adaptive_sampling=False
s.cycles.max_bounces=7
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.cycles.transmission_bounces=6
s.cycles.use_denoising=True
s.cycles.sample_clamp_indirect=4
s.view_settings.view_transform="AgX"
s.view_settings.look='AgX - Medium High Contrast'
p=b.context.preferences.addons['cycles'].preferences
if device=='METAL':
    p.compute_device_type='METAL'
p.refresh_devices()
for d in p.devices:
    d.use=d.type==device
gpu=next(d.name for d in p.devices if d.use)
s.cycles.device='CPU' if device=='CPU' else 'GPU'
s.world=b.data.worlds.new('Twilight')
s.world.color=(.055,.075,.11)
def tex(name,lo,hi,rough=.45,metal=0,scale=5,fine=150,height=.002,stretch=(1,1,1)):
    mat=b.data.materials.new(name)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    surf=nodes.get("Principled BSDF")
    surf.inputs["Roughness"].default_value=rough
    surf.inputs["Metallic"].default_value=metal
    def node(typ,x,y):
        n=nodes.new(typ);n.location=(x,y);return n
    pos=node('ShaderNodeTexCoord',-1190,0)
    xyz=node("ShaderNodeVectorMath",-1010,0)
    xyz.operation='MULTIPLY'
    xyz.inputs[1].default_value=stretch
    link(pos.outputs['Object'],xyz.inputs[0])
    def noise(freq,y):
        n=node("ShaderNodeTexNoise",-790,y)
        n.inputs['Scale'].default_value=freq
        n.inputs['Detail'].default_value=4
        n.inputs['Roughness'].default_value=.66
        link(xyz.outputs[0],n.inputs['Vector'])
        return n.outputs['Fac']
    ramp=node("ShaderNodeValToRGB",-490,200)
    a,c=ramp.color_ramp.elements
    a.position=.29;a.color=(*lo,1)
    c.position=.695;c.color=(*hi,1)
    link(noise(scale,210),ramp.inputs[0])
    link(ramp.outputs[0],surf.inputs['Base Color'])
    bump=node("ShaderNodeBump",-415,-145)
    bump.inputs['Strength'].default_value=.32
    bump.inputs['Distance'].default_value=height
    link(noise(fine,-180),bump.inputs["Height"])
    link(bump.outputs[0],surf.inputs["Normal"])
    return mat
gold=tex('1 • spooled brass',(.22,.09,.031),(.89,.53,.17),.31,.93,3,220,.001)
bright=tex('2 • polished high points',(.45,.20,.049),(.99,.68,.30),.22,.93,6,250,.0004)
tin=tex('3 • nickel',(.22,.22,.19),(.66,.57,.44),.33,.9)
dark=tex('4 • oxide',(.009,.012,.012),(.035,.052,.054),.39,.72)
blue=tex('5 • aurora enamel',(.005,.023,.031),(.01,.18,.20),.26,.47,4,190,.00065)
sky=tex('6 • velvet sky',(.002,.004,.011),(.01,.037,.064),.4,.45,3)
wood=tex('7 • walnut',(.041,.011,.005),(.24,.073,.026),.55,0,1.5,3,.036,(.68,17,17))
thread=tex('8 • linen',(.47,.24,.084),(.93,.61,.33),.69,0,20,129,.003)
cloth=tex('9 • cinnabar',(.22,.02,.006),(.61,.105,.016),.78,0,6,195,.006)
cloth.node_tree.nodes.get("Principled BSDF").inputs['Sheen Weight'].default_value=.23
glass=b.data.materials.new("10 • crown glass")
g=glass.node_tree.nodes.get("Principled BSDF")
g.inputs["Base Color"].default_value=(.77,.96,.99,1)
g.inputs["Transmission Weight"].default_value=1
g.inputs["IOR"].default_value=1.43
g.inputs["Roughness"].default_value=.042
glow=b.data.materials.new('11 • remnant')
gem=glow.node_tree.nodes.get("Principled BSDF")
gem.inputs['Base Color'].default_value=(1,.18,.004,1)
gem.inputs['Emission Color'].default_value=(1,.22,.019,1)
def beat(socket):
    for t,v in [(1,1),(6,16),(10,3),(14,8),(23,1),(37,1),(42,16),(46,3),(50,8),(59,1),(73,1)]:
        socket.default_value=v
        socket.keyframe_insert("default_value",frame=t)
beat(gem.inputs["Emission Strength"])
def attach(o,name,mat,parent,bev=0):
    o.name=name
    if parent: o.parent=parent
    if mat:o.data.materials.append(mat)
    if bev:
        mod=o.modifiers.new("Rolled edge","BEVEL")
        mod.width=bev;mod.segments=3
        o.modifiers.new("Workshop normals","WEIGHTED_NORMAL")
    return o
def null(name,xyz=(0,0,0),parent=None):
    ob=b.data.objects.new(name,None)
    s.collection.objects.link(ob)
    ob.location=xyz;ob.empty_display_size=.1
    return attach(ob,name,None,parent)
base=null("Ember gauge • AZRA",(-.56,0,.08))
def disc(name,r,h,z,mat,parent=base,xy=(0,0),bev=.006,n=128):
    b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(*xy,z))
    o=b.context.object
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return attach(o,name,mat,parent,bev)
def block(name,xyz,size,mat,bev=.008,parent=base,ang=0):
    b.ops.mesh.primitive_cube_add(size=1,location=xyz)
    o=b.context.object;o.scale=size
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler[2]=ang
    return attach(o,name,mat,parent,bev)
def ring(name,r,width,z,mat,parent=base):
    b.ops.mesh.primitive_torus_add(location=(0,0,z),major_radius=r,minor_radius=width,major_segments=128,minor_segments=12)
    o=b.context.object
    for f in o.data.polygons:f.use_smooth=True
    return attach(o,name,mat,parent)
def ball(name,xyz,size,mat,parent=base):
    b.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=24,location=xyz)
    o=b.context.object;o.scale=size
    for f in o.data.polygons:f.use_smooth=True
    return attach(o,name,mat,parent)
def strands(name,paths,r,mat,parent=base):
    data=b.data.curves.new(name,'CURVE');data.dimensions='3D'
    data.bevel_depth=r;data.bevel_resolution=2
    for pts in paths:
        sp=data.splines.new("POLY");sp.points.add(len(pts)-1)
        for p,q in zip(sp.points,pts):p.co=(*q,1)
    o=b.data.objects.new(name,data);s.collection.objects.link(o)
    return attach(o,name,mat,parent)
def annulus(name,R,r,z,h,mat,parent=base):
    verts=[];faces=[];n=144
    for i in range(n):
        a=tau*i/n
        for x,t in [(R,z),(R,z+h),(r,z+h),(r,z)]:
            verts.append((x*cos(a),x*sin(a),t))
        for j in range(4):
            k=(j+1)%4;u=i*4;v=((i+1)%n)*4
            faces.append((u+j,v+j,v+k,u+k))
    data=b.data.meshes.new(name);data.from_pydata(verts,[],faces)
    o=b.data.objects.new(name,data);s.collection.objects.link(o)
    for i,f in enumerate(data.polygons):f.use_smooth=i%2==0
    return attach(o,name,mat,parent,min(.009,h*.18))
# Ticking dial, hand-punched marks and suspended fire
for r,h,z,mat in [(1.03,.20,.115,gold),(1.047,.085,.126,dark),(1.034,.03,.224,bright),(1,.065,.26,blue),(.86,.046,.297,dark),(.78,.03,.326,sky)]:
    disc("Flywheel",r,h,z,mat)
for r,w,z,mat in [(1.016,.023,.261,gold),(.976,.009,.293,bright),(.877,.013,.294,gold),(.857,.013,.321,bright),(.786,.008,.33,tin),(.723,.005,.343,gold),(.594,.004,.343,gold),(.34,.007,.347,bright)]:
    ring("Wire inlay",r,w,z,mat)
def pol(r,a):return r*cos(a),r*sin(a)
def bolt(x,y,z,target=base):
    a=rng.random()*pi
    disc("Flush washer",.053,.012,z,dark,target,(x,y),.004,32)
    disc("Nickel screw",.041,.014,z+.01,tin,target,(x,y),.004,32)
    block("Screw slot",(x,y,z+.017),(.069,.009,.002),dark,.0008,target,a)
for i in range(96):
    a=i*tau/96
    if i%12==0:bolt(*pol(.927,a),.295)
    elif i%3==0:disc("Patina pin",.011,.008,.296,bright,base,pol(.925,a),.001,16)
    block("Precision mark",(*pol(.817,a),.322),(.047 if i%4==0 else .021,.009,.008),bright if i%4==0 else tin,.002,base,a)
for i in range(112):
    a=tau*i/112
    block("Knurling",(*pol(1.043,a),.124),(.015,.018,.066),gold,.003,base,a)
for i in range(44):
    a=rng.random()*tau;rad=rng.uniform(.25,.685)
    disc("Sky pin",rng.uniform(.004,.014),.007,.35,bright,base,pol(rad,a),.001,12)
for i in range(8):
    a=i*tau/8+.18;inner=.09;outer=.645 if i%2==0 else .448
    coords=[(*pol(inner,a-.87),.357),(*pol(outer,a),.36),(*pol(inner,a+.87),.357),(*pol(.188,a),.43)]
    d=b.data.meshes.new("Compass");d.from_pydata(coords,[],[(0,1,3),(3,1,2),(2,0,3)])
    o=b.data.objects.new("Ray",d);s.collection.objects.link(o);attach(o,"Embossed point",bright,base)
    d.materials.append(gold);d.polygons[1].material_index=1
    block("Flame",(*pol(.283,a),.439),(.272 if i%2==0 else .159,.012,.006),glow,.002,base,a)
ring("Heart rim",.145,.026,.426,gold)
ball("Remnant", (0,0,.44),(.128,.128,.094),glow)
ball("Crystal", (0,0,.415),(.753,.753,.173),glass)
annulus("Crystal collar",.785,.69,.345,.114,gold)
ring("Edge",.764,.008,.46,bright)
ring("Edge",.698,.01,.455,bright)
# Pivot at right edge. Local positive X rotates upward into an inclined magnifier.
axis=null("Loupe • rotation axis",(1.064,0,.399),base)
axis.rotation_euler[1]=m.radians(-43)
loupe=null("Loupe",( .76,0,0),axis)
for i in [-1,0,1]:
    o=disc("Hinge",.071,.153,.399,bright if i==0 else gold,base,(1.064,.158*i))
    o.rotation_euler[0]=pi/2
    block("Tab",(.097 if not i else .967,.158*i,0 if not i else .388),(.22,.132,.05),gold,.014,axis if not i else base)
o=disc("Pin",.032,.53,.399,tin,base,(1.064,0))
o.rotation_euler[0]=pi/2
annulus("Frame",.617,.526,-.052,.104,gold,loupe)
annulus("Enamel",.609,.552,.053,.017,blue,loupe)
ring("Outer rim",.62,.013,.04,bright,loupe)
ring("Inner rim",.535,.012,.05,bright,loupe)
ball("Optical glass",(0,0,0),(.55,.55,.106),glass,loupe)
for i in range(8):
    disc("Rivet",.017,.01,.072,bright,loupe,pol(.58,tau*i/8),.003,16)
for i in [-1,1]:
    strands("Datum",[[(i*.527,0,.042),(i*.41,0,.081)],[(0,i*.527,.042),(0,i*.41,.081)]],.005,gold,loupe)
# Table and weathered sash
for i in range(-7,8):
    block("Walnut",(0,i*.77,-.104),(16,.766,.208),wood,.013,None)
sash=null("Sash",(-.7,.1,.035))
sash.rotation_euler[2]=-.69
block("Wool",(0,0,0),(2.32,11,.068),cloth,.03,sash)
for side in [-1,1]:
    strands("Binding",[[(side*1.12,-5,.034),(side*1.12,5,.034)]],.015,cloth,sash)
    strands("Sewn edge",[[(side*1.05,i*.082,.034),(side*1.05,i*.082+.024,.041),(side*1.05,i*.082+.054,.034)] for i in range(-60,60)],.006,thread,sash)
    strands("Fray",[[(side*1.15,i*.014,.023),(side*rng.uniform(1.155,1.193),i*.014+rng.uniform(-.02,.02),rng.uniform(.016,.034))] for i in range(-270,270)],.0015,cloth,sash)
for i,(x,y) in enumerate([(1.91,-.91),(1.74,-1.22),(-2.29,.75),(1.92,1.62)]):
    n=null("Spare parts",(x,y,.004))
    annulus("Split ring",.118,.062,0,.032,gold if i%2==0 else tin,n)
    ring("Ring edge",.1,.004,.032,bright,n)
def aim(o,point):
    o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,xyz,target,size,color,power):
    d=b.data.lights.new(name,'AREA');d.shape='DISK';d.size=size;d.color=color;d.energy=power
    l=b.data.objects.new(name,d);s.collection.objects.link(l);l.location=xyz;aim(l,target)
area("Morning",(-3,-2,4),(0,0,0),3.5,(1,.67,.41),340)
area("Window",(2,3,3),(0,0,.3),2,(.41,.78,1),295)
area("Edge",(-3,2,.8),(0,0,0),1.22,(1,.44,.2),115)
area("Softbox",(4,-3,1),(0,0,.6),2,(1,.78,.51),160)
cam=b.data.cameras.new('Macro');cam.lens=60;cam.dof.use_dof=True;cam.dof.aperture_fstop=.69;cam.dof.aperture_blades=9
o=b.data.objects.new("Camera",cam);s.collection.objects.link(o);s.camera=o
o.location=(1.2,-3.52,5.59);aim(o,(0,0,.41));cam.dof.focus_object=null("Focus",(-.56,0,.455))
s.frame_set(6)
b.context.view_layer.update()
metrics=dict(blender=b.app.version_string,device=gpu,resolution=[s.render.resolution_x,s.render.resolution_y],samples=s.cycles.samples,objects=len(s.objects),mesh_polygons=sum(len(o.data.polygons) for o in s.objects if o.type=='MESH'),setup_seconds=round(time.perf_counter()-start,3))
stem="test" if draft else "ember"
s.render.filepath="//"+stem+".png"
if not draft:b.ops.wm.save_as_mainfile(filepath=str(out/'ember.blend'))
s.render.filepath=str(out/(stem+".png"))
t=time.perf_counter()
b.ops.render.render(write_still=True)
metrics["render_seconds"]=round(time.perf_counter()-t,3)
metrics["file_size"]=(out/(stem+".png")).stat().st_size
(out/(stem+".json")).write_text(json.dumps(metrics,indent=2)+"\n")
print(metrics)

