import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {makeBridge} from './bridge.mjs'
import {makeWick} from './wick.mjs'

export async function makeStage(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.97
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.025,65)
  scene.background=new T.Color(0x131a20)
  const gltf=new GLTFLoader()
  const [wick,studio,sky]=await Promise.all([makeWick(),gltf.loadAsync('/game/assets/studio.glb'),new T.TextureLoader().loadAsync('/game/assets/cyclorama.png')])
  sky.colorSpace=T.SRGBColorSpace
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  scene.environment=pmrem.fromScene(room,.04).texture
  scene.environmentIntensity=.27
  room.dispose();pmrem.dispose()
  const bridge=makeBridge()
  scene.add(studio.scene,bridge.root,wick.root)
  scene.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial){
    o.receiveShadow=true
    o.castShadow=!o.isInstancedMesh&&o.material.metalness<.6
  }})
  const mesh=(g,m,x,y,z)=>{
    const o=new T.Mesh(g,m); o.position.set(x,y,z);scene.add(o);return o
  }
  const block=(w,h,d,x,y,z,color)=>mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}),x,y,z)
  mesh(new T.PlaneGeometry(12.4,8.25),new T.MeshBasicMaterial({map:sky,toneMapped:false}),0,.875,-4.94)
  // Mask off the workshop at hero scale with the set's rolling side drops.
  const extend=sky.clone()
  extend.wrapS=extend.wrapT=T.MirroredRepeatWrapping
  extend.repeat.set(2.5,2.5);extend.offset.set(-.75,-.75)
  extend.needsUpdate=true
  const drop=mesh(new T.PlaneGeometry(31,20.625),new T.MeshBasicMaterial({map:extend,toneMapped:false,transparent:true}),0,.875,-4.944)
  block(12.5,.3,8.6,0,-3.4,-.8,0x70422c).receiveShadow=true
  block(12.4,.055,8.5,0,-3.24,-.8,0x13212e).receiveShadow=true
  for(const x of [-6.24,6.24])block(.09,8.45,.12,x,.88,-4.95,0xa1683c)
  const border=block(12.6,.1,.13,0,5.015,-4.95,0xbd8050)
  // Brass pinholes in a painted sky, with a single suspended lamp for the dying sun.
  const sun=mesh(new T.SphereGeometry(.52,64,32),new T.MeshBasicMaterial({color:0xffedbf,toneMapped:false}),-1.52,2.42,-4.18)
  const disc=document.createElement('canvas');disc.width=disc.height=256
  const ctx=disc.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128)
  for(const [p,c] of [[0,'#fffdc6'],[.15,'#ffad4eda'],[.26,'#ff853776'],[.55,'#ff601327'],[1,'#b7460400']])grad.addColorStop(p,c)
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
  const tex=new T.CanvasTexture(disc);tex.colorSpace=T.SRGBColorSpace
  const halo=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}))
  halo.scale.set(6.8,6.8,1);halo.position.copy(sun.position);halo.position.z+=.57;scene.add(halo)
  const rim=new T.PointLight(0xff9d47,50,8);rim.position.set(-1.52,2.42,-3.4);scene.add(rim)
  const key=new T.DirectionalLight(0xffd5a0,1.05)
  key.position.set(-5,9,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-9,right:9,bottom:-7,top:7,near:.05,far:27})
  key.shadow.bias=-.00016;key.shadow.normalBias=.008
  scene.add(key,new T.HemisphereLight(0xaad7ff,0x774333,.36))
  const blue=new T.DirectionalLight(0x75caff,1.3);blue.position.set(4,6,-5);scene.add(blue)
  for(const s of [-1,1]){
    const bulb=new T.SpotLight(0xffbf76,94,15,.73,.82,2)
    bulb.position.set(s<0?-7.25:7.5,s<0?3.85:3.1,s<0?0:-1)
    bulb.target.position.set(2.3*s,-1.6,-2.8);scene.add(bulb,bulb.target)
  }
  // Isolate the pool of work light from the receding wall.
  const spot=new T.SpotLight(0xffd8a8,128,14,.58,.91,2)
  spot.position.set(-1,4,5.8);spot.target.position.set(0,1.2,0)
  scene.add(spot,spot.target)
  const wire=new T.MeshStandardMaterial({color:0x977d5d,metalness:.53})
  const lines=[0,1].map(()=>mesh(new T.CylinderGeometry(.006,.006,1,5),wire,0,0,0))
  renderer.shadowMap.autoUpdate=false
  let quality=1, shadowPose=null
  function setQuality(value){quality=value;resize()}
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(quality*1420000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  resize();addEventListener('resize',resize)
  function perform(t,s,p,out){
    // Refresh once per exposed pose. Camera travel alone cannot change the directional shadow.
    const stamp=Math.round(t*12)
    if(stamp!==shadowPose||out>.25&&out<.98){shadowPose=stamp;renderer.shadowMap.needsUpdate=true}
    drop.material.opacity=1-T.MathUtils.smoothstep(out,0,.25)
    drop.visible=out<.25; border.visible=out>.12
    bridge.pose(t)
    wick.root.position.fromArray(s.bird)
    wick.root.rotation.z=s.bank;wick.pose(s.flap,p.spread,t)
    lines.forEach((o,i)=>{
      const [x,y,z]=i?s.girl:s.bird,low=y+(i?1.29:-.09)
      o.scale.y=8-low;o.position.set(x,(8+low)/2,z-.09)
      o.visible=out>.45
    })
    halo.material.opacity=.82+.15*Math.sin(t*4.7)
  }
  function draw(){renderer.render(scene,camera)}
  return {sky,camera,scene,renderer,setQuality,perform,draw,wick,rim,halo,sun,bridge}
}
