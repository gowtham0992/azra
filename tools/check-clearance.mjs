// Run with node tools/check-clearance.mjs. This loads the actual GLBs and
// drives chapter.frame in CPU-only mode. The only replacements for the
// browser are local GLB loading (without textures) and stage rendering.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {chapter,initial} from '../game/chapter.mjs'
import {makeBridge} from '../game/bridge.mjs'
import {makeWick} from '../game/wick.mjs'
import {makeAzra} from '../game/azra.mjs'
import {targets} from '../game/flight.mjs'
import {evaluate} from '../game/rescue.mjs'

// Preserve the GLB's binary positions, indices and hierarchy exactly.
// Replacing the material descriptions avoids image decoding in Node.
async function localGeometry(path) {
  assert.match(path,/^\/game\/assets\/(wick|instrument|azra(?:-lite)?)\.glb$/)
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

const scene=new T.Scene(), bridge=makeBridge()
const loader=GLTFLoader.prototype.loadAsync
let cut,wick,azra
try {
  GLTFLoader.prototype.loadAsync=localGeometry
  wick=await makeWick()
  azra=await makeAzra()
  scene.add(wick.root,bridge.root,azra.root)
  cut=await chapter({
    wick,bridge,scene,camera:new T.PerspectiveCamera(),rim:new T.PointLight(),
    sun:new T.Mesh(),halo:new T.Sprite(),
    perform(t,state,{spread}){
      bridge.pose(t)
      wick.root.position.fromArray(state.bird)
      wick.root.rotation.z=state.bank
      wick.pose(state.flap,spread,t)
    },
    draw(){}
  },azra)
} finally {
  GLTFLoader.prototype.loadAsync=loader
}
const collapse=scene.getObjectByName('Breakaway ferry leaves')
assert.ok(collapse,'Chapter II must contain the moving leaves')
const deckLeaves=collapse.children.filter(o=>o.isGroup).map(group=>group.children[0])
assert.equal(deckLeaves.length,2)
const {skin}=wick, geo=skin.geometry
const count=geo.attributes.position.count, index=geo.index.array
assert.equal(index.length/3,36900,'Review the changed Wick asset and update the fixture')
console.log('Wick:',count,'vertices,',index.length/3,'triangles')
const v=(...a)=>new T.Vector3(...a)
// Conservative envelopes from the two deck noses, treads, brass strips
// and underside girders in bridge.mjs. The moving boxes live in the local
// coordinates of each leaf and rotate with its hinge. Debris, torn cable,
// lights and the saddle are outside this skin-vs-platform test.
const decks=[
  new T.Box3(v(-5.54,1.417,-.593),v(-2,1.805,.593)),
  new T.Box3(v(2,1.417,-.593),v(5.54,1.805,.593))
]
const localBox=new T.Box3(v(-1.023,-.119,-.418),v(1.023,.096,.418))
const labels=['left deck','right deck','left leaf','right leaf']
const points=Array.from({length:count},()=>v())
const working=points.map(()=>v()),bounds=new T.Box3()
const triangle=new T.Triangle(), transform=new T.Matrix4()
let poses=0,failures=0

// Track a conservative signed gap along the most separated box axis.
function gap(a,b){
  return Math.max(a.min.x-b.max.x,b.min.x-a.max.x,
    a.min.y-b.max.y,b.min.y-a.max.y,a.min.z-b.max.z,b.min.z-a.max.z)
}

function inspect(tag,first,last,render){
  let closest=Infinity
  const hits=[]
  for(let frame=first;frame<=last;frame++) {
    render(frame)
    poses++
    wick.root.updateMatrixWorld(true)
    collapse.updateMatrixWorld(true)
    bounds.makeEmpty()
    for(let k=0;k<count;k++){
      skin.getVertexPosition(k,points[k]).applyMatrix4(skin.matrixWorld)
      bounds.expandByPoint(points[k])
    }
    assert.ok(bounds.min.toArray().concat(bounds.max.toArray()).every(Number.isFinite),
      'Non-finite Wick pose in '+tag+' at '+frame)
    for(let j=0;j<4;j++){
      if(j>=2&&!collapse.visible)continue
      const box=decks[j]||localBox
      const envelope=bounds.clone()
      if(j>=2) {
        transform.copy(deckLeaves[j-2].matrixWorld).invert()
        envelope.applyMatrix4(transform)
      }
      const margin=gap(envelope,box)
      if(margin>0){closest=Math.min(closest,margin);continue}

      // Check all the deformed triangles when the envelopes overlap.
      // A vertex-only test misses edges that straddle a platform corner.
      const vs=j<2?points:working
      if(j>=2)for(let k=0;k<count;k++)vs[k].copy(points[k]).applyMatrix4(transform)
      let worst=0,min=Infinity
      for(let k=0;k<count;k++){
        const p=vs[k]
        const dist=Math.max(box.min.x-p.x,p.x-box.max.x,box.min.y-p.y,
          p.y-box.max.y,box.min.z-p.z,p.z-box.max.z)
        if(dist<min){min=dist;worst=k}
      }
      closest=Math.min(closest,min)
      let hit=min<=0
      for(let k=0;!hit&&k<index.length;k+=3) {
        triangle.a=vs[index[k]]
        triangle.b=vs[index[k+1]]
        triangle.c=vs[index[k+2]]
        hit=box.intersectsTriangle(triangle)
      }
      if(!hit)continue
      failures++
      hits.push({frame,obstacle:labels[j],penetration:+Math.max(0,-min).toFixed(5),
        world:points[worst].toArray().map(x=>+x.toFixed(3)),
        restX:+geo.attributes.position.getX(worst).toFixed(3)})
    }
  }
  console.log(tag, last-first+1,'poses, nearest sampled gap',closest.toFixed(5),
    'hits',hits.length)
  if(hits.length)console.log('First / deepest / last',hits[0],
    hits.reduce((a,b)=>a.penetration>b.penetration?a:b),hits.at(-1))
}

const p=initial()
p.wind=74
p.pin={x:-.94,y:1.33}
p.keys=targets
p.mirror=66
cut.smooth(true)
inspect('I • opening',0,48,f=>cut.frame(0,'play',2.25+f/12,p,0,false))
for(const [x,y,spread] of [[0,0,.85],[0,0,1],[0,0,.55],[.75,-.6,.25],
  [.2,0,.9],[-.13,.33,.85],[-.2,-.3,.8],[0,-.53,.65]]){
  p.catch={x,y,spread}
  const pass=evaluate(p.catch).caught
  const tag='II • '+[x,y,spread]+' '+(pass?'caught':'miss')
  // This also includes editor poses after the end of a missed take.
  inspect(tag,0,96,f=>cut.frame(1,'edit',0,p,f/24,false))
  if(pass)inspect(tag+' dismount at 96 Hz',288,384,
    f=>cut.frame(1,'play',1.25+f/(96*.78),p,0,false))
}
inspect('III • departure at 96 Hz',0,112,f=>cut.frame(2,'play',1.35+f/96,p,0,false))
inspect('III • to star',0,126,f=>cut.frame(2,'play',1.35+f/12,p,0,false))

console.log({poses,failures})
if(failures)process.exitCode=1
