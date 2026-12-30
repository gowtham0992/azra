"""Check a clearance envelope, per-material primitive count and PBR attributes in the exported GLB."""
import struct,json
from pathlib import Path
with open(Path(__file__).resolve().parents[1]/'game/assets/studio.glb','rb') as f:
    f.seek(12)
    n,_=struct.unpack('<II',f.read(8));doc=json.loads(f.read(n));f.read(8);buf=f.read()
assert len(doc['meshes'])<=60
triangles=0
for m in doc['meshes']:
    assert len(m['primitives'])==1
    p=m['primitives'][0]
    triangles+=doc['accessors'][p['indices']]['count']//3
    assert 'COLOR_0' in p['attributes']
    a=doc['accessors'][p['attributes']['POSITION']]
    b=doc['bufferViews'][a['bufferView']]
    start=b.get('byteOffset',0)+a.get('byteOffset',0)
    step=b.get('byteStride',12)
    pts=[struct.unpack_from('<fff',buf,start+i*step) for i in range(a['count'])]
    intrusions=[p for p in pts if -6.299 < p[0] < 6.299 and -5<=p[2]<=3.5 and -3.54 < p[1] < 5.0]
    print(m['name'],len(intrusions),intrusions[:1])
    assert not intrusions
print(triangles, "triangles")
assert triangles<100000
