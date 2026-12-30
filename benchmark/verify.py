"""Read-only validation of the saved benchmark file."""
from pathlib import Path
import bpy as b, json
from math import radians
folder=Path(__file__).resolve().parent
assert Path(b.data.filepath).resolve() == (folder / 'ember.blend')
track=b.data.materials['11 • remnant'].node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
scene=b.context.scene
assert scene.render.engine == "CYCLES"
v=[]
for frame in [1,6,10,14,23,37,42,73]:
    scene.frame_set(frame)
    v.append(int(track.default_value))
assert v==[1,16,3,8,1,1,16,1],v
axis=b.data.objects["Loupe • rotation axis"]
assert abs(axis.rotation_euler.y-radians(-43))<.001
assert b.data.objects["Optical glass"].parent.parent == axis
metrics=json.loads((folder/'ember.json').read_text())
im=b.data.images.load(str(folder/'ember.png'))
assert list(im.size)==metrics['resolution']
assert metrics['objects']==len(scene.objects)
assert scene.camera.data.dof.use_dof
assert all(data.packed_file or not data.filepath for data in b.data.images if data!=im)
print('Verified actuator, emission keyframes',v,'camera, object count and',list(im.size),'PNG.')
