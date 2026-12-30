// Azra's loose pieces. All mesh bind positions use +X as distance from a
// pinned root. Sweep them along unit length tangents instead of scaling
// the meshes, so the stitches keep their spacing as the wind changes.
import * as T from 'three';

const {sin,cos,PI}=Math, TAU=2*PI;
const clamp=T.MathUtils.clamp;
const V=(...p)=>new T.Vector3(...p);

// Tile a small over/under weave, shared by the two sailcloth panels.
function flax() {
  const pixels=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++) for(let i=0;i<64;i++){
    const x=i*TAU/8,y=j*TAU/8;
    const yarn=((i>>3)^(j>>3))&1 ? sin(x*.5) : sin(y*.5);
    const l=clamp(161+82*Math.abs(yarn)+12*sin(i*321+j*123.7),0,255);
    const k=4*(j*64+i);
    pixels[k]=pixels[k+1]=pixels[k+2]=l;
    pixels[k+3]=255;
  }
  const map=new T.DataTexture(pixels,64,64);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function bundle(parent,name,span,material) {
  const vertices=[],indices=[],colors=[],uvs=[];
  function point(x,y,z,color) {
    vertices.push(x,y,z);
    colors.push(color.r,color.g,color.b);
    uvs.push(x*22,y*22);
  }
  // Variable-radius tubes with a fixed guide axis per strand.
  function cable(steps,sides,line,radius,tone,guide=V(0,0,1)) {
    const base=vertices.length/3;
    const c=new T.Color(tone);
    for(let j=0;j<=steps;j++) {
      const u=j/steps, center=line(u);
      const axis=line(Math.min(1,u+.0001)).sub(line(Math.max(0,u-.0001))).normalize();
      const across=axis.clone().cross(guide).normalize();
      const normal=axis.clone().cross(across);
      const r=radius(u);
      for(let k=0;k<sides;k++){
        const angle=TAU*k/sides;
        const p=center.clone().addScaledVector(across,r*cos(angle)).addScaledVector(normal,r*sin(angle));
        point(p.x,p.y,p.z,c);
        if(j>0) {
          const a=base+(j-1)*sides+k,b=base+(j-1)*sides+(k+1)%sides;
          indices.push(a,b,a+sides,b,b+sides,a+sides);
        }
      }
    }
  }
  function patch(nx,ny,surface,tint) {
    const base=vertices.length/3;
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const u=i/nx,v=j/ny,p=surface(u,v);
      point(p.x,p.y,p.z,tint(u,v));
      if(i&&j) {
        const a=base+(nx+1)*j+i;
        indices.push(a-nx-2,a-nx-1,a,a,a-1,a-nx-2);
      }
    }
  }
  function bind(){
    const geometry=new T.BufferGeometry();
    const position=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',position);
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const normal=geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    const originalNormals=normal.array.slice();
    const bindPositions=position.array.slice();
    geometry.boundingSphere=new T.Sphere(V(),span+.19);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);

    const resolution=52;
    const frame=Array.from({length:resolution+1},()=>new Float32Array(9));
    const step=span/resolution;
    // Rotation order Z then Y. Use the same analytic path for forward
    // playback, still-frame poses and backwards scrubbing.
    return function deform(angles) {
      let x=0,y=0,z=0;
      for(let i=0;i<=resolution;i++) {
        const [pitch,yaw]=angles(i/resolution);
        const cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
        const a=frame[i];
        a[0]=x; a[1]=y; a[2]=z;
        a[3]=-sp*cy; a[4]=cp; a[5]=-sp*sy;
        a[6]=-sy; a[7]=0; a[8]=cy;
        x+=step*cp*cy; y+=step*sp; z+=step*cp*sy;
      }
      for(let i=0;i<vertices.length;i+=3) {
        const s=clamp(bindPositions[i]/step,0,resolution), lo=Math.min(resolution-1,s|0);
        const a=frame[lo],b=frame[lo+1],v=s-lo,u=1-v;
        const across=bindPositions[i+1],depth=bindPositions[i+2];
        for(let j=0;j<3;j++) position.array[i+j]=
          u*(a[j]+a[j+3]*across+a[j+6]*depth)+
          v*(b[j]+b[j+3]*across+b[j+6]*depth);
        // Rotate smooth bind normals with the local tangent. The unit
        // frame naturally preserves the plait, stitch and sail contours.
        const nx=originalNormals[i],ny=originalNormals[i+1],nz=originalNormals[i+2];
        const ax=u*a[3]+v*b[3],ay=u*a[4]+v*b[4],az=u*a[5]+v*b[5];
        const bx=u*a[6]+v*b[6],bz=u*a[8]+v*b[8];
        normal.array[i]=ay*bz*nx+ax*ny+bx*nz;
        normal.array[i+1]=(az*bx-ax*bz)*nx+ay*ny;
        normal.array[i+2]=-ay*bx*nx+az*ny+bz*nz;
      }
      position.needsUpdate=normal.needsUpdate=true;
    };
  }
  return {cable,patch,bind};
}

function plait(parent,cloth) {
  const hair=bundle(parent,'Three interlaced locks',.53,
    new T.MeshStandardMaterial({vertexColors:true,roughness:.52,side:T.DoubleSide}));
  const knot=bundle(parent,'Bound wool',.53,cloth);
  // A figure-eight crossing gives alternate over/under passes. Each lock
  // takes turns at the left, right and middle of the plait.
  for(let i=0;i<3;i++) {
    function lock(t) {
      const phase=TAU*(2.08*t+i/3), scale=1-.27*t;
      return V(.399*t,.0175*scale*sin(phase),.0105*scale*sin(2*phase));
    }
    const radius=t=>(.016-.004*t)*(1-.44*t**16);
    hair.cable(84,9,lock,radius,[0x17121b,0x211a22,0x0d1019][i]);
    for(let j=0;j<3;j++){
      const strand=t=>{
        const a=TAU*j/3+.31*sin(23*t+i);
        return lock(t).add(V(0,cos(a)*radius(t),sin(a)*radius(t)));
      };
      hair.cable(66,4,strand,t=>.00075*sin(PI*t)**.3,0x332834);
    }
  }
  // Flared tufts escaping below the knot. A few short strands split
  // away from the heavier locks where the silhouette catches rim light.
  for(let i=0;i<16;i++){
    const a=TAU*i/16, outer=i%2;
    const length=i===0 ? .14 : .092+.039*cos(i*1.2);
    const tuft=t=>{
      const fan=(.007+.019*sin(2*t))*(outer?1.45:1);
      return V(.39+length*t,fan*cos(a)-.034*t*t,.81*fan*sin(a)+.009*sin(t*PI));
    };
    hair.cable(13,outer?4:7,tuft,t=>(outer ? .0012 : .013)*(1-.99*t*t),i%3===0?0x221622:0x100f16);
  }
  hair.cable(16,10,t=>V(.362+.047*t,0,0),()=>.018,0x170f17);
  knot.cable(58,6,t=>{
    const a=t*TAU*4.4, r=.0205+.0018*sin(7*a);
    return V(.368+.039*t+.002*sin(a),r*cos(a),r*sin(a));
  },()=>.0066,0xb33925,V(1,0,0));
  knot.cable(16,6,t=>V(.367+.041*t,.022*sin(t*PI),.023*cos(t*PI)),()=>.0045,0xd04d2a);
  return [hair.bind(),knot.bind()];
}

function flap(parent,front,cloth) {
  const length=front ? .51 : .392;
  const panel=bundle(parent,front?'Sailcloth':'Folded lining',length,cloth);
  const base=new T.Color(front?0xb23920:0x7b1a1b);
  const offset=front ? .006 : -.04;
  function surface(u,v) {
    const width=(.049+.033*sin(PI*.93*u))*(1-.56*u**4);
    const tip=(front ? .084 : .049)*v*u**3;
    const scallop=.0016*sin(83*u+.24)*sin(135*u)*u;
    const fray=.0022*sin(118*v)*u**7;
    const z=offset*u+.015*sin(v*7+u*3)*sin(.4+2*u)+.004*sin(18*v-2*u);
    return V(length*u-tip-Math.abs(fray),(v*2-1)*(width+scallop),z);
  }
  panel.patch(54,18,surface,(u,v)=>{
    const wear=(Math.abs(v-.5)>.43 ? .28 : 0)+.15*cos(u*17+v*23)+.095*sin(61*u+13*v);
    return base.clone().multiplyScalar(1+wear);
  });
  for(const edge of [0,1]) {
    panel.cable(50,5,t=>surface(t,edge),()=>.0022,front?0x8f2b1d:0x681220);
    for(let i=1;i<22;i++) {
      const s=i/22+.003*sin(9*i);
      panel.cable(5,4,t=>{
        const p=surface(s+.012*t,edge+(edge?-.086:.086)*t);
        p.z+=.002+.001*sin(PI*t);
        return p;
      },()=>.00114,i%5===1?0xbf6a40:0xf4c77c);
    }
  }
  for(let i=0;i<20;i++) {
    const v=(i+.4)/20;
    const len=.003+.011*(.5+.5*cos(21*i));
    panel.cable(4,4,t=>surface(.987,v).add(V(len*t,(-.004+.004*sin(i))*t,.003*cos(4*t+i))),
      t=>.001*(1-.92*t),i%3?0xbf472f:0xe28052);
  }
  return panel.bind();
}

export function makeTails() {
  const braid=new T.Group(), scarf=new T.Group();
  braid.name='Azra • plait';
  scarf.name='Azra • sailcloth';
  const weave=flax();
  const cloth=new T.MeshStandardMaterial({
    color:0xffffff,roughness:.96,vertexColors:true,side:T.DoubleSide,
    map:weave,bumpMap:weave,bumpScale:.00045
  });
  const locks=plait(braid,cloth);
  const long=flap(scarf,true,cloth), short=flap(scarf,false,cloth);
  let lastTime,lastWind,lastSpeed;
  function pose(t=0,wind=1,verticalSpeed=0) {
    if(t===lastTime && wind===lastWind && verticalSpeed===lastSpeed)return;
    lastTime=t; lastWind=wind; lastSpeed=verticalSpeed;
    const breeze=clamp(wind,0,1.5);
    const fall=Math.tanh(-verticalSpeed*.47);
    const pull=clamp(1-breeze,0,1);
    const lift=fall*.84;
    const hairFrame=u=>[
      -.14+.44*sin(u*5.51-.98)+lift*(.43+.57*u)-pull*1.19*Math.sqrt(u)
        +breeze*(.21*sin(t*3.7-5*u)+.09*sin(t*7-7*u))*u,
      -.26+.175*sin(3*u+t*2.2)*u
    ];
    for(const apply of locks)apply(hairFrame);
    function sail(u,phase) {
      const arc=.1-.93*u-.26*phase-pull*(1.02-.67*u)*Math.sqrt(u);
      const bow=breeze*(.31*sin(4.8*t-6*u+phase)+.12*sin(9*t-8*u))*u;
      return [
        clamp(arc+lift*(.60+.4*u)+bow,-1.69,1.18),
        -.31-phase*.27+.175*sin(4*t-6*u)*u
      ];
    }
    long(u=>sail(u,0));
    short(u=>sail(u,1));
  }
  pose(0);
  return {braid,scarf,pose};
}

