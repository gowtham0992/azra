// Development-only in-engine camera. The HTML controls are re-typeset over
// the live WebGL frame for the demonstration. It records player input, not OS UI.
import {makeRecorder} from './record.mjs'
export function demo(lens,music){
  const out=document.createElement('canvas'),ctx=out.getContext('2d',{alpha:false})
  const W=out.width=1600,H=out.height=900
  const click={x:0,y:0,time:-10000,down:false}
  const title=document.querySelector('#caption'),dock=document.querySelector('#dock')
  const controls=document.querySelector('#controls')
  const result=document.createElement('a')
  result.style='position:absolute;left:14px;top:65px;z-index:2;color:white'
  document.body.append(result)
  const rec=makeRecorder(out,music,r=>{
    if(!r){result.textContent='No recording';return}
    result.href=r.url;result.download='Azra-live-demo.'+r.ext;result.textContent='Download take · '+(r.bytes/1048576).toFixed(1)+' MB'
  })
  let started=0,completed=0,before=0
  addEventListener('pointermove',e=>{click.x=e.clientX;click.y=e.clientY})
  addEventListener('pointerdown',e=>{
    click.time=performance.now();click.down=true;click.x=e.clientX;click.y=e.clientY
    if(!started&&e.target.id==='start'){started=click.time;rec.begin()}
  })
  addEventListener('pointerup',()=>{click.down=false})
  const cream='#ffedcd',gold='#ffca72'
  function type(text,x,y,style,color=cream){
    ctx.font=style;ctx.fillStyle=color;ctx.fillText(text,x,y)
  }
  function circle(x,y,r,f,s){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fillStyle=f;ctx.fill();ctx.strokeStyle=s;ctx.lineWidth=1.6;ctx.stroke()
  }
  function box(x,y,w,h,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,5);ctx.fill()
  }
  return function capture(now,mode){
    if(!started||now-before<32||completed<0)return
    before=now
    ctx.setTransform(1,0,0,1,0,0)
    ctx.fillStyle="#0b0a08";ctx.fillRect(0,0,W,H)
    ctx.drawImage(lens,0,0,W,H)
    const shade=ctx.createLinearGradient(0,0,0,H)
    shade.addColorStop(0,'#070b13a0');shade.addColorStop(.2,'#070b1300')
    shade.addColorStop(.69,'#070b1300');shade.addColorStop(1,dock.hidden?'#070b1350':'#05070cf8')
    ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
    const sx=W/innerWidth,sy=H/innerHeight
    ctx.scale(sx,sy);ctx.textAlign='center';ctx.textBaseline='middle'
    if(mode!=='end'){
      ctx.textAlign='left'
      type('A Z R A',38,39,'22px Georgia',gold)
      type(document.querySelector('#cut').textContent,169,40,'bold 13px system-ui')
      ctx.textAlign='center'
    }
    for(const pin of document.querySelectorAll('.peg:not([hidden])')){
      const r=pin.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      circle(x,y,22,'#31240a44',gold)
      type(pin.textContent,x,y,'bold 16px system-ui')
    }
    for(const key of document.querySelectorAll('#knock:not([hidden]),#threading:not([hidden]) .eyelet')){
      const r=key.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(key.id==='knock'||key.classList.contains('next')){
        circle(x,y,24,'#c5893528',gold)
        if(key.id==='knock')type('Tap',x,y,'bold 14px system-ui')
      }
    }
    const subtitle=document.getElementById('line')
    if(subtitle.textContent&&mode!=='edit'){
      ctx.globalAlpha=Number(subtitle.style.opacity)
      type(subtitle.textContent,innerWidth/2,innerHeight*.86,'italic 26px Georgia')
      ctx.globalAlpha=1
    }
    if(!dock.hidden){
      type(title.textContent,innerWidth/2,innerHeight-130,'32px Georgia')
      type(document.querySelector('#hint').textContent,innerWidth/2,innerHeight-94,'15px system-ui')
      if(mode==='edit'&&!controls.hidden)for(const o of controls.children){
        if(o.hidden)continue
        const r=o.getBoundingClientRect(), mid=r.y+r.height/2
        if(o.tagName==='BUTTON'){
          box(r.x,r.y,r.width,r.height,o.id==='run'?gold:'#302823')
          type(o.textContent,r.x+r.width/2,mid,'bold 14px system-ui',o.id==='run'?'#211405':cream)
        }else if(o.tagName==='LABEL'){
          const slider=o.querySelector('input'),s=slider.getBoundingClientRect()
          type(o.textContent,(r.x+s.x)/2,mid,'13px system-ui')
          box(s.x,mid-2,s.width,4,'#877563')
          circle(s.x+s.width*slider.valueAsNumber/Number(slider.max),mid,7,gold,gold)
        }
      }
      if(mode==='edit'&&(click.down||now-click.time<800)){
        circle(click.x,click.y,click.down?12:8,'#fff9','#fff')
      }
    }
    if(mode==='end'){
      completed ||=now
      if(now-completed>2000){completed=-1;rec.finish()}
    }
  }
}
