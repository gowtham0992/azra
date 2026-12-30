"""Inspection render of the reduced runtime Wick. Front and left profile."""
from pathlib import Path
import bpy as b
import math
here=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
b.ops.import_scene.gltf(filepath=str(here.parents[1]/'game/assets/wick.glb'))
ob,=[o for o in b.context.selected_objects if o.type=='MESH']
ob.location.x=-.191
clone=ob.copy();s.collection.objects.link(clone);clone.location.x=.466
clone.rotation_mode='XYZ';clone.rotation_euler.z=math.pi/2
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_x=2384;s.render.resolution_y=640;s.render.resolution_percentage=100
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='METAL';prefs.refresh_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU'
s.world=b.data.worlds.new("Neutral")
s.world.color=(.19,.225,.26)
d=b.data.cameras.new("Medium");d.type='ORTHO';d.ortho_scale=1.49
cam=b.data.objects.new("Medium",d);s.collection.objects.link(cam)
cam.location=(0,-5,.1635);cam.rotation_euler.x=math.pi/2;s.camera=cam
for az,power,color,spread in [((-.78,-1.86,1.30),2.82,(1,.886,.779),35),((.67,.88,1.56),3.8,(1,.808,.576),23),((1.15,-1.86,.18),1.43,(.68,.858,1),38)]:
    from mathutils import Vector
    l=b.data.lights.new("Fill",'SUN');l.color=color;l.energy=power;l.angle=math.radians(spread)
    o=b.data.objects.new("Fill",l);s.collection.objects.link(o)
    o.rotation_euler=(-Vector(az)).to_track_quat('-Z','Y').to_euler()
s.render.filepath=str(here/'wick-review.png')
b.ops.render.render(write_still=True)
