from pathlib import Path
import bpy as b, math
from math import pi
from mathutils import Vector as V
def blender(q):return (q[0],-q[2],q[1])
def rgb(h):return tuple((v/255)**2.2 for v in bytes.fromhex(h))
here=Path(__file__).resolve().parent
target=here.parent/'game/assets/cabin.glb'
# Read detached packed model(s) for a composition proof. Never embedded in the cabin.
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
b.ops.import_scene.gltf(filepath=str(target))
b.ops.import_scene.gltf(filepath=str(here.parent/'game/assets/azra-lite.glb'))
o=next(m for m in s.objects if m.name=='Azra');o.location=blender((-.4,0,-.05));o.scale=(1.35,)*3;o.rotation_mode='XYZ';o.rotation_euler.z=.22
def light(p,c,power,size,target,typ='AREA'):
    d=b.data.lights.new("Fill",typ);d.energy=power;d.color=rgb(c)
    if typ=='AREA':d.size=size
    else:d.shadow_soft_size=size
    ob=b.data.objects.new("Fill",d);s.collection.objects.link(ob)
    ob.location=blender(p);ob.rotation_euler=(V(blender(target))-ob.location).to_track_quat('-Z','Y').to_euler()
light((-1.46,1.51,.109),'ffb662',21,.175,(0,0,0),'POINT')
light((1.65,1.38,-.031),'ffbf76',14,.135,(0,0,0),'POINT')
light((.8,1.95,-1.74),'9ebdff',104,1.46,(0,.75,.2))
light((-.41,2.34,1.48),'ffdbaf',43,1.22,(-.4,1,0))
s.world=b.data.worlds.new("Blue night");s.world.color=(.074,.118,.192)
sky=b.data.materials.new("Background")
nt=sky.node_tree
img=nt.nodes.new('ShaderNodeTexImage');img.image=b.data.images.load(str(here.parent/'game/assets/cyclorama.png'))
em=nt.nodes.new('ShaderNodeEmission')
nt.links.new(img.outputs[0],em.inputs[0]);em.inputs[1].default_value=1.42
nt.links.new(em.outputs[0],nt.nodes.get('Material Output').inputs[0])
b.ops.mesh.primitive_plane_add(size=2,location=blender((.61,1.28,-2.12)),rotation=(pi/2,0,0))
plane=b.context.object;plane.scale=(2.46,1.64,1);plane.data.materials.append(sky);plane.visible_shadow=False
cam=b.data.cameras.new("Camera");cam.sensor_fit='VERTICAL';cam.angle=math.radians(34)
ob=b.data.objects.new("Proof",cam);s.collection.objects.link(ob);s.camera=ob
s.render.engine='CYCLES'
p=b.context.preferences.addons['cycles'].preferences
p.compute_device_type='METAL';p.refresh_devices()
for d in p.devices:d.use=d.type=='METAL'
s.cycles.device="GPU"
s.cycles.samples=12;s.cycles.max_bounces=4;s.cycles.use_denoising=True
s.render.resolution_x=1440;s.render.resolution_y=810;s.render.resolution_percentage=100
s.view_settings.look='AgX - Medium High Contrast'
for name,pos,tgt in [('review',(0,1.2,3.1),(0,1.04,0)),('detail',(-.24,1.214,1.52),(-.32,1.073,-.05))]:
    ob.location=blender(pos);ob.rotation_euler=(V(blender(tgt))-ob.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(here/(name+'.png'));b.ops.render.render(write_still=True)
