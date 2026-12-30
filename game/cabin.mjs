// Azra's quarters. The same two skinned puppets cross the cut; no image
// planes substitute for them. The porthole is a real aperture in the wall.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeHeart,points,sequence} from './heart.mjs'
const V=(...v)=>new T.Vector3(...v),mix=T.MathUtils.lerp
const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const bob=(t,a,d)=>ramp(t,a-d,a)*(1-ramp(t,a,a+d))
const TAU=Math.PI*2

function makeCallBox(){
  const group=new T.Group()
  const brass=new T.MeshStandardMaterial({color:0xdf9c56,metalness:.77,roughness:.32})
  const teal=new T.MeshStandardMaterial({color:0x125363,metalness:.42,roughness:.37})
  const black=new T.MeshStandardMaterial({color:0x120f15,roughness:.89})
  const light=new T.MeshStandardMaterial({color:0xf5c879,emissive:0xff8f37,emissiveIntensity:.25})
  function part(g,m,x,y,z,p=group){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o
  }
  const cyl=(r,h,m,y,x=0,z=0)=>part(new T.CylinderGeometry(r,r,h,42),m,x,y,z)
  cyl(.19,.036,brass,.018);cyl(.182,.048,teal,.053)
  cyl(.154,.009,brass,.079);cyl(.14,.014,black,.086)
  for(const [y,r,h,m] of [[.14,.056,.1,teal],[.189,.066,.02,brass],[.232,.043,.081,brass]])cyl(r,h,m,y)
  const shell=new T.Group();group.add(shell)
  shell.position.set(0,.252,0)
  shell.rotation.set(1.14,-.32,.76)
  const profile=[[.029,0],[.05,.012],[.056,.047],[.067,.085],[.083,.113],[.11,.14],[.147,.157],[.16,.174],[.163,.186],[.146,.19],[.125,.175],[.082,.139],[.06,.12],[.04,.1],[.03,.066],[.029,0]]
  part(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),56),brass,0,0,0,shell)
  for(const [h,r,t,m] of [[.048,.056,.006,teal],[.055,.059,.004,teal],[.124,.09,.005,teal],[.182,.159,.009,teal],[.19,.149,.003,brass]])part(new T.TorusGeometry(r,t,8,48),m,0,h,0,shell).rotation.x=Math.PI/2
  part(new T.CylinderGeometry(.045,.045,.011,42),black,0,.101,0,shell)
  for(let i=0;i<6;i++)part(new T.BoxGeometry(.077,.004,.0035),brass,0,.11,0,shell).rotation.y=i*TAU/12
  const key=cyl(.057,.041,brass,.102,-.094,.063)
  const top=cyl(.05,.013,light,.128,-.094,.063)
  const rings=[]
  for(let i=0;i<3;i++){
    const ring=part(new T.TorusGeometry(1,.008,5,58),new T.MeshBasicMaterial({color:0xffc57a,transparent:true,depthWrite:false}),0,.19,0,shell)
    ring.rotation.x=Math.PI/2;rings.push(ring)
  }
  function pose(t,beats){
    const age=Math.min(...beats.filter(k=>k<=t).map(k=>t-k),10)
    const dip=beats.reduce((d,k)=>Math.max(d,bob(t,k+.045,.128)),0)
    key.position.y=.102-.024*dip;top.position.y=.128-.024*dip
    light.emissiveIntensity=.22+3.8*Math.exp(-4.5*age)
    rings.forEach((ring,i)=>{
      const a=age-i*.09
      ring.visible=a>0&&a<.59
      ring.scale.setScalar(.13+.29*a);ring.position.y=.19+.22*a
      ring.material.opacity=.72*(1-ramp(a,.02,.59))
    })
  }
  return {root:group,pose}
}
export async function makeCabin(stage,azra){
  const {renderer,camera,wick}=stage,scene=new T.Scene()
  scene.environment=stage.scene.environment;scene.environmentIntensity=.31
  scene.background=new T.Color(0x112538)
  const cabin=(await new GLTFLoader().loadAsync('/game/assets/cabin.glb')).scene
  cabin.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!o.material.transparent}})
  scene.add(cabin)
  const light=new T.DirectionalLight(0xffd79b,2.3)
  light.position.set(1.13,2.6,2.7);light.castShadow=true
  light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:7});light.shadow.normalBias=.0025;light.shadow.bias=-.0002
  light.target.position.set(0,.93,.05)
  scene.add(light,light.target,new T.HemisphereLight(0xffe2d9,0x7d3f35,.62))
  const edge=new T.PointLight(0x83e8ff,5.7,3.2)
  edge.position.set(.67,1.74,-.72);scene.add(edge)
  for(const p of [[-1.46,1.69,-.012],[1.65,1.56,-.15]]){
    const glow=new T.PointLight(0xff9b45,1.8,2.5)
    glow.position.set(...p);scene.add(glow)
  }
  const sky=new T.Mesh(new T.PlaneGeometry(13,8),new T.MeshBasicMaterial({map:stage.sky,toneMapped:false}))
  sky.position.set(.5,1,-3.2);scene.add(sky)
  // A hand-turned globe on the far side of the porthole. Warped blue
  // pigment bands follow the tilted latitude of the gilded rings.
  const globe=new T.ShaderMaterial({
    vertexShader:`varying vec3 point;
      void main(){point=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 point;
    void main(){
      vec3 n=normalize(point);
      float lat=n.y-.23*n.x+.043*sin(n.x*4.5+n.z*3.+n.y*6.)+.016*sin(n.x*12.+n.y*16.);
      float v=.43+.21*sin(lat*19.)+.18*sin(lat*44.+n.z)+.08*sin(lat*122.);
      vec3 pigment=mix(vec3(.011,.032,.068),vec3(.09,.29,.32),v);
      pigment=mix(pigment,vec3(.54,.35,.175),.4*smoothstep(.61,.84,v));
      float brush=fract(sin(dot(floor(gl_FragCoord.xy),vec2(11.73,24.13)))*120.8);
      float sun=dot(n,normalize(vec3(-1.,.45,.11)));
      float shade=.09+.86*smoothstep(-.28,.69,sun);
      pigment*=shade*(.89+.21*brush);
      pigment+=vec3(.22,.33,.35)*pow(1.-max(.0,n.z),3.)*(.24+max(.0,sun));
      pigment+=vec3(.52,.32,.17)*pow(max(.0,sun),13.);
      gl_FragColor=vec4(pigment,1.);
      #include <colorspace_fragment>
    }`
  })
  const world=new T.Mesh(new T.SphereGeometry(.47,64,48),globe)
  world.position.set(1.22,1.69,-2.1);scene.add(world)
  const rim=new T.Mesh(new T.TorusGeometry(.71,.013,6,90),new T.MeshStandardMaterial({color:0xf0b468,emissive:0x974513}))
  rim.position.copy(world.position);rim.rotation.set(1.29,.16,.07);scene.add(rim)
  for(const r of [.613,.652,.744,.771]){const hoop=new T.Mesh(new T.TorusGeometry(r,.002,4,95),rim.material);hoop.position.copy(rim.position);hoop.rotation.copy(rim.rotation);scene.add(hoop)}
  const box=makeCallBox(),hoop=makeHeart()
  scene.add(box.root,hoop.root)
  box.root.position.set(-.007,.65,.405)
  // The star follows the actual final stitch from the hoop to Wick's lamp.
  const star=new T.Shape()
  for(let i=0;i<10;i++){
    const x=Math.sin(i*Math.PI/5)*(i%2?.046:.116)
    const y=Math.cos(i*Math.PI/5)*(i%2?.046:.116)
    if(i)star.lineTo(x,y);else star.moveTo(x,y)
  }
  star.closePath()
  const knot=new T.Mesh(new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),new T.MeshStandardMaterial({color:0xe54821,roughness:.7,emissive:0xff6813}))
  const shimmer=new T.PointLight(0xff5224,0,.78)
  const thread=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(129*3),3)),new T.LineBasicMaterial({color:0xff6043}))
  thread.frustumCulled=false;scene.add(thread,knot,shimmer)
  const spots=new T.InstancedMesh(new T.OctahedronGeometry(.009),new T.MeshBasicMaterial({color:0xffda72}),54)
  spots.frustumCulled=false;scene.add(spots)
  const bead=new T.Object3D()
  const liftOff=new T.Quaternion().setFromEuler(new T.Euler(-1.51,0,0))
  const upright=new T.Quaternion()
  const scratch=new T.Vector3()
  function position(index){
    const point=points[index]
    scratch.set(point.x,point.y,.066).applyMatrix4(hoop.root.matrixWorld).project(camera)
    return [(1+scratch.x)*innerWidth/2,(1-scratch.y)*innerHeight/2]
  }
  function portrait(kind,time,take,highlight=-1){
    if(azra.root.parent!==scene)scene.add(azra.root,wick.root)
    let t=time,home=kind==='return'||kind==='sew'||kind==='reunion',stitched=kind==='reunion'
    const edit=kind==='sew',waiting=kind==='knock',echo=kind==='echo'
    const u=Math.floor(t*12)/12
    const onset=echo?Math.min(6,time):0
    const lift=stitched?ramp(time,6.62,10.48):0
    const signal=echo||waiting||stitched
    const beats=stitched?[16.16,16.16+take.interval]:take.knocks||[]
    const point=beats.reduce((n,k)=>Math.max(n,bob(t,k+.065,.18)),0)
    const lean=home?1-lift:echo?.75*(1-ramp(t,4.4,6.7)):waiting?.75:.75*ramp(t,3,6)
    const faceTime=home?mix(3.6,6.7,lift):echo?mix(2.8,4.6,ramp(u,2,6)):Math.min(2.8,Math.floor(t*7)/12)
    azra.listen(faceTime)
    azra.root.position.set(-.41,.035,-.001)
    azra.root.rotation.y=.39
    const j=azra.joints
    j.chest.rotation.set(.077+.15*lean+.02*Math.sin(u*2),.15,-.09*lean)
    j.head.rotation.set(.125+.14*lean-.19*lift,.20-.31*lift,-.14*lean+.042*Math.sin(2.14*u))
    j.arm1.rotation.set(-.83+.14*point,-.22,.18)
    j.elbow1.rotation.set(-.41+.23*point,.21,.1)
    j['arm-1'].rotation.x=-.37
    const glance=stitched?ramp(t,7.6,10.3):0
    const expr=azra.skin.morphTargetInfluences
    const blink=Math.max(bob(u,2.9,.146),bob(u,6.44,.146),bob(u,10.21,.168),bob(u,14.42,.14),bob(u,17.86,.196))
    expr[0]=expr[1]=Math.max(blink,kind==='dawn'?1-ramp(t,.15,.54):0)
    expr[2]=.36+.56*lean
    expr[3]=.43+.18*Math.cos(u*2.3)+.26*lift
    expr[5]=stitched?.1+.9*glance:echo?.17:0
    expr[6]=echo?.35*ramp(u,1,2):.12
    azra.skin.material.userData.gaze.value.set(expr[0],expr[1],.48+.13*Math.sin(u*.85),-.86+.89*lift)
    azra.tails.pose(u,.16,.14*Math.sin(u))
    box.root.visible=!home
    box.pose(t,beats)
    wick.root.visible=home
    if(home){
      wick.root.scale.setScalar(.41)
      wick.root.position.set(.35-.345*lift,.8502+.4278*lift+.022*Math.sin(4*t)*lift,.472-.135*lift)
      wick.root.rotation.set(.15*(1-lift),-.98-.17*lift,.07*lift*Math.sin(4*t))
      wick.pose(.18*(1-lift)+.37*lift*Math.sin(11*t),.03+.94*lift,lift?u:0)
      wick.skin.skeleton.bones[2].rotation.x+=1.30*(1-lift)
      wick.sleep(1-(stitched?ramp(time,6.35,7.3):0))
      wick.heart.emissiveIntensity=stitched?Math.min(3.3,ramp(t,6.02,6.78)*(2.1+Math.sin(7*t))):.01

    }

    const show=edit?1:stitched?1-ramp(t,0,3.65):0
    const clock=stitched?ramp(time,.05,2.5):0
    hoop.root.visible=home
    hoop.root.position.set(mix(-.11,.04,show),mix(.676,1.04,show),mix(.61,.96,show))
    hoop.root.rotation.x=mix(-1.51,-.12,show)
    hoop.root.scale.setScalar(.48+.22*show)
    hoop.pose(t,stitched||edit?take.stitches:0,null,clock)
    const transfer=ramp(time,3.05,6.64)
    knot.visible=thread.visible=spots.visible=stitched&&time>=3.05&&time<7.38
    shimmer.intensity=0
    if(knot.visible){
      wick.skin.updateWorldMatrix(true,false)
      const to=V(-.001,.146,.074).applyMatrix4(wick.skin.matrixWorld)
      const from=V(-.11,.715,.61)
      knot.position.lerpVectors(from,to,transfer)
      knot.position.y+=.245*Math.sin(transfer*Math.PI)
      knot.position.z+=.095*Math.sin(transfer*Math.PI)
      knot.quaternion.slerpQuaternions(liftOff,upright,ramp(time,3.05,4.5))
      knot.rotateZ(-TAU*transfer)
      knot.scale.setScalar((1-.63*transfer)*(1-ramp(time,6.45,7.38)))
      knot.material.emissiveIntensity=.8+2.3*transfer
      shimmer.position.copy(knot.position);shimmer.position.z+=.045
      shimmer.intensity=.23*ramp(t,3,3.8)*(1-ramp(t,6.4,7.38))
      const attr=thread.geometry.attributes.position
      for(let i=0;i<129;i++){
        const a=transfer*mix(ramp(t,5,6.54),1,i/128)
        scratch.lerpVectors(from,to,a)
        attr.setXYZ(i,scratch.x+.005*Math.sin(a*63),scratch.y+.245*Math.sin(a*Math.PI),scratch.z+.095*Math.sin(a*Math.PI))
      }
      attr.needsUpdate=true
      for(let i=0;i<54;i++){
        const angle=i*2.4+t
        const d=(.055+.019*(i%5))*Math.sin(Math.PI*transfer)
        bead.position.copy(knot.position)
        bead.position.x+=Math.cos(angle)*d;bead.position.y+=Math.sin(angle)*d
        bead.position.z+=d*.5*Math.cos(i)
        bead.scale.setScalar(Math.sin(Math.PI*transfer)*(.5+.4*Math.sin(t*4+i)))
        bead.updateMatrix();spots.setMatrixAt(i,bead.matrix)
      }
      spots.instanceMatrix.needsUpdate=true
    }
    edge.color.setHex(home?0xff9d4a:0x7bdfff)
    edge.intensity=home?2.7+1.9*lift:3.6
    const ratio=Math.max(1,1.18/camera.aspect)
    const near=kind==='dawn'?1-ramp(t,1,7.2):echo?.42*ramp(t,1.33,3.2):0
    const tight=home?edit?1:stitched?1-ramp(time,.15,4):0:0
    const pull=stitched?ramp(time,18.5,24):0
    const two=stitched?ramp(t,6.6,10.8)*(1-pull):0
    camera.position.set(-.04-.21*near-.11*two,1.425-.094*near-.13*two, (2.93-2.07*near-.58*tight-1.03*two+1.35*pull)*ratio)
    camera.lookAt(-.08-.33*near-.137*two+.12*tight,1.034+.185*near+.105*two,.16-.14*near+.8*tight)
    if(tight){
      camera.position.x+=.08*tight;camera.position.y-=.24*tight
      camera.position.z+=.43*tight
      camera.lookAt(-.08+.12*tight,1.034+.026*tight,.16+.8*tight)
    }
    if(stitched){
      const focus=ramp(t,2.44,3.95)*(1-ramp(t,6.1,8.4))
      const close=V(.18,1.23,1.88)
      camera.position.lerp(close,focus)
      if(focus>0)camera.lookAt(mix(-.08-.137*two+.12*tight,.087,focus),mix(1.034+.026*tight+.105*two,.834,focus),mix(.16+.8*tight,.46,focus))
    }
    camera.updateMatrixWorld()
    if(u!==portrait.last){renderer.shadowMap.needsUpdate=true;portrait.last=u}
    renderer.render(scene,camera)
  }
  function leave(){
    if(azra.root.parent!==stage.scene)stage.scene.add(azra.root,wick.root)
    wick.root.rotation.set(0,0,0);wick.root.scale.setScalar(1)
    renderer.shadowMap.needsUpdate=true
  }
  function keyPosition(){
    scratch.set(-.101,.785,.468).project(camera)
    return [(1+scratch.x)*innerWidth/2,(1-scratch.y)*innerHeight/2]
  }
  return {portrait,leave,position,keyPosition}
}
