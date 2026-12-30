// Original recorded stems. Queue from a single user-activated clock.
export function orchestra(){
  const ctx=new AudioContext(),master=ctx.createGain(),bank={},nodes=new Set()
  master.gain.value=.81;master.connect(ctx.destination)
  const ready=Promise.all(['alone','thread','cabin','listen','heart','leap','home','rescue','taps'].map(async name=>{
    const res=await fetch('/game/assets/'+name+'.mp3')
    bank[name]=await ctx.decodeAudioData(await res.arrayBuffer())
  }))
  function play(name,when=0,volume=.7,start=0,duration,repeat=false){
    if(!bank[name])return
    const source=ctx.createBufferSource(),gain=ctx.createGain(),at=ctx.currentTime+when
    source.buffer=bank[name];source.loop=repeat;source.connect(gain);gain.connect(master)
    gain.gain.value=volume
    if(duration){
      gain.gain.setValueAtTime(volume,at+duration*.9)
      gain.gain.linearRampToValueAtTime(0,at+duration)
      source.start(at,start,duration)
    }else source.start(at,start)
    nodes.add(source)
    source.onended=()=>{source.disconnect();gain.disconnect();nodes.delete(source)}
  }
  function stop(){for(const n of nodes)n.stop();nodes.clear()}
  function cues(act,mode,ok){
    if(mode==='in'){
      stop()
      if(act===0){play('heart',0,.56,0,10,true);play('taps',3.92,.88);play('listen',.3,.67)}
      if(act===1)play('leap',0,.72)
      if(act===2)play('heart',.1,.46,0,7,true)
    }
    if(mode==='play'){
      if(act===0){play('rescue',0,.42,0,1.1);if(ok)play('taps',3.97)}
      if(act===1)play('rescue',0,.91,0,ok?6.7:3.62)
      if(act===2&&ok){stop();play('home',0,.72);play('rescue',.55,.4,3.91,1.67);play('taps',26,.76,0,1)}
    }
    if(mode==='miss')play('rescue',0,.45,0,.41)
  }
  return {cue:play,master,ready,ctx,stop,cues,mute(value){master.gain.setTargetAtTime(value?0:.81,ctx.currentTime,.03)},click(){play('heart',0,.24,0,.16)}}
}
