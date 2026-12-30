import {makeFleet} from './fleet.mjs'
import {makeCollapse} from './collapse.mjs'
// Measurements are stage units, Y up. The pin and flight keys are actual
// scene objects; screen controls only project their physical position.
import {makeSolar} from './solar.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {flight,targets,judgeFlight} from './flight.mjs'
import {sample,evaluate} from './rescue.mjs'
const vec=(...v)=>new T.Vector3(...v),clamp=x=>Math.min(1,Math.max(0,x))
const S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),mix=T.MathUtils.lerp
const tick=t=>Math.floor(t*12+.0001)/12
export const socket={x:-.94,y:1.33,z:.7}
export const initial=()=>({wind:0,mirror:15,pin:{x:.95,y:.49},catch:{x:.75,y:-.6,spread:.25},keys:[{x:.74,y:.32},{x:.6,y:2.12}]})
export const seated=p=>Math.hypot(p.x-socket.x,p.y-socket.y)<.145
export const labels=['The loose pin','The broken span','The last exposure']
export const wound=p=>Math.abs((p.wind??0)-74)<=5
export const aligned=p=>Math.abs((p.mirror??15)-66)<=4
export const valid=(i,p)=>[seated(p.pin)&&wound(p),evaluate(p.catch).caught,aligned(p)&&judgeFlight(p.keys).lit][i]

export async function chapter(stage,azra){
  const {scene,camera,wick,rim,halo,sun,bridge}=stage
  let smoothFlight=true
  const fleet=makeFleet(),collapse=makeCollapse()
  scene.add(fleet.root,collapse.root)
  const solar=makeSolar(scene,sun,halo)
  const instrument=(await new GLTFLoader().loadAsync('/game/assets/instrument.glb')).scene
  const hinge=instrument.getObjectByName('Hinge'),dial=instrument.getObjectByName('Dial')
  let heart
  instrument.traverse(o=>{
    if(o.isMesh){
      if(o.material.name==='Heart')heart=o.material
      if(o.material.transparent){o.material.depthWrite=false;o.material.forceSinglePass=true}
      else o.castShadow=o.receiveShadow=true
    }
  })
  const pin=new T.Group(),mount=new T.Group()
  function part(group,geometry,finish,x,y,z){
    const mesh=new T.Mesh(geometry,finish)
    mesh.position.set(x,y,z);group.add(mesh);return mesh
  }
  const gold=new T.MeshStandardMaterial({color:0xf7b75c,roughness:.34,metalness:.65})
  const charcoal=new T.MeshStandardMaterial({color:0x122c39,roughness:.45,metalness:.34})
  const lit=new T.MeshBasicMaterial({color:0xffbe55,toneMapped:false})
  const disk=(parent,r,d,z,m)=>{const o=part(parent,new T.CylinderGeometry(r,r,d,40),m,0,0,z);o.rotation.x=Math.PI/2;return o}
  disk(pin,.048,.39,-.14,gold);disk(pin,.124,.09,.02,gold);disk(pin,.091,.026,.072,charcoal)
  part(pin,new T.TorusGeometry(.053,.009,6,24),lit,0,0,.09)
  part(pin,new T.BoxGeometry(.122,.016,.01),gold,0,0,.091).rotation.z=.52
  mount.position.set(socket.x,socket.y,socket.z-.05)
  disk(mount,.145,.12,-.06,charcoal)
  part(mount,new T.TorusGeometry(.134,.015,8,36),lit,0,0,.02)
  const beacon=part(mount,new T.TorusGeometry(.196,.013,8,48),lit.clone(),0,0,.265)
  const column=part(mount,new T.CylinderGeometry(.067,.108,4.51,20),charcoal,.61,-2.25,-.53)
  for(let i=0;i<10;i++)part(mount,new T.CylinderGeometry(.125,.125,.04,20),gold,.61,-i*.46,-.53)
  instrument.position.set(socket.x+.521*1.14,socket.y,socket.z-.28)
  instrument.scale.setScalar(1.14)
  scene.add(instrument,mount,pin)
  // A fixed brass star indicates north. A separate lacquered hand turns
  // with the spring. In the third act the same lid becomes a heliograph.
  const needle=new T.Group()
  instrument.add(needle)
  part(needle,new T.ConeGeometry(.047,.345,8),lit,0,.178,.235)
  const north=part(instrument,new T.OctahedronGeometry(.055),lit,0,.515,.204)
  north.scale.y=1.64
  const beam=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffcb67,blending:T.AdditiveBlending,transparent:true,opacity:.98,depthTest:false,depthWrite:false}))
  beam.renderOrder=3
  const spark=part(scene,new T.OctahedronGeometry(.084),lit,0,0,0)
  scene.add(beam)
  const loops=targets.map((target,i)=>{
    const group=new T.Group()
    const finish=lit.clone()
    part(group,new T.TorusGeometry(i?.28:.34,.014,8,48),finish,0,0,0)
    for(let n=0;n<8;n++){
      const a=Math.PI*n/4
      part(group,new T.BoxGeometry(.026,.073,.03),finish,Math.sin(a)*(i?.35:.41),Math.cos(a)*(i?.35:.41),0).rotation.z=-a
    }
    group.position.set(target.x,target.y,target.z);scene.add(group)
    return {group,finish}
  })
  const curve=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffd892,dashSize:.07,gapSize:.05,transparent:true,opacity:.77}))
  scene.add(curve)
  let key=''
  function route(i,p){
    const revision=JSON.stringify([i,p])
    if(key===revision)return
    key=revision;curve.geometry.dispose()
    curve.geometry=new T.BufferGeometry().setFromPoints(Array.from({length:97},(_,k)=>{
      if(i===0)return vec(p.pin.x,p.pin.y,1.21).lerp(vec(socket.x,socket.y,1.21),k/96)
      return vec(...(i===1?sample(k/24,p.catch):flight(k/96,p.keys)).bird)
    }));curve.computeLineDistances()
  }
  function frame(i,mode,age,p,scrub,auto){
    const edit=mode==='edit',inbound=mode==='in',playing=mode==='play'
    collapse.root.visible=i!==0
    const pass=valid(i,p)
    // Hold the edge of the set on screen during the turn, even in a replay.
    const wide=mode==='miss'?S(age,0,1.15):edit?1:auto?(inbound?S(age,[7.2,3.4,4.3][i],[10.6,6.6,7.45][i]):1-S(age,0,1.25)):inbound?S(age,[7.2,3.4,4.3][i],[10.6,6.6,7.45][i]):playing?1-S(age,0,1.25):0
    let pos=vec(),at=vec(),state,clock=0,spread=.25,resume=playing?age:0
    const ratio=Math.max(1,1.43/camera.aspect)
    const showEditor=edit&&!auto
    instrument.visible=mount.visible=pin.visible=i===0||i===2
    mount.position.set(socket.x,i===0?socket.y:-1.02,socket.z-.05)
    mount.scale.setScalar(i===0?1:.62)
    instrument.position.set(socket.x+.521*(i===0?1.14:.7),mount.position.y,socket.z-.28)
    instrument.scale.setScalar(i===0?1.14:.7)
    column.scale.y=i===0?1:.71
    column.position.y=i===0?-2.25:-1.57
    needle.visible=north.visible=i===0&&seated(p.pin)
    needle.rotation.z=(74-p.wind)*.063
    beacon.visible=false
    beam.visible=spark.visible=i===2&&(edit||inbound||playing&&age<2)
    if(i===2){
      pin.position.set(socket.x,mount.position.y,.625)
      pin.scale.setScalar(.64)
      hinge.rotation.y=-1.77-(p.mirror-66)*.012
      dial.rotation.z=(p.mirror-66)*.04
      instrument.updateMatrixWorld()
      const origin=hinge.localToWorld(vec(.52,0,.035))
      spark.position.set(-1.52+(66-p.mirror)*.068,2.42,-4.03)
      if(aligned(p))spark.position.x=-1.52
      beam.geometry.dispose()
      beam.geometry=new T.BufferGeometry().setFromPoints([vec(-.57,-1,.56),origin,spark.position])
      beam.material.color.setHex(aligned(p)?0x74ffda:0xffb443)
    }else pin.scale.setScalar(1)
    curve.visible=showEditor&&(i===0?!seated(p.pin):i===1||aligned(p))
    if(showEditor)route(i,p)
    const judge=judgeFlight(p.keys)
    loops.forEach(({group,finish},k)=>{
      group.visible=aligned(p)&&i===2&&(edit||inbound||playing&&age<7)
      finish.color.setHex(judge.passed[k]?0x83fcdc:0xffc260)
    })
    const relight=i===2&&pass&&playing?S(age,11.7,16.5):0
    sun.scale.setScalar(.77+.065*Math.sin(age*2.6)+.72*relight)
    rim.intensity=28+145*relight
    halo.scale.setScalar(5.6+7*relight)
    wick.root.scale.setScalar(1)
    wick.root.rotation.y=0
    if(i===0){
      const intro=mode==='cover'?6.58:inbound?Math.min(age,7.2):7.2
      const open=pass?S(resume,1.3,3.2):0
      clock=tick(intro+resume)
      const rise=S(resume,2.2,5.4)
      const listen=tick(Math.min(intro,mode==='cover'?7.2:5.59)+2.32*rise)
      azra.listen(listen)
      if(inbound)azra.walk(tick(intro))
      state={girl:[-2.22,1.8,0],bird:[-.34-1.05*rise,1.18+rise*1.53+.04*rise*Math.sin(6*clock),.49+rise*.24],bank:-.23*rise,flap:.44*Math.sin(13*clock)*rise}
      wick.root.scale.setScalar(.22+.285*rise);spread=rise
      wick.root.visible=rise>.02
      wick.root.rotation.y=-.98*rise
      if(rise>0){
        azra.joints.head.rotation.y+=rise*.79
        azra.joints.head.rotation.x+=rise*.46
        azra.joints['arm1'].rotation.z+=rise*1.23
        azra.joints['elbow1'].rotation.x+=rise*.27
      }
      const attach=pass?S(resume,0,.65):0
      beacon.visible=edit&&!seated(p.pin);beacon.scale.setScalar(1.08+.13*Math.sin(age*6))
      pin.position.set(mix(p.pin.x,socket.x,attach),mix(p.pin.y,socket.y,attach),.82-.17*attach)
      pin.rotation.z=attach*Math.PI*2
      hinge.rotation.y=-.76-open*1.33-(seated(p.pin)?.36:0)
      dial.rotation.z=needle.rotation.z+open*6.28
      if(heart)heart.emissiveIntensity=1.5+open*4+Math.cos(clock*6.28)
      const pull=S(intro,3.25,6.3)
      pos.set(-2.14+.15*S(intro,0,4)+.96*pull,2.99-.76*pull,1.12+4.02*pull)
      at.set(-2.205+1.26*pull,2.885-.87*pull,0)
      if(inbound){const xShift=-.54*(1-S(intro,4.13,6.15));pos.x+=xShift;at.x+=xShift}
      if(!inbound){
        pos.set(.32-1.8*rise,2.37+.68*rise,3.97-.84*rise)
        at.set(-.65-.92*rise,1.65+.86*rise,.37)
      }
    }else if(i===1){
      wick.root.visible=true
      const t=inbound?1.65*S(age,0,3.3):edit?scrub:mode==='miss'?2.58:0
      const raw=playing?Math.min(pass?4:2.58,Math.max(0,(age-1.25)*.78)):t
      clock=smoothFlight?raw:tick(raw)
      state=sample(clock,p.catch)
      if(state.caught){
        wick.root.rotation.y=1.42*S(clock,2.45,3.01)
        state.bird[0]-=.13*S(clock,3.375,3.73)
      }
      const tuck=state.caught?S(clock,3.27,3.77):0
      state.bird[2]+=.59*tuck
      state.flap+=.52*tuck
      spread=p.catch.spread*(1-.63*tuck)
      azra.pose(clock,state,p.catch)
      const g=sample(raw,p.catch).girl
      pos.set(g[0]*.75+.17,Math.max(.22,g[1]+1.41),4.57)
      at.set(g[0]*.93,Math.max(-1.12,g[1]+.48),0)
    }else{
      const blocked=judge.passed[0]?2/3:1/3
      const u=playing?Math.min(pass?1:blocked,clamp((age-1.35)/10.5)):edit?scrub/4:mode==='miss'?blocked:0
      clock=smoothFlight?u*10.5:tick(u*10.5)
      state={...flight(clock/10.5,p.keys),girl:[2.22,1.8,0]}
      const retreat=playing?S(age,10.9,15.4):0
      wick.root.visible=retreat<1
      wick.root.scale.setScalar((1-.68*S(u,.6,1))*(1-retreat*.94))
      spread=1
      azra.pose(4,{...state,caught:true},p.catch)
      wick.root.rotation.y=-1.11-1.78*S(u,.09,.5)
      azra.root.rotation.y=-.56
      azra.joints.head.rotation.y=-.35+.23*relight
      azra.joints.head.rotation.x=-.15*relight+.17*Math.sin(3.14*u)
      const last=tick(resume)
      if(playing){
        const signal=S(last,23.4,25.5),answer=S(last,27.68,28.32)
        const tilt=S(last,18,22)-.8*signal
        azra.joints.head.rotation.y+=.41*signal+.28*answer
        azra.joints.head.rotation.z+=.18*tilt+.15*answer
        azra.joints.head.rotation.x+=.18*tilt-.12*answer
        azra.joints.chest.rotation.y=.11*Math.sin(last*.86)
        azra.joints.chest.rotation.x=.04*Math.sin(last*2.12)
        const lift=S(last,22,25.61)-S(last,26.75,28.95)
        const tap=Math.max(0,1-Math.abs(last-26.16)*10,1-Math.abs(last-26.57)*10)
        azra.joints['arm-1'].rotation.x=-1.14*lift+.11*tap
        azra.joints['elbow-1'].rotation.x=-.37-.93*lift+.14*tap
        const expr=azra.skin.morphTargetInfluences
        expr[0]=expr[1]=Math.max(0,1-Math.abs(last-19.75)*7,1-Math.abs(last-25.25)*7,1-Math.abs(last-27.75)*7)
        expr[2]=.52+.48*signal;expr[3]=.2+answer*.7
        expr[5]=.25+.74*answer
        azra.skin.material.userData.gaze.value.set(expr[0],expr[1],-.41+.55*answer,.42-.84*tilt)
        azra.tails.pose(last,.4+.5*Math.cos(.42*last),.1)
      }
      const trace=flight(u,p.keys).bird
      const see=playing?S(age,16,22.5):0
      pos.set(mix(trace[0]*.66,1.89,see),mix(Math.max(trace[1]+1.21,2.21),3.08,see),mix(4.6,1.57,see))
      at.set(mix(trace[0]*.92,2.19,see),mix(trace[1],2.91,see),mix(trace[2],0,see))
      if(inbound){pos.set(1.6,3.82,4.2);at.set(2.1,2.62,0)}
    }
    stage.perform(clock,state,{spread},wide)
    const beatTime=edit||mode==='cover'?clock:inbound?Math.min(age,[7.2,3.4,4.3][i]):age
    const beat=Math.max(Math.pow(Math.max(0,Math.cos((beatTime-.073)*6.283)),12),.58*Math.pow(Math.max(0,Math.cos((beatTime-.36)*6.283)),15))
    const power=i===0?1-.88*S(inbound?age:9,2.8,6.7):.12+.88*relight
    const pulse=power*(.67+.33*beat)
    solar(beatTime,relight,wide)
    sun.material.uniforms.fade.value=.47+.39*power+.14*pulse
    rim.intensity=(17+18*beat)*power+75*relight
    sun.scale.setScalar(.66+.23*pulse+.5*relight)
    halo.material.opacity=.21+.35*pulse+.35*relight
    collapse.pose(i===1?clock:4)
    fleet.pose(tick(beatTime),power)
    bridge.light.color.setScalar(.07+.9*power)
    wick.heart.emissiveIntensity=.4+2.45*beat
    if(mode==='cover'){pos.set(-1.79,2.94,1.8);at.set(-2.16,2.63,0)}
    pos.z*=Math.min(1.32,ratio)
    const zoom=auto?0:edit?S(age,0,1.7):playing?1-S(age,0,.71):0
    const depth=21-zoom*[9.5,5,7.4][i]
    const bench=vec(0,4,depth*Math.max(1,1.38/camera.aspect))
    const aim=vec(0,-.35+zoom*[.86,0,1.18][i],0)
    camera.position.copy(pos).lerp(bench,wide);at.lerp(aim,wide)
    camera.lookAt(at);camera.updateMatrixWorld()
    stage.draw()
  }
  return {frame,smooth(value){smoothFlight=value}}
}
