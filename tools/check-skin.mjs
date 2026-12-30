// Check long new edges at every pose, independent of UV seams and frame order.
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {rigAzra} from '../game/azra.mjs'
import {sample} from '../game/rescue.mjs'
const buf=readFileSync(new URL('../game/assets/azra-lite.glb',import.meta.url))
const n=buf.readUInt32LE(12), json=JSON.parse(buf.toString('utf8',20,20+n))
const {attributes,indices}=json.meshes[0].primitives[0]
function attr(id){
  const a=json.accessors[id], b=json.bufferViews[a.bufferView]
  const type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType]
  return new type(buf.buffer,buf.byteOffset+28+n+(b.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
}
const m=new T.BufferGeometry()
m.setAttribute('position',new T.BufferAttribute(attr(attributes.POSITION),3))
const idx=attr(indices),pos=m.attributes.position
const {skin,root,pose}=rigAzra(new T.Mesh(m,new T.MeshStandardMaterial()))
const a=new T.Vector3(),b=new T.Vector3()
const all=new Float32Array(pos.count*3)
const length=(v,i,j)=>Math.hypot(v[3*i]-v[3*j],v[3*i+1]-v[3*j+1],v[3*i+2]-v[3*j+2])
const base=Float32Array.from(idx,(i,k)=>length(pos.array,i,idx[k%3===2?k-2:k+1]))
let worst=0,detail
for(const p of [{x:0,y:0,spread:.85},{x:.75,y:-.6,spread:.25}]){
  for(let frame=0;frame<=48;frame++){
    const t=frame/12;pose(t,sample(t,p),p);root.updateMatrixWorld(true)
    for(let i=0;i<pos.count;i++)skin.applyBoneTransform(i,a.fromBufferAttribute(pos,i)).toArray(all,i*3)
    for(let k=0;k<idx.length;k++){
      const i=idx[k],j=idx[k%3===2?k-2:k+1]
      const increase=length(all,i,j)-base[k]
      if(!Number.isFinite(increase))throw Error('Non-finite skin')
      if(increase>worst){worst=increase;detail={frame,i,j,base:base[k],from:a.fromBufferAttribute(pos,i).toArray(),to:b.fromBufferAttribute(pos,j).toArray()}}
    }
  }
}
console.log(JSON.stringify({maxExtension:worst,detail}))
if(worst>.035)process.exitCode=1
