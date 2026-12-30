import {bookends} from './bookends.mjs'
import {demo} from './demo.mjs'
import {meter} from './meter.mjs'
import {makeRecorder} from './record.mjs'
import * as T from 'three'
import {makeStage} from './stage.mjs'
import {makeAzra} from './azra.mjs'
import {chapter,socket,initial,valid,labels,seated,aligned,wound} from './chapter.mjs'
import {targets,judgeFlight} from './flight.mjs'
import {evaluate} from './rescue.mjs'
import {orchestra} from './orchestra.mjs'

const $=id=>document.getElementById(id), q=new URLSearchParams(location.search)
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const lens=$('lens'), pins=[$('pin'),$('pin2')],skip=$('skip'),run=$('run'),bar=$('timeline')
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
let reduced=motionPreference.matches
const music=orchestra()
let stage,azra,film,suite
try{
  ;[stage,azra]=await Promise.all([makeStage(lens),makeAzra(),music.ready])
  stage.scene.add(azra.root)
  film=await chapter(stage,azra)
  suite=await bookends(stage,azra,music)
  // Prime GPU programs, bone textures, GLB maps and shadows for all three acts
  // before enabling the first cut. No animation time passes during this pass.
  const warm=initial()
  warm.wind=74;warm.mirror=66
  film.frame(0,'play',5.7,warm,0,false)
  film.frame(1,'edit',1.9,warm,2,false)
  film.frame(2,'edit',1.9,warm,0,false)
  stage.renderer.shadowMap.needsUpdate=true
}catch(error){$('load').textContent='Could not open the set · '+error.message;throw error}
const capture=q.has('captureDemo')?demo(lens,music):null
const measure=q.has('metrics')?meter(stage.renderer):null
const {camera}=stage,ray=new T.Raycaster(),v=new T.Vector3(),pl=new T.Plane()
const captions=['Give her the next frame.','Catch her before she falls.','Send the heartbeat home.']
const guide=['Drag the brass pin into the glowing hinge.','Drag Wick under her boots. Open his wings.','Move the two numbered frames into the rings, lower first.']
const success=['The hinge is mended.','The wings will hold.','Both lights aligned.']
const cues=['Open the compass','Play take','Let him go']
const notices=['Seat the pin in the small gold ring.','Try another take.','Follow the two lights.']
let act=0,p=initial(),age=0,mode='ready',scrub=2,undo=[],held=null,muted=false,auto=false,last=0,dirty=true,selected=0,paused=false
let take=null,smoothFlight=true,recording=false
// A separate eight-second, silent take. Never edits or saves the player's pose.
const trailer=initial()
trailer.pin={x:socket.x,y:socket.y};trailer.wind=74
trailer.catch={x:0,y:0,spread:.86}
let looping=!reduced, previewAge=0, exposed=-1
function setLoop(on){
  looping=on
  const button=$('loop')
  button.title=on?'Pause preview':'Play preview'
  button.setAttribute('aria-label',button.title)
  button.textContent=on?'Ⅱ':'▷'
  dirty=true
}
setLoop(looping)
$('loop').onclick=()=>setLoop(!looping)
motionPreference.addEventListener('change',e=>{
  reduced=e.matches
  if(reduced){previewAge=0;setLoop(false)}
})
function preview(dt){
  if(looping)previewAge=(previewAge+dt)%8
  const k=Math.floor(previewAge*24)
  if(!dirty&&k===exposed)return
  exposed=k
  if(!looping&&k===0)film.frame(0,'cover',3.21,trailer,0,false)
  else if(k<52)film.frame(0,'play',5.59+k/24,trailer,0,true)
  else if(k<138)film.frame(1,'in',(k-52)*6.6/86,trailer,0,true)
  else film.frame(1,'play',3.58+(k-138)/24,trailer,0,true)
  dirty=false
  $('load').hidden=true
  measure?.(performance.now(),false)
}
$('motion').onclick=()=>{
  smoothFlight=!smoothFlight;film.smooth(smoothFlight);dirty=true
  $('motion').textContent=smoothFlight?'Smooth flight':'Stepped flight'
  $('motion').setAttribute('aria-pressed',String(smoothFlight))
}
let budget=1,samples=0,misses=0
function adapt(dt){
  if(dt<=0||dt>.2)return
  samples++;if(dt>.026)misses++
  if(samples===80){
    if(misses>13&&budget>.53&&!auto){
      budget=Math.max(.53,budget*.76)
      stage.setQuality(budget)
    }
    samples=misses=0
  }
}
const recorder=makeRecorder(lens,music,result=>{
  if(!result){notes.textContent='Recording unavailable. You can still replay the film.';return}
  const a=$('save')
  a.href=result.url;a.download='Azra-my-take.'+result.ext;a.hidden=false
  a.textContent='Save '+result.ext.toUpperCase()+' · '+(result.bytes/1048576).toFixed(1)+' MB'
  $('export').hidden=true
})
$('export').onclick=()=>{music.ctx.resume();recording=true;recorder.begin();advance()}
try{
  const saved=JSON.parse(localStorage.getItem('azra.take.v1'))
  if(saved){saved.mirror??=66;saved.wind??=74}
  if(saved&&[0,1,2].every(i=>valid(i,saved))){
    $('resume').hidden=false
    $('resume').onclick=()=>{music.ctx.resume();take=saved;mode='end';advance()}
  }
}catch{}
const notes=$('hint'),title=$('caption')
function editText(){
  const win=valid(act,p)
  title.textContent=win?success[act]:captions[act]
  notes.textContent=win?['Open the compass to wake Wick.','Play the take to carry her across.','Let Wick carry the last beat back to the star.'][act]:guide[act]
  $('aim').hidden=act===1||act===0&&!seated(p.pin)
  $('aimLabel').textContent=act===0?'Wind':'Mirror'
  $('tilt').value=act===0?p.wind:p.mirror
  if(act===0&&seated(p.pin)&&!wound(p)){
    title.textContent='Wind the heart.'
    notes.textContent='Turn the hand until it points to the gold star at the top.'
  }
  if(act===2){
    $('keys').hidden=$('scrub').hidden=!aligned(p)
    $('aim').hidden=aligned(p)
    if(!aligned(p)){
      title.textContent='Find the fading star.'
      notes.textContent='Tilt the mirror to shine a thread of light into the star.'
    }
  }
  $('undo').disabled=!undo.length
  $('spread').value=Math.round(p.catch.spread*100)
  bar.value=Math.round(scrub*24)
  $('frame').textContent=String(Math.round(scrub*24)).padStart(2,'0')
  if(act===1&&scrub!==2){
    title.textContent='Find the catch.'
    notes.textContent='Scrub to frame 48 to pose Wick beneath Azra.'
  }
  run.textContent=act===1&&scrub!==2&&!win?'Find frame 48':'▶   '+cues[act]
  dirty=true
}
function enter(next){
  mode=next;age=0;held=null;dirty=true
  const edit=mode==='edit',end=mode==='end',ready=mode==='ready'
  $('controls').hidden=false
  if(mode==='in'||mode==='edit')suite.release()
  if(mode==='in'){undo=[];scrub=act===1?2:0;selected=0}
  $('card').hidden=!ready
  $('mast').hidden=ready||auto||end
  $('dock').hidden=!(edit||end)
  $('restart').hidden=!end
  $('export').hidden=!end||!recorder.available
  $('save').hidden=true
  $('sound').hidden=ready
  $('motion').hidden=ready||auto
  skip.hidden=auto||ready||edit||end||mode==='miss'
  skip.textContent=mode==='in'?'Skip to bench →':valid(act,p)?(act===2?'See ending →':'Next scene →'):'Back to bench'
  $('cut').textContent=['I','II','III'][act]+'  /  '+labels[act].toUpperCase()
  $('undo').hidden=!edit
  $('scrub').hidden=!edit||act===0
  $('aim').hidden=true
  $('wings').hidden=!edit||act!==1
  $('keys').hidden=!edit||act!==2
  $('retake').hidden=!auto||!['play','in'].includes(mode)||recording
  for(const pin of pins)pin.hidden=true
  run.textContent=end?'▶   Replay film':'▶   '+cues[act]
  if(edit){scrub=act===1?1.5:0;editText()}
  if(end){
    recorder.finish();recording=false
    title.textContent='A universe between frames.'
    notes.textContent='AZRA    /    A film animated by you'
    take=structuredClone(p)
    try{localStorage.setItem('azra.take.v1',JSON.stringify(take))}catch{}
  }
  music.cues(act,mode,valid(act,p))
}
let retake=false
function revise(){
  if(!auto||recording||suite.active())return
  music.stop();auto=false;retake=true;undo=[];selected=0
  if(act===0){p.pin=initial().pin;p.wind=0}
  if(act===2)p.mirror=15
  enter('edit')
  if(act===1){scrub=2;editText()}
}
$('retake').onclick=revise
function startRoom(first){
  $('retake').hidden=true
  mode='room';age=0;dirty=true
  suite.begin(first?'dawn':'return',p,auto,()=>{
    if(first)enter('in')
    else{auto=false;enter('end')}
  })
}
function start(){
  music.ctx.resume();auto=false;p=initial();act=0;startRoom(true)
}
function back(){
  if(undo.length){p=undo.pop();music.click();scrub=act===1?2:0;editText()}
}
function editStep(){undo.push(structuredClone(p));if(undo.length>70)undo.shift()}
function advance(){
  if(suite.active()){suite.advance();return}
  if(mode==='ready'){start();return}
  if(mode==='end'){auto=true;act=0;p=structuredClone(take);startRoom(true);return}
  if(mode==='in'){enter('edit');return}
  if(mode==='edit'){if(act===1&&scrub!==2&&!valid(1,p)){scrub=2;editText();return}enter('play');return}
  if(mode==='play'&&valid(act,p)){
    if(retake){retake=false;enter('end');return}
    if(act===2){startRoom(false)}
    else{act++;enter('in')}
  }else{
    enter('edit')
    title.textContent=act===0?(seated(p.pin)?'Bring the pointer to twelve.':notices[0]):act===1?evaluate(p.catch).hint:aligned(p)?judgeFlight(p.keys).hint:'Aim the light at the star.'
  }
}
function project(k){
  if(act===0)return [p.pin.x,p.pin.y,.82]
  if(act===1)return [p.catch.x*1.25,p.catch.y*1.05,0]
  return [p.keys[k].x,p.keys[k].y,targets[k].z]
}
function locate(e,z){
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  pl.normal.set(0,0,1);pl.constant=-z
  return ray.ray.intersectPlane(pl,new T.Vector3())
}
function move(k,x,y){
  if(act===0){
    p.pin={x:clamp(x,-1.65,1.65),y:clamp(y,-.6,2.55)}
    if(seated(p.pin))p.pin={x:socket.x,y:socket.y}
  }
  if(act===1){p.catch.x=clamp(x/1.25,-1,1);p.catch.y=clamp(y/1.05,-1,1);scrub=2}
  if(act===2){p.keys[k]={x:clamp(x,-1.5,1.5),y:clamp(y,.03,2.8)};scrub=0}
  editText()
}
for(const [k,pin] of pins.entries()){
  pin.onpointerdown=e=>{
    if(held||mode!=='edit')return
    const [x,y,z]=project(k),a=locate(e,z)
    editStep();music.click();selected=k
    held={k,dx:x-a.x,dy:y-a.y,z};pin.setPointerCapture(e.pointerId)
  }
  pin.onpointermove=e=>{
    if(held?.k!==k)return
    const a=locate(e,held.z);move(k,a.x+held.dx,a.y+held.dy)
  }
  pin.onlostpointercapture=()=>{held=null;dirty=true}
  pin.onfocus=()=>{selected=k}
}
function controls(){
  if(mode!=='edit')return
  pins.forEach((pin,k)=>{
    pin.hidden=k>0&&act!==2||act===1&&scrub!==2||act===2&&!aligned(p)||act===0&&seated(p.pin)&&!held
    if(pin.hidden)return
    v.fromArray(project(k)).project(camera)
    pin.style.left=(v.x+1)*50+'%';pin.style.top=(1-v.y)*50+'%'
    pin.textContent=act===2?String(k+1):''
    pin.setAttribute('aria-label',act===0?'Position pin':act===1?'Position Wick':'Flight key '+(k+1))
  })
}
$('start').onclick=start
$('restart').onclick=start
$('sound').onclick=()=>{music.ctx.resume();music.mute(muted=!muted);$('sound').textContent=muted?'Sound off':'Sound on'}
$('tilt').oninput=e=>{
  const name=act===0?'wind':'mirror'
  const set=act===0?wound:aligned
  const was=set(p)
  p[name]=e.target.valueAsNumber
  if(set(p)&&!was)music.click()
  editText()
}
for(const slider of [$('tilt'),$('spread')]){
  slider.onpointerdown=editStep
  slider.onkeydown=e=>{if(!e.repeat&&/^Arrow|^Home|^End/.test(e.key))editStep()}
}
$('spread').oninput=e=>{p.catch.spread=e.target.valueAsNumber/100;scrub=2;editText()}
$('keys').onclick=()=>{selected=1-selected;pins[selected].focus();notes.textContent='Frame '+(selected+1)+' selected · Drag it or use the arrow keys.'}
bar.oninput=e=>{scrub=e.target.valueAsNumber/24;if(act===1&&Math.abs(2-scrub)<.115)scrub=2;editText()}
$('undo').onclick=back;run.onclick=skip.onclick=advance
addEventListener('keydown',e=>{
  if(e.key==='r'&&auto){revise();return}
  if(e.code==='Escape'&&auto){suite.cancel();recorder.finish(true);music.stop();auto=false;enter('end');return}
  if(e.code==='Space'&&(!e.target.matches('button')||e.target.hidden||e.target.classList.contains('peg'))){e.preventDefault();if(!e.repeat&&!auto)advance();return}
  if(mode!=='edit')return
  if(e.key==='z')back()
  if(e.key===','||e.key==='.'){scrub=clamp(scrub+(e.key===','?-1:1)/24,0,4);editText()}
  if(e.target.tagName==='INPUT')return
  if(act===0&&seated(p.pin)||act===2&&!aligned(p))return
  const d={ArrowLeft:[-.055,0],ArrowRight:[.055,0],ArrowUp:[0,.055],ArrowDown:[0,-.055]}[e.key]
  if(d){e.preventDefault();editStep();const [x,y]=project(selected);move(selected,x+d[0],y+d[1])}
})
document.addEventListener('visibilitychange',()=>{
  paused=document.hidden;last=0;recorder.hold(paused)
  if(mode!=='ready'){if(paused)music.ctx.suspend();else music.ctx.resume()}
})
function update(now){
  if(paused)return
  const dt=last?Math.min((now-last)/1000,.25):0;last=now
  if(mode==='ready'){preview(dt);return}
  if(mode==='in'||mode==='play')adapt(dt)
  if(suite.active()){suite.update(dt);capture?.(now,suite.part()==="sew"||suite.part()==="knock"?"edit":"room");measure?.(now,!!suite.part());return}
  age+=dt
  if(mode==='in'&&age>=([10.6,6.6,7.45])[act])enter(auto?'play':'edit')
  if(mode==='play'){
    const win=valid(act,p)
    if(age>=(win?[8.2,7.1,29]:[1.35,4.62,judgeFlight(p.keys).passed[0]?8.57:5.05])[act]){if(win)advance();else enter('miss')}
  }
  if(suite.active())return
  if(mode==='miss'&&age>=1.16)advance()
  if(!capture&&!dirty&&(mode==='edit'&&age>1.8&&(act!==0||valid(0,p))||mode==='end')){capture?.(now,mode);return}
  if(mode==='end')suite.endCard(take)
  else film.frame(act,mode,reduced&&mode==='edit'?2:age,p,scrub,auto)
  const subtitle=$('line')
  const line=mode==='in'?[
    ['When the star fell silent, everything stopped.',3.3,7.5],
    ['Wick carried the star’s last heartbeat.',.1,3.41],
    ['One last flight to give it back.',.05,4.1]
  ][act]:mode==='play'&&valid(act,p)?[
    ['Two taps. One reply.',4.1,7.7],['',0,0],['',0,0]
  ][act]:null
  if(subtitle.textContent!==(line?.[0]||''))subtitle.textContent=line?.[0]||''
  subtitle.style.opacity=line?String(clamp(Math.min(age-line[1],line[2]-age)*3,0,1)):'0'
  controls()
  capture?.(now,mode)
  measure?.(now,mode==="in"||mode==="play")
  dirty=false
  if(!$('load').hidden)$('load').hidden=true
}
addEventListener('resize',()=>dirty=true)
if(q.has('bench')){act=1;enter('edit')}else enter('ready')
stage.renderer.setAnimationLoop(update)
