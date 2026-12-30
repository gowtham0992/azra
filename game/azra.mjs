import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {expressions,performFace,glassEyes} from './face.mjs'
import {makeTails} from './tails.mjs'
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=(...v)=>new T.Vector3(...v)
const blend=(a,b,t)=>a+(b-a)*t

// Skeleton built in the normalized coordinates of the original 1 m tall study.
// Leave the upper skull rigid. Every joint spans a fabric seam or fold.
export async function makeAzra(){
  const source=await new GLTFLoader().loadAsync('/game/assets/azra-lite.glb')
  return rigAzra(source.scene)
}
export function rigAzra(object){
  let mesh
  object.updateMatrixWorld()
  object.traverse(o=>{if(o.isMesh)mesh=o})
  const geometry=mesh.geometry.applyMatrix4(mesh.matrixWorld)
  expressions(geometry)
  const mat=mesh.material
  glassEyes(mat)
  mat.envMapIntensity=.52
  const root=new T.Group(),skin=new T.SkinnedMesh(geometry,mat)
  const bones=[],j={}
  function joint(name,parent,x,y,z){
    const b=new T.Bone()
    b.name=name;b.userData.anchor=V(x,y,z)
    b.position.copy(b.userData.anchor)
    if(parent)b.position.sub(j[parent].userData.anchor)
    ;(j[parent]||skin).add(b)
    b.userData.index=bones.length;bones.push(b);j[name]=b
  }
  joint('hip',null,0,.475,-.005)
  joint('chest','hip',0,.54,0)
  joint('head','chest',0,.77,-.014)
  for(const s of [-1,1]){
    joint('arm'+s,'chest',s*.076,.665,0)
    joint('elbow'+s,'arm'+s,s*.173,.563,.009)
    joint('hand'+s,'elbow'+s,s*.217,.482,.022)
    joint('leg'+s,'hip',s*.061,.444,0)
    joint('knee'+s,'leg'+s,s*.086,.27,-.005)
    joint('boot'+s,'knee'+s,s*.097,.105,-.012)
  }
  const pos=geometry.attributes.position,ind=new Uint16Array(pos.count*4),w=new Float32Array(pos.count*4)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.abs(x),s=x<0?-1:1
    let b='hip',c='chest',v=smooth(.49,.6,y)
    if(y>.69 && z<-.055 || y>.71){
      b='chest';c='head'
      const neck=smooth(.74-.047*smooth(.02,.085,-z),.795,y)
      // A narrow band of empty space separates the collar and front jaw.
      // The mandible and the underside of both cheeks stay on the skull.
      const side=smooth(.025,.052,a)
      const face=smooth(.758+.014*side,.769+.025*side,y)
      v=blend(neck,face,smooth(.016,.044,z))
    }
    else if(y>.393&&a>.061+Math.max(.652-y,0)*.345+.185*Math.max(0,.592-y) && y<.703){
      if(y<.52){b='elbow'+s;c='hand'+s;v=1-smooth(.451,.507,y)}
      else if(y<.61){b='arm'+s;c='elbow'+s;v=1-smooth(.526,.589,y)}
      else{b='chest';c='arm'+s;v=smooth(.061,.091,a+.36*Math.max(0,.65-y))*(1-smooth(.657,.703,y))}
    }else if(y<.49){
      if(y>.365){c='leg'+s;v=1-smooth(.38,.483,y)}
      else if(y>.17){b='leg'+s;c='knee'+s;v=1-smooth(.199,.342,y)}
      else{b='knee'+s;c='boot'+s;v=1-smooth(.075,.153,y)}
    }
    ind[i*4]=j[b].userData.index;ind[i*4+1]=j[c].userData.index
    w[i*4]=1-v;w[i*4+1]=v
  }
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ind,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
  skin.bind(new T.Skeleton(bones));skin.frustumCulled=false
  skin.castShadow=skin.receiveShadow=true
  const tails=makeTails()
  j.head.add(tails.braid);j.chest.add(tails.scarf)
  tails.braid.position.set(-.048,.025,-.065)
  tails.scarf.position.set(-.018,.159,-.105)
  tails.scarf.rotation.z=-.18
  tails.braid.rotation.z=.17
  for(const g of [tails.braid,tails.scarf]){g.scale.setScalar(1/1.35);g.rotation.y=g===tails.braid?Math.PI-.19:Math.PI-.77}
  root.add(skin);root.scale.setScalar(1.35)
  function pose(t,state,p){
    performFace(skin,t,"rescue")
    root.position.fromArray(state.girl)
    root.position.x+=.22*(smooth(3.48,4,t)-(1-smooth(0,.36,t)))
    const falling=smooth(.54,1.95,t),flight=Math.sin(Math.PI*Math.min(1,t/1.94))
    const ready=smooth(0,.34,t),catching=state.caught?smooth(1.84,2.25,t):0
    const spring=state.caught?Math.exp(-Math.max(0,t-2)*4)*Math.sin((t-2)*10):0
    const hop=Math.sin(Math.PI*smooth(3.375,4,t)),land=smooth(3.6,4,t)
    const open=ready*(1-land),crouch=catching*(.31+.66*spring)*(1-land)
    root.rotation.y=.88-.39*falling+.54*catching-.64*land
    j.hip.position.y=.475-.026*crouch-.012*hop
    j.chest.rotation.set(.14+.16*flight+.29*crouch-.19*falling,.13*Math.sin(t*2),-.13*open-.11*hop)
    j.head.rotation.set(-.09+.47*falling-.6*catching+.32*land,-.12-.39*falling+.43*catching-.64*land,.15*Math.sin(t*3.2)-.13*land)
    for(const s of [-1,1]){
      const stride=s*(.60*flight+.31*falling*(1-catching)+.53*hop)
      j['leg'+s].rotation.set(-stride-.58*crouch,0,s*(.11*open+.07*flight))
      j['knee'+s].rotation.x=1.07*crouch+(.3-s*.18)*(flight+hop)+.15*open*(1-catching)
      j['boot'+s].rotation.x=-.49*crouch+.17*flight
      j['arm'+s].rotation.set(stride*.52-.36*open,.14*s,s*(-.48+1.08*open+.43*falling*open-.34*catching*open+.24*s*flight))
      j['elbow'+s].rotation.set(-.45+.29*open,.06*s,s*(.12+.11*flight))
      j['hand'+s].rotation.z=s*open*-.19
    }
    tails.pose(t,.35+.55*open,blend(1.2-2.1*t,Math.cos((t-2)*3)*-2,catching))
  }
  // An eight-second acting test. She wakes, recognizes the ticking and
  // inclines her ear toward the shell. The torso settles before the smile.
  function listen(t){
    const d=smooth(.52,1.85,t)-smooth(3.8,5.66,t)
    const answer=smooth(5.6,6.12,t)
    const alert=smooth(1.28,1.56,t)-smooth(2.12,3.8,t)
    pose(0,{girl:[-2,1.8,0]},null)
    root.rotation.y=.27
    j.chest.rotation.set(.175+.17*d-.15*alert-.12*answer,.08*d,-.093*d)
    j.head.rotation.set(.17-.41*smooth(.4,1.08,t)-.11*alert+.23*d+.096*Math.sin(7*t)*answer*Math.exp(-Math.max(0,t-6)), -.41+.58*smooth(1.31,1.97,t)-.36*smooth(4.05,4.49,t),.036-.28*d+.11*answer)
    j['arm1'].rotation.z=-.26+.21*d
    j['elbow1'].rotation.x=-.66-.73*d
    j['arm-1'].rotation.z=.38-.21*d
    j['elbow-1'].rotation.x=-.61-.18*answer
    performFace(skin,t,"listen")
    tails.pose(t,.55+.33*alert,.2*d)
  }
  // Two steps to the break. Solve each ankle against a fixed sole while
  // the hip moves. Rotation order matters because the body tips at the waist.
  function walk(time){
    const phase=smooth(3.55,4.15,time)-smooth(6.2,6.86,time)
    const walk=t=>smooth(4.13,5.14,t)+smooth(5.14,6.15,t)
    const stride=walk(time), travel=.54, dx=(stride-2)*travel*.5
    root.position.x+=dx
    root.rotation.y+=phase*(1.57-root.rotation.y)
    j.head.rotation.y-=.77*phase
    if(phase<.001)return
    const cycle=(time-4.13)*Math.PI/1.01
    const sink=(.025+.008*Math.cos(2*cycle))*phase
    j.hip.position.y-=sink
    for(const side of [-1,1]){
      const u=side===1?smooth(4.13,5.14,time):smooth(5.14,6.15,time)
      const lift=Math.sin(Math.PI*u)
      const z=(u*travel-travel-dx)/1.35
      const y=.339-sink-.053*lift
      const dist=Math.min(.339,Math.hypot(y,z))
      const knee=Math.acos(T.MathUtils.clamp((dist*dist-.174**2-.165**2)/(2*.174*.165),-1,1))
      const thigh=-Math.atan2(z,y)-Math.atan2(.165*Math.sin(knee),.174+.165*Math.cos(knee))
      j['leg'+side].rotation.x=thigh
      j['knee'+side].rotation.x=knee
      j['boot'+side].rotation.x=-(thigh+knee)+.14*lift
      j['arm'+side].rotation.x+=side*.32*phase*Math.sin(cycle)
    }
  }
  return {root,pose,listen,walk,joints:j,skin,tails}
}
