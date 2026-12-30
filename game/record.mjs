// Record the same scene and Web Audio mix the player sees and hears.
export function makeRecorder(canvas,music,onFinish){
  const type=globalThis.MediaRecorder&&canvas.captureStream&&
    ['video/webm;codecs=vp9,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
  let active=null,cancelled=false,url
  function begin(){
    if(!type||active)return
    if(url){URL.revokeObjectURL(url);url=null}
    const out=music.ctx.createMediaStreamDestination()
    music.master.connect(out)
    const stream=canvas.captureStream(24)
    stream.addTrack(out.stream.getAudioTracks()[0])
    const data=[]
    const close=()=>{
      stream.getTracks().forEach(t=>t.stop())
      music.master.disconnect(out);active=null
    }
    try{
      cancelled=false
      active=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8000000})
      active.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
      active.onstop=()=>{
        close()
        if(cancelled)return
        const blob=new Blob(data,{type})
        url=URL.createObjectURL(blob)
        onFinish(blob.size?{url,bytes:blob.size,ext:type.startsWith('video/mp4')?'mp4':'webm'}:null)
      }
      active.start(1000)
    }catch{close();onFinish(null)}
  }
  return {begin,available:!!type,finish(cancel=false){
    if(!active)return
    cancelled=cancel
    if(active.state!=='inactive')active.stop()
  },hold(hidden){
    if(hidden&&active?.state==='recording')active.pause()
    else if(!hidden&&active?.state==='paused')active.resume()
  }}
}
