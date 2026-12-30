import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// The origin of the flutter rig is the top of the saddle. The wing roots
// are behind the dome of the head. Use depth as well as lateral distance
// to distinguish the cheek feathers and the tips of the forked tail.
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export async function makeWick(){
  const src=await new GLTFLoader().loadAsync('/game/assets/wick.glb')
  let asset
  src.scene.updateMatrixWorld()
  src.scene.traverse(m=>{if(m.isMesh)asset=m})
  return wickRig(asset.geometry.applyMatrix4(asset.matrixWorld),asset.material)
}
export function wickRig(geo,mat){
  const root=new T.Group(),skin=new T.SkinnedMesh(geo,mat)
  root.name='Wick • the starling mechanism'
  const bones=[]
  function joint(parent,x,y,z){
    const bone=new T.Bone()
    bone.position.set(x,y,z);(parent||skin).add(bone)
    bones.push(bone)
    return bone
  }
  const body=joint(null,0,0,0)
  const head=joint(body,0,.2,.015)
  const tail=joint(body,0,.098,-.076)
  const wings=[-1,1].map(s=>{
    const arm=joint(body,s*.099,.187,-.025)
    const wrist=joint(arm,s*.144,.044,-.019)
    const tips=joint(wrist,s*.102,-.018,-.026)
    return {s,arm,wrist,tips}
  })
  const pos=geo.attributes.position,n=pos.count
  const ids=new Uint16Array(n*4),ws=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.abs(x)
    const wing=(x<0?3:6),k=i*4
    if(r>.066 && y>.099 && (z<.035||r>.09)){
      const a=S(.077,.12,r)*(1-S(.207,.254,y)*(1-S(.068,.119,r)))*(1-S(.005,.041,z))
      const b=S(.209,.276,r),c=S(.325,.42,r)
      ids[k+1]=wing;ids[k+2]=wing+1;ids[k+3]=wing+2
      ws[k]=1-a;ws[k+1]=a*(1-b);ws[k+2]=b*(1-c);ws[k+3]=c
      if(a<1&&y>.176){
        const h=S(.179,.236,y)*(1-a)*(1-S(.053,.09,r))
        ids[k+2]=1;ws[k+2]=h;ws[k]-=h
      }
    }else{
      const h=S(.179,.236,y),f=(1-S(.07,.118,y))*(1-S(-.071,-.035,z))
      ids[k+1]=1;ids[k+2]=2;ws[k]=1-h-f;ws[k+1]=h;ws[k+2]=f
    }
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4))
  skin.bind(new T.Skeleton(bones));skin.frustumCulled=false
  skin.scale.setScalar(2.58);skin.position.set(0,-.65,.218)
  skin.castShadow=skin.receiveShadow=true
  root.add(skin)
  const seat=new T.Mesh(new RoundedBoxGeometry(.383,.067,.236,3,.032),new T.MeshStandardMaterial({color:0x71291e,roughness:.71}))
  seat.position.set(0,-.0335,-.035);root.add(seat)
  const frame=new T.Mesh(new RoundedBoxGeometry(.354,.089,.222,2,.032),new T.MeshStandardMaterial({color:0xbb7340,metalness:.61,roughness:.33}))
  frame.position.set(0,-.096,-.016);root.add(frame)
  // Emission follows the copper glass in the surface, not a separate billboard.
  const heart={emissiveIntensity:1},pulse={value:1},wake={value:1}
  Object.defineProperty(heart,'emissiveIntensity',{set(v){pulse.value=v},get(){return pulse.value}})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.beat=pulse
    shader.uniforms.awake=wake
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
    shader.fragmentShader='varying vec3 rest;uniform float beat,awake;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 eye=rest.xy-vec2(rest.x<0.?-.040:.033,.242);
      float shadeEye=(1.-smoothstep(.014,.0175,length(eye)))*smoothstep(.062,.076,rest.z);
      float edge=eye.y+.004-10.*eye.x*eye.x;
      float split=smoothstep(.00045,.0012,abs(edge));
      vec3 lid=mix(vec3(.007,.003,.0015),vec3(.033,.107,.117),split);
      lid+=vec3(.4,.17,.035)*(1.-smoothstep(.0003,.00082,abs(edge-.00165)));
      diffuseColor.rgb=mix(diffuseColor.rgb,lid,shadeEye*(1.-smoothstep(abs(edge)*38.,abs(edge)*38.+.14,awake)));
      float filterLamp=(1.-smoothstep(.024,.036,length(rest.xy-vec2(-.001,.147))))*smoothstep(.045,.06,rest.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.028,.033),filterLamp*(1.-awake));
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 iris=rest.xy-vec2(rest.x<0.?-.040:.033,.242);
      if(rest.z>.065 && length(iris)<.015){
        float glint=1.-smoothstep(.0016,.0032,length(iris-vec2(-.004,.005)));
        glint+=.57*(1.-smoothstep(.0007,.0016,length(iris-vec2(.004,.001))));
        totalEmissiveRadiance+=vec3(1.3,1.22,1.12)*glint*awake;
      }
      float radius=length(rest.xy-vec2(-.001,.147));
      float glow=(1.-smoothstep(.008,.031,radius))*smoothstep(.043,.065,rest.z);
      totalEmissiveRadiance+=glow*beat*vec3(1.,.41,.067)*(.45+diffuseColor.r);
    `)
  }
  function pose(flap,spread,t){
    wake.value=1
    const fold=1-spread
    for(const {s,arm,wrist,tips} of wings){
      arm.rotation.order='YXZ';arm.rotation.y=s*.54*fold
      arm.rotation.z=s*(.81*flap-.17*fold)
      wrist.rotation.order='YXZ';wrist.rotation.y=s*.79*fold
      wrist.rotation.z=s*(.29*flap-.23*fold-.061*Math.sin(t*11))
      tips.rotation.z=s*(-.074*Math.cos(t*11)+.08*flap)
    }
    head.rotation.order='YXZ'
    head.rotation.set(-.093+.068*Math.sin(t*3.42)-flap*.081,.29+.119*Math.sin(t*2.37),.11*Math.sin(t*3))
    tail.rotation.x=.18-.27*flap
    tail.rotation.z=.12*Math.sin(t*3.4)
  }
  pose(0,1,0)
  return {root,heart,pose,skin,sleep(amount){wake.value=1-amount;head.rotation.x+=amount*.36;head.rotation.z-=amount*.12}}
}
