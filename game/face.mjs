// Replacement expressions on the underlying sculpt. All coordinates in bind space.
import * as T from 'three'
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const bell=(t,a,b,c)=>smooth(a,b,t)*(1-smooth(b,c,t))
const pulse=(t,a,d)=>bell(t,a-.085,a,a+d)
export function expressions(geo){
  const pos=geo.attributes.position
  const names=['leftLid','rightLid','leftBrow','rightBrow','look','hope','surprise']
  const modes=names.map(n=>{
    const attr=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3);attr.name=n;return attr
  })
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=modes
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    // Round the last few millimetres of the casting without changing the
    // cheekbones, the throat, the collar or the proportions above her lips.
    if(y>.762&&y<.811&&z>.022){
      const soft=smooth(.762,.769,y)*(1-smooth(.775,.803,y))*smooth(.022,.058,z)
      const centre=1-smooth(.008,.037,Math.abs(x))
      pos.setXYZ(i,x*(1+.106*soft*centre),y+.0038*soft*centre,z-.0016*soft*centre)
    }
    if(y<.773||y>.912||z<.052)continue
    const side=x<0?0:1,s=side?1:-1,a=Math.abs(x)
    const mask=smooth(.054,.078,z)*(1-smooth(.096,.11,z))
    const dy=y-(.856+side*.001)
    const eye=mask*(1-smooth(.016,.03,Math.abs(a-.043)))*(1-smooth(.009,.026,Math.abs(dy)))
    modes[side].setXYZ(i,0,-(.003+dy)*eye*.44,-.001*eye)
    const brow=mask*(1-smooth(.013,.034,Math.abs(a-.039)))*(1-smooth(.005,.019,Math.abs(y-.878-.25*(a-.039))))
    modes[side+2].setXYZ(i,0,brow*(.009-.119*(a-.04)),.0015*brow)
    const mouth=mask*(1-smooth(.012,.034,a))*(1-smooth(.004,.018,Math.abs(y-.796)))
    modes[5].setXYZ(i,.079*x*mouth,(a-.003)*.122*mouth,.001*mouth)
    modes[6].setXYZ(i,-.11*x*mouth,-.003*mouth*(1-smooth(.793,.799,y)),.001*mouth)
  }
}
// Paint the replacement eyes in rest coordinates so the gaze follows the skull.
// Preserve the source lash line and tear ducts outside the painted aperture.
export function glassEyes(mat){
  const look=mat.userData.gaze={value:new T.Vector4()}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.gaze=look
    shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;')
    shader.fragmentShader='varying vec3 localPoint; uniform vec4 gaze;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(localPoint.y>.83 && localPoint.y<.881 && localPoint.z>.057){
      float side=step(0.,localPoint.x);
      vec2 p = vec2(localPoint.x-mix(-.043,.044,side),localPoint.y-mix(.856,.858,side));
      float closeEye=mix(gaze.x,gaze.y,side);
      float radial=length(p/vec2(.020,.0118));
      vec2 irisPos=p-vec2(.0068*gaze.z,.0006+gaze.w*.003);
      float r=length(irisPos)/.0094;
      float spokes=sin(atan(irisPos.y,irisPos.x)*36.+r*2.);
      vec3 amber=mix(vec3(.018,.007,.004),vec3(.22,.07,.017),(.53+.11*spokes-.35*irisPos.y/.01)*smoothstep(.38,.62,r));
      amber*=1.-.84*smoothstep(.70,.99,r);
      vec3 eyeColor=mix(amber,vec3(.87,.77,.64),smoothstep(.94,1.03,r));
      eyeColor+=vec3(1.4,1.2,.98)*(1.-smoothstep(.0008,.0017,length(irisPos-vec2(-.003,.0036))));
      eyeColor+=vec3(.48)*(1.-smoothstep(.00035,.00087,length(irisPos-vec2(.004,-.001))));
      eyeColor*=1.-.38*smoothstep(.6,1.1,radial);
      float arch=.0098-.009*pow(min(1.,abs(p.x)/.022),2.);
      float lid=mix(arch,-.014,closeEye);
      vec3 flesh=vec3(.45,.17,.069)*(1.-.33*radial);
      eyeColor=mix(eyeColor,flesh,smoothstep(lid-.001,lid+.001,p.y));
      float seam=mix(arch,-.005+.004*pow(min(1.,abs(p.x)/.022),2.),closeEye);
      eyeColor=mix(eyeColor,vec3(.027,.009,.003),1.-smoothstep(.0007,.0020,abs(p.y-seam)));
      float coverage=(1.-smoothstep(.92,1.17,radial))*smoothstep(.057,.071,localPoint.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,eyeColor,coverage);
    }`)
  }
}
export function performFace(skin,t,beat){
  const v=skin.morphTargetInfluences
  if(beat==='listen'){
    const blink=Math.max(1-smooth(.28,.55,t),pulse(t,2.42,.16),pulse(t,5.66,.19),pulse(t,7.3,.13))
    v[0]=blink;v[1]=Math.max(blink,1-smooth(.38,.62,t))
    v[2]=.42+.58*bell(t,.54,1.45,3)-.25*bell(t,3.2,4.5,5.1)
    v[3]=.32+.64*bell(t,2.45,3,4.6)+.5*smooth(5.65,5.9,t)
    v[4]=-.68+1.54*smooth(1.16,1.38,t)-1.4*smooth(4,4.18,t)+.79*smooth(5.66,5.85,t)
    v[5]=.26+.74*smooth(5.9,6.5,t);v[6]=bell(t,1.27,2.02,3.13)
  }else{
    v[0]=v[1]=Math.max(pulse(t,.33,.12),pulse(t,2.08,.19),pulse(t,3.92,.1))
    v[2]=.4+.46*bell(t,.04,1.38,2.16)
    v[3]=.17+.78*smooth(.5,.96,t)
    v[4]=.54-1.37*smooth(.45,1.08,t)+.69*smooth(2.29,3.3,t)
    v[5]=smooth(2.4,3.62,t);v[6]=bell(t,.2,1.48,2.41)
  }
  skin.material.userData.gaze.value.set(v[0],v[1],v[4],beat==='listen'?-.58+.9*smooth(5,5.95,t):-.34)
}
