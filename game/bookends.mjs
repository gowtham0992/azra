import {advance as placeStitch,points,sequence} from './heart.mjs'
import {makeCabin} from './cabin.mjs'

// Prologue and coda. A recorded interval, rather than the machine clock,
// determines the answer. Echoes remain reproducible across a page reload.
export async function bookends(stage,azra,music){
  const cabin=await makeCabin(stage,azra)
  const $=id=>document.getElementById(id),cut=$('cut'),coils=$('threading'),knock=$('knock')
  const choices=points.map((p,i)=>{
    const key=document.createElement('button')
    key.className='eyelet'
    key.setAttribute('aria-label','Eyelet '+(i+1))
    key.onclick=()=>choose(i)
    key.textContent=i+1
    coils.append(key);return key
  })
  let part='',elapsed=0,story=null,auto=false,done=null,knocks=[],last=-1,count=0,failed=-5
  const rounded=t=>Math.floor(t*12+.00001)/12
  function pose(name,t,take){
    cabin.portrait(name,t,take)
    if(name==='sew'){
      for(const [i,b] of choices.entries()){
        const [x,y]=cabin.position(i)
        b.style.left=x+'px';b.style.top=y+'px'
        const next=sequence[count]===i
        b.classList.toggle('next',next)
        b.setAttribute('aria-label','Eyelet '+(i+1)+(next?' · next':''))
      }
    }
    if(name==='knock'){
      const [x,y]=cabin.keyPosition()
      knock.style.left=x+'px';knock.style.top=y+'px'
    }
  }
  // Warm all cabin materials while the opening cover still hides the canvas.
  const test={interval:.4,stitches:0}
  pose('sew',0,test);pose('reunion',5,{interval:.4,stitches:6});pose('dawn',0,test);cabin.leave()
  function go(mode){
    part=mode;elapsed=0;last=-1
    const sewing=mode==='sew',calling=mode==='knock',finale=['return','sew','reunion'].includes(mode)
    cut.textContent=finale?'CODA  /  A SMALL REPAIR':'PROLOGUE  /  THE CALL'
    $('line').textContent=''
    $('motion').hidden=true
    $('dock').hidden=!(calling||sewing)
    $('controls').hidden=true
    coils.hidden=!sewing;knock.hidden=!calling
    $('skip').hidden=auto||sewing||calling
    $('skip').textContent=mode==='reunion'?'See ending →':finale?'Go to repair →':mode==='echo'?'Go to the dock →':'Go to the call →'
    if(mode==='dawn'){music.cue('alone',0,.72);music.cue('cabin',0,.76,0,9,true)}
    if(mode==='echo'&&auto){
      music.cue('taps',.16,.9,0,.345)
      music.cue('taps',.16+story.interval,.93,.434,.35)
    }
    if(mode==='return')music.cue('cabin',.04,.75,0,8,true)
    if(calling){
      $('caption').textContent='Knock twice.'
      $('hint').textContent='Tap the brass key on the speaking tube.'
    }
    if(sewing){
      count=0;story.stitches=0;failed=-5
      $('caption').textContent='Stitch a new heart.'
      $('hint').textContent='Start at the glowing eyelet. Follow the star.'
    }
    if(mode==='reunion'){
      music.stop()
      music.cue('thread',0,.74)
      music.cue('heart',6.57,.53,0,9.5,true)
      music.cue('taps',16,.81,0,.36)
      music.cue('taps',16+story.interval,.82,0,.38)
      music.cue('taps',17+story.interval,.94,1.59,1.31)
    }
  }
  function cue(s,lo,hi){
    if(elapsed<lo||elapsed>hi)return
    const line=$('line')
    if(line.textContent!==s)line.textContent=s
    line.style.opacity=String(Math.max(0,Math.min(1,(elapsed-lo)*3,(hi-elapsed)*3)))
  }
  function leave(){
    cabin.leave();part='';$('controls').hidden=false;$('line').textContent=''
    const finish=done;done=null;finish()
  }
  function advance(){
    if(part==='knock'){call();return}
    if(part==='sew')return
    if(part==='dawn'){go(auto?'echo':'knock');return}
    if(part==='return'){go(auto?'reunion':'sew');return}
    leave()
  }
  function call(){
    if(part!=='knock'||knocks.length>=2)return
    if(knocks.length&&elapsed-knocks[0]<.15)return
    knocks.push(elapsed)
    music.cue('taps',0,.88,0,.363)
    story.knocks=[...knocks]
    if(knocks.length===1){$('caption').textContent='Once more.';$('hint').textContent='How long will you wait?'}
    else{
      story.interval=Math.max(.22,Math.min(1.6,knocks[1]-knocks[0]))
      $('caption').textContent='Listen.';$('hint').textContent=''
    }
  }
  function choose(i){
    if(part!=='sew'||count===sequence.length)return
    const next=placeStitch(count,i)
    if(next===count){failed=elapsed;music.click();return}
    const previous=count
    count=next;story.stitches=count
    story.seam.push(elapsed)
    music.cue('cabin',0,.62,Math.min(previous*.82,5.77),.47)
    music.click()
    $('hint').textContent=count===sequence.length?'The last stitch holds.':count===5?'Close the star at the top.':count+' of 6  ·  Touch the next golden eyelet.'
  }
  knock.onclick=call
  function begin(which,p,replaying,finish){
    story=p;auto=replaying;done=finish
    story.interval=story.interval||.42
    if(!auto)story.seam=[]
    knocks=[];story.knocks=[]
    music.stop()
    $('card').hidden=true
    $('sound').hidden=false
    $('mast').hidden=auto;$('motion').hidden=true
    $('pin').hidden=$('pin2').hidden=true
    go(which)
  }
  function update(dt){
    elapsed+=dt
    const t=rounded(elapsed)
    if(part==='dawn'){
      cue('Every morning, Azra called the other cabins.',.7,5.45)
      cue('Two knocks meant “Are you there?”',5.5,9.3)
      if(elapsed>9.4){advance();return}
    }else if(part==='knock'){
      if(knocks.length===2&&elapsed-knocks[1]>.52){go('echo');return}
    }else if(part==='echo'){
      cue('For 713 mornings, nothing.',auto?2.1:.15,auto?5.7:4.6)
      cue('Then, from a compass on the old dock…',auto?5.72:4.62,8.6)
      if(elapsed>8.7){advance();return}
    }else if(part==='return'){
      cue('At dawn, she found him on the deck.',.22,3.44)
      cue('The star had a heartbeat. Wick had none.',3.48,6.17)
      cue('Azra pulled a thread from her scarf.',6.2,9.6)
      if(elapsed>9.65){advance();return}
    }else if(part==='sew'){
      if(elapsed-failed<.34)$('caption').textContent='Follow the light.'
      else $('caption').textContent='Stitch a new heart.'
      if(count===sequence.length&&elapsed-story.seam.at(-1)>.8){go('reunion');return}
    }else if(part==='reunion'){
      if(elapsed>24){advance();return}
      cue('“I’m here.”',18.5,22.1)
    }
    if(!part)return
    last=t
    if(auto&&part==='echo')story.knocks=[.16,.16+story.interval]
    if(auto&&part==='reunion'){
      const tempo=story.seam||[]
      const span=tempo.length===6?Math.max(.1,tempo[5]-tempo[0]):0
      story.stitches=span?tempo.filter(s=>t>=1.95*(s-tempo[0])/span).length:Math.min(6,Math.floor(t*3)+1)
    }
    pose(part,elapsed,story)
  }
  function cancel(){
    part='';done=null;cabin.leave();$('controls').hidden=false
    coils.hidden=knock.hidden=true
  }
  function endCard(take){cabin.portrait('reunion',23.85,{...take,stitches:sequence.length,interval:take.interval||.4})}
  return {begin,advance,update,cancel,endCard,release:cabin.leave,active:()=>!!part,part:()=>part}
}
