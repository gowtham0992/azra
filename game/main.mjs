import * as T from 'three'
import {makeStage} from './stage.mjs'
import {sample,evaluate} from './rescue.mjs'
import {makeAzra} from './azra.mjs'

const el=id=>document.getElementById(id)
const q=new URLSearchParams(location.search)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const dflt={x:.75,y:-.6,spread:.25}
let p={...dflt},undo=[],drag=null,mode='intro',age=0,t=0,out=0
let lens=el('lens'),pin=el('pin'),dock=el('dock'),run=el('run'),skip=el('skip'),bar=el('timeline')
let stage,azra
try{
  ;[stage,azra]=await Promise.all([makeStage(lens),makeAzra()])
}catch(e){el('load').textContent='Scene failed to load · '+e.message;throw e}
const {camera,scene}=stage
scene.add(azra.root)
const screen=new T.Vector3(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),0)
const path=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffce78,dashSize:.065,gapSize:.055,transparent:true,opacity:.74}))
scene.add(path)
const coord=(x,y)=>{ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);return ray.ray.intersectPlane(plane,new T.Vector3())}
function refresh(){
  const e=evaluate(p)
  el('spread').value=Math.round(p.spread*100);el('undo').disabled=!undo.length
  path.geometry.dispose()
  path.geometry=new T.BufferGeometry().setFromPoints(Array.from({length:81},(_,i)=>new T.Vector3(...sample(i/20,p).bird)))
  path.computeLineDistances()
  el('caption').textContent=e.caught?'The wings will hold.':'Give her the next frame.'
  el('hint').textContent=e.caught?'Play the take to carry her across.':'Drag Wick under her boots. Open his wings.'
}
function change(next){
  mode=next;age=0
  const editing=mode==='edit',completed=mode==='done'
  dock.hidden=!(editing||completed);pin.hidden=!editing;path.visible=editing
  skip.hidden=!(mode==='intro'||mode==='play')
  skip.textContent=mode==='intro'?'Skip to bench →':'Back to bench'
  for(const c of [el('undo'),el('spread').parentElement,el('scrub')]) c.hidden=!editing
  run.textContent=completed?'▶   Replay':'▶   Play take'
  if(editing){t=2;out=1;refresh()}
  if(completed){el('caption').textContent='Safe on the other side.';el('hint').textContent='Your take · 96 frames. Press E to edit again.'}
}
function seek(frame){
  if(mode!=='edit')return
  t=clamp(Math.round(frame)/24,0,4)
  pin.hidden=Math.abs(t-2)>.01
  if(pin.hidden)el('hint').textContent='Scrubbing · Return to frame 48 to pose Wick.'
  else refresh()
}
function record(){undo.push({...p});if(undo.length>60)undo.shift()}
function back(){if(undo.length){p=undo.pop();seek(48)}}
function play(){if(mode==='intro'||mode==='play')change('edit');else{change('play');t=0}}
function start(e){
  if(mode!=='edit'||pin.hidden||drag!==null)return
  const a=coord(e.clientX,e.clientY)
  if(!a||e.target===lens&&Math.hypot(a.x-p.x*1.25,a.y-p.y*1.05)>.92)return
  e.preventDefault();record();drag={x:a.x-p.x*1.25,y:a.y-p.y*1.05,id:e.pointerId}
  e.target.setPointerCapture(e.pointerId)
}
for(const target of [pin,lens]){
  target.addEventListener('pointerdown',start)
  target.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const a=coord(e.clientX,e.clientY);if(!a)return
    p.x=clamp((a.x-drag.x)/1.25,-1,1);p.y=clamp((a.y-drag.y)/1.05,-1,1)
    refresh()
  })
  target.onlostpointercapture=()=>{drag=null}
}
el('spread').onpointerdown=record
el('spread').oninput=e=>{p.spread=e.target.valueAsNumber/100;seek(48)}
el('undo').onclick=back;bar.oninput=e=>seek(e.target.valueAsNumber)
run.onclick=skip.onclick=play
addEventListener('keydown',e=>{
  if(e.key==='Escape'||e.key.toLowerCase()==='e'){change('edit');return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)play();return}
  if(mode!=='edit')return
  if(e.key==='z')back()
  if(e.key===','||e.key==='.')seek(t*24+(e.key===','?-1:1))
  if(e.target.tagName==='INPUT')return
  const v={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]}[e.key]
  if(v){record();p.x=clamp(p.x+v[0],-1,1);p.y=clamp(p.y+v[1],-1,1);seek(48)}
})
const near=new T.Vector3(),focus=new T.Vector3(),wide=new T.Vector3(0,4,21)
let last,elapsed=0
function update(now){
  const dt=last===undefined?0:Math.min(.15,(now-last)/1000);last=now
  age+=dt;elapsed+=dt
  if(mode==='study'){
    const s=q.has("still")?Number(q.get("still")):Math.floor((age%8)*12)/12
    azra.listen(s)
    camera.position.set(-2.14+.18*ease((age%8)/8),2.99,1.12*Math.max(1,.93/camera.aspect))
    camera.lookAt(-2.205,2.885,0)
    stage.draw()
    el('load').hidden=true
    if(q.has('still')){stage.renderer.setAnimationLoop(null)}
    return
  }
  if(mode==='intro'){
    t=Math.min(age*.73,1.65)
    out=ease((age-2.55)/2.8)
    if(age>5.4)change('edit')
  }else if(mode==='play'){
    out=1-ease(age/1.25)
    t=clamp((age-1.25)*.78,0,4)
    if(!evaluate(p).caught&&t>2.58){t=2.58;out=ease((age-4.85)/1.1)
      if(age>=6){change('edit');el('caption').textContent=evaluate(p).hint}}
    else if(t===4&&age>6.7)change('done')
  }
  const ft=Math.floor(t*12+.0001)/12,s=sample(ft,p),cam=sample(t,p)
  stage.perform(ft,s,p,out)
  azra.pose(ft,s,p)
  const correction=Math.max(1,1.53/camera.aspect)
  const shift=mode==='intro'?ease(age/2):1
  near.set(cam.girl[0]*.66+.32-.6*(1-shift),Math.max(.05,cam.girl[1]+.81+.31*(1-shift)),(.77+4.83*shift)*correction)
  focus.set(cam.girl[0]*.86-.44*(1-shift),Math.max(-1.12,cam.girl[1]+.57+.52*(1-shift)),0)
  wide.z=(21-(mode==='edit'?5*ease(age/1.6):mode==='play'?5*(1-ease(age/.8)):0))*correction
  camera.position.copy(near).lerp(wide,out)
  focus.lerp(new T.Vector3(0,-.35,0),out)
  camera.lookAt(focus);camera.updateMatrixWorld()
  if(mode==='edit'){
    screen.set(p.x*1.25,p.y*1.05,0).project(camera)
    pin.style.left=(1+screen.x)*50+'%';pin.style.top=(1-screen.y)*50+'%'
    bar.value=Math.round(t*24);el('frame').textContent=String(Math.round(t*24)).padStart(2,'0')
  }
  stage.draw()
  if(el('load').hidden===false)el('load').hidden=true
}
change(q.has('study')?'study':reduced||q.has('bench')?'edit':'intro')
if(mode==='study')document.querySelector('header').hidden=true
if(q.has('render')&&mode==='study'){
  const status=document.createElement('output')
  document.body.append(status)
  status.style='position:fixed;right:2rem;bottom:2rem'
  stage.renderer.setPixelRatio(1);stage.renderer.setSize(1440,900,false)
  camera.aspect=1.6;camera.updateProjectionMatrix()
  for(let i=0;i<192;i++){
    age=i/24;update(0)
    const body=await new Promise(done=>lens.toBlob(done,'image/jpeg',.968))
    const result=await fetch('/expose/'+i,{method:'POST',body})
    if(!result.ok){status.textContent='Capture stopped at '+i;break}
    status.textContent='Exposed '+(i+1)+' / 192'
  }
}else stage.renderer.setAnimationLoop(update)
