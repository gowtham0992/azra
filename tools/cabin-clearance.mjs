// node tools/cabin-clearance.mjs
// Run the real cabin portrait with a CPU-only renderer. The GLB geometry,
// skinning, joints and all shot transforms are identical to the game.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeCabin} from '../game/cabin.mjs'
import {makeWick} from '../game/wick.mjs'
import {makeAzra} from '../game/azra.mjs'

async function localGeometry(path) {
  assert.match(path,/^\/game\/assets\/(wick|cabin|azra(?:-lite)?)\.glb$/)
  const data=readFileSync(new URL('..'+path,import.meta.url))
  const end=20+data.readUInt32LE(12)
  const json=JSON.parse(data.toString('utf8',20,end))
  json.materials=json.materials.map(({name})=>({name}))
  delete json.images
  delete json.textures
  const desc=Buffer.from(JSON.stringify(json))
  assert.ok(desc.length<=end-20)
  data.fill(32,20,end)
  desc.copy(data,20)
  return this.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
}

const loader=GLTFLoader.prototype.loadAsync
let cabin,wick
try {
  GLTFLoader.prototype.loadAsync=localGeometry
  wick=await makeWick()
  const stage={wick,sky:new T.Texture(),scene:new T.Scene(),camera:new T.PerspectiveCamera(),
    renderer:{shadowMap:{},render(){}}}
  cabin=await makeCabin(stage,await makeAzra())
} finally {
  GLTFLoader.prototype.loadAsync=loader
}

const table=.65, {root,skin}=wick
const {position,skinIndex,skinWeight}=skin.geometry.attributes
// Assign each vertex to its dominant weight for separate min-Y diagnostics.
// Body includes the head. Every skinned vertex contributes to one minimum.
const regions=Array.from({length:position.count},(_,i)=>{
  let joint=0,weight=-1
  for(let k=0;k<4;k++){
    const w=skinWeight.getComponent(i,k)
    if(w>weight){joint=skinIndex.getComponent(i,k);weight=w}
  }
  return joint>=3?'wings':joint===2?'tail':'body'
})
const point=new T.Vector3()
let fail=false
function sweep(kind,duration,restUntil){
  const lows={body:Infinity,wings:Infinity,tail:Infinity},when={}
  let highestRest=-Infinity
  for(let frame=0;frame<=duration*24;frame++) {
    const time=frame/24
    cabin.portrait(kind,time,{interval:.42,stitches:kind==='reunion'?6:0})
    root.updateMatrixWorld(true)
    let body=Infinity
    for(let i=0;i<position.count;i++){
      const y=skin.getVertexPosition(i,point).applyMatrix4(skin.matrixWorld).y
      if(!Number.isFinite(y))throw Error('Invalid vertex '+i+' at '+time)
      const r=regions[i]
      if(y<lows[r]){lows[r]=y;when[r]=frame}
      if(r==='body'&&y<body)body=y
    }
    if(time<=restUntil)highestRest=Math.max(highestRest,body)
  }
  const minY=Math.min(...Object.values(lows))
  const clearance=Object.fromEntries(Object.entries(lows).map(([key,y])=>[key,+(y-table).toFixed(6)]))
  const ok=minY>=table-.0001&&highestRest<=table+.001&&lows.wings>table&&lows.tail>table
  console.log({kind,samples:duration*24+1,minY,clearance,lowestFrame:when,
    highestRestGap:highestRest-table,ok})
  if(!ok)fail=true
}
console.log({vertices:position.count,triangles:skin.geometry.index.count/3,table})
sweep('return',10,10)
sweep('sew',3,3)
sweep('reunion',10,3)
if(fail)process.exitCode=1
