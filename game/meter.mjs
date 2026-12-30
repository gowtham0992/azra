// Review mode measures visible render intervals, excluding the stationary editor.
export function meter(renderer){
  const samples=[]
  let previous=0,longest=0,load=0,peak=0
  const hud=document.createElement('output')
  hud.style='position:fixed;left:6px;bottom:5px;z-index:9;font:12px monospace;background:#090909b0;padding:6px;color:white;pointer-events:none'
  document.body.append(hud)
  return function note(time,dynamic){
    if(!load)load=performance.now()
    if(previous&&dynamic&&time>previous){
      samples.push(time-previous)
      longest=Math.max(longest,time-previous)
    }
    previous=dynamic?time:0
    peak=Math.max(peak,renderer.info.render.triangles)
    if(samples.length%30!==0&&dynamic)return
    const ordered=samples.slice().sort((a,b)=>a-b)
    const p=f=>Math.round((ordered[Math.floor(f*ordered.length)]||0)*10)/10
    const mem=performance.memory
    hud.textContent=renderer.domElement.width+'×'+renderer.domElement.height+' px | load '+Math.round(load)+' ms | n '+samples.length+' | p50 '+p(.5)+' p95 '+p(.95)+' max '+longest.toFixed(1)+' ms | '+peak+' tris | '+renderer.info.render.calls+' draws | '+renderer.info.memory.textures+' maps'+(mem?' | heap '+(mem.usedJSHeapSize/1048576).toFixed(1)+' MB':'')
  }
}
