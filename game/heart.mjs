// A new heart for Wick. All distances are in hoop-local coordinates.
// Port zero is twelve o'clock, then clockwise. Tie off in the first hole.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI,sin,cos}=Math, turn=PI*2, radius=.296;
const polar=(r,a,z=0)=>new T.Vector3(r*sin(a),r*cos(a),z);
export const points=Object.freeze(Array.from({length:5},(_,i)=>{
  const {x,y}=polar(radius,i*turn/5);
  return Object.freeze({x,y});
}));
export const sequence=Object.freeze([0,2,4,1,3,0]);
export function advance(count,index) {
  return count>=0 && count<sequence.length && sequence[count]===index ? count+1 : count;
}

function randomness(){
  let n=87123;
  return ()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
}

function texture(n,fn) {
  const pixels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const k=(j*n+i)*4;
    const shade=T.MathUtils.clamp(Math.round(fn(i,j)),0,255);
    pixels[k]=pixels[k+1]=pixels[k+2]=shade;
    pixels[k+3]=255;
  }
  const map=new T.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

function colorize(g,color){
  const n=g.attributes.position.count;
  const colors=new Float32Array(3*n),c=new T.Color(color);
  for(let i=0;i<n;i++)c.toArray(colors,3*i);
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  return g;
}

function join(parts){
  const g=mergeGeometries(parts);
  for(const p of parts)p.dispose();
  return g;
}

function cradle(node){
  const metal=[],needlework=[],rnd=randomness();
  const gold=0xffcf7b,honey=0xd59241,bronze=0x9c592f,dark=0x512e22;
  const ring=(x,y,z,r,w,c,n=96,parts=metal)=>{
    parts.push(colorize(new T.TorusGeometry(r,w,6,n).translate(x,y,z),c));
  };
  const turnProfile=(x,y,profile,c,n)=>{
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),n);
    metal.push(colorize(g.rotateX(PI/2).translate(x,y,0),c));
  };
  const cut=(p,w,h,d,c,a=0)=>{
    metal.push(colorize(new T.BoxGeometry(w,h,d).rotateZ(-a).translate(p.x,p.y,p.z),c));
  };
  function silk(path,r,c,steps=12){
    const curve=new T.CatmullRomCurve3(path);
    needlework.push(colorize(new T.TubeGeometry(curve,steps,r,4,false),c));
  }

  // Turned gilded bezel, burnished high edges, blackened recesses and
  // interrupted machine knurling around the outermost edge.
  turnProfile(0,0,[[.428,-.048],[.489,-.048],[.499,-.034],[.499,.018],
    [.49,.032],[.482,.033],[.479,.026],[.45,.026],[.444,.035],[.43,.035],
    [.424,.028],[.424,-.043],[.428,-.048]],honey,96);
  ring(0,0,.031,.486,.005,gold);
  ring(0,0,.026,.47,.004,dark);
  ring(0,0,.031,.449,.0034,gold);
  ring(0,0,.032,.432,.0068,gold);
  ring(0,0,.008,.498,.0018,bronze);
  for(let i=0;i<100;i++){
    const a=turn*i/100;
    cut(polar(.46,a,.028),i%5 ? .0038:.006,i%5?.009:.016,.003,
      i%5===0?gold:bronze,a);
  }
  for(let i=0;i<10;i++){
    const a=i*turn/10;
    const {x,y}=polar(.463,a);
    turnProfile(x,y,[[.001,.025],[.017,.026],[.017,.034],[.012,.04],[0,.041]],bronze,14);
    ring(x,y,.038,.012,.0019,gold,14);
    cut(new T.Vector3(x,y,.041),.018,.003,.001,dark,rnd()*PI);
  }

  // Felt is pressed into the hoop and darkens near the rim. Color noise
  // lives in UVs so the grain travels with the cloth in every camera.
  const felt=texture(512,(i,j)=>{
    const twill=sin(.94*i+.12*j)*sin(1.02*j-.04*i);
    return 151+86*rnd()+24*twill+9*sin(i*.055+j*.093)+7*sin(i*.212-j*.08);
  });
  const face=new T.CircleGeometry(.43,96);
  const plush=node('Midnight felt',face,new T.MeshStandardMaterial({
    color:0x213854,roughness:.96,map:felt,bumpMap:felt,bumpScale:.0018,
    emissive:0x071121
  }));
  plush.position.z=.009;
  const backing=node('Backing board',new T.CircleGeometry(.49,72),new T.MeshStandardMaterial({
    color:0x502a1e,roughness:.79
  }));
  backing.rotation.x=PI;
  backing.position.z=-.047;

  ring(0,0,.01,.417,.007,0x0b1827,96,needlework);
  ring(0,0,.012,.398,.0019,0x8d653b,96,needlework);
  // Frayed radial buttonhole stitches and little wheat motifs cue the
  // scale of the thread without tracing the answer to the puzzle.
  for(let j=0;j<76;j++){
    const a=j*turn/76;
    silk([polar(.385+.005*rnd(),a,.009),polar(.398,a+.007,.016),
      polar(.407,a+.014,.009)],.00185,j%4===0?0xebc186:0x986847,4);
  }
  for(let i=0;i<5;i++){
    const angle=(i+.5)*turn/5;
    for(const sign of [-1,1]){
      silk([polar(.282,angle,.011),polar(.325,angle+sign*.105,.013),
        polar(.364,angle+sign*.25,.012),polar(.353,angle+sign*.33,.011)],
        .0022,0x9c6b43);
      silk([polar(.285,angle,.011),polar(.332,angle+sign*.048,.013),
        polar(.37,angle,.012)],.0021,0xe8bd80);
      for(let j=0;j<3;j++){
        const a=angle+sign*(.107+.039*j);
        const r=.325+.014*j;
        silk([polar(r,a,.011),polar(r+.019,a-.016*sign,.013),
          polar(r+.027,a-.04*sign,.011)],.00245,0xbb864a,5);
      }
    }
    const p=polar(.329,angle,.013);
    cut(p,.014,.014,.003,gold,angle+PI/4);
  }

  // Rolled grommets. A dark inset cavity and scattered chisel marks keep
  // the working holes legible even when the rear bench is very bright.
  for(const {x,y} of points){
    ring(x,y,.011,.039,.006,0x0c1825,24,needlework);
    const hole=new T.CircleGeometry(.023,24).translate(x,y,.0102);
    needlework.push(colorize(hole,0x080913));
    turnProfile(x,y,[[.017,.01],[.038,.011],[.04,.018],[.037,.028],
      [.029,.033],[.021,.032],[.016,.027],[.016,.012]],honey,26);
    ring(x,y,.026,.037,.0027,gold,28);
    ring(x,y,.032,.021,.0024,bronze,24);
    for(let j=0;j<8;j++){
      const a=j*turn/8+.08*rnd();
      const q=polar(.029,a,.032).add(new T.Vector3(x,y,0));
      cut(q,.0028,.006,.0018,rnd()>.3?bronze:gold,a);
    }
  }
  const wear=texture(128,(u,v)=>184+55*rnd()+10*sin(v*9+.18*u)+(rnd()<.027?-90:0));
  node('Worn brass and star ports',join(metal),new T.MeshStandardMaterial({
    vertexColors:true,map:wear,bumpMap:wear,bumpScale:.0007,
    metalness:.63,roughness:.36,emissive:0x2d1707
  }));
  node('Embroidered wheat',join(needlework),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.86
  }));
}

// Each section is plied from three helices around a bowed cord. Crossings
// alternate high and low on consecutive traversals of the same stitch.
function yarn(node){
  const ends=[0],parts=[];
  const colors=[0xc40c24,0xff362c,0x9f0b25];
  const wool=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.79,emissive:0x660608,emissiveIntensity:.43
  });
  function thread(a,b,free=false){
    const L=Math.hypot(b.x-a.x,b.y-a.y);
    const dx=(b.x-a.x)/L,dy=(b.y-a.y)/L;
    const path=Array.from({length:75},(_,i)=>{
      const u=i/74;
      const bend=(free?-.032:.002)*sin(PI*u);
      const z=free ? .054+.021*sin(PI*u):.051+.02*sin(turn*u);
      return new T.Vector3(a.x+dx*u*L-dy*bend,a.y+dy*u*L+dx*bend,z);
    });
    return colors.map((c,j)=>{
      const ply=path.map((p,i)=>{
        const angle=turn*(8*i/74+j/3);
        const ripple=.0055*cos(angle);
        return new T.Vector3(p.x-ripple*dy,p.y+ripple*dx,p.z+.0055*sin(angle));
      });
      return colorize(new T.TubeGeometry(new T.CatmullRomCurve3(ply),74,.0059,5,false),c);
    });
  }
  let total=0;
  for(let i=0;i<sequence.length;i++){
    const p=points[sequence[i]];
    const section=i?thread(points[sequence[i-1]],p):[];
    if(i<5){
      section.push(colorize(new T.SphereGeometry(.0164,12,8).scale(1,1,1.26)
        .translate(p.x,p.y,.038),0xe81f21));
    }else{
      section.push(colorize(new T.TorusGeometry(.011,.0042,5,12)
        .rotateX(.54).translate(p.x,p.y,.058),0xff4d34));
    }
    for(const g of section)total+=g.index.count;
    parts.push(...section);
    ends.push(total);
  }
  const stitches=node('Scarlet plies',join(parts),wool);
  const guideLength=.56;
  const guide=node('Leading yarn',join(thread({x:0,y:0},{x:guideLength,y:0},true)),wool);
  return (count,tip,strength)=>{
    stitches.geometry.setDrawRange(0,ends[count]);
    stitches.visible=count!==0;
    wool.emissiveIntensity=.43+.92*strength;
    guide.visible=false;
    if(!tip||count===0||count===sequence.length)return;
    const p=points[sequence[count-1]],dx=tip.x-p.x,dy=tip.y-p.y;
    const d=Math.hypot(dx,dy);
    if(!Number.isFinite(d)||d<.007)return;
    guide.visible=true;
    guide.position.set(p.x,p.y,0);
    guide.rotation.z=Math.atan2(dy,dx);
    guide.scale.set(d/guideLength,Math.min(1,d/.16),1);
  };
}

function star(node){
  // An embossed garnet inset beneath the crossing yarn. Every facet meets
  // the thread's own intersection, rather than an arbitrary star outline.
  const geometry=new T.BufferGeometry(),pos=[0,0,.026],idx=[],rgb=[1,.49,.13];
  for(let i=0;i<10;i++){
    const odd=i%2===1;
    const r=odd?radius*(3-Math.sqrt(5))/2:radius-.036;
    const p=polar(r,turn*i/10,odd ? .016:.012);
    pos.push(p.x,p.y,p.z);
    rgb.push(1,odd ? .115:.014,odd ? .034:.006);
    idx.push(0,1+(i+1)%10,i+1);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(idx);
  return node('Returning pulse',geometry,new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,transparent:true,depthWrite:false
  }));
}

export function makeHeart(){
  const root=new T.Group();
  root.name='The heart loom';
  function node(name,geometry,material){
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial;
    root.add(mesh);
    return mesh;
  }
  cradle(node);
  const sew=yarn(node), jewel=star(node);
  const halo=texture(64,(u,v)=>{
    const r=((u-31.5)**2+(v-31.5)**2)/1024;
    return r>=1?0:255*(1-r)**4;
  });
  function haze(name,size,color){
    return node(name,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({
      map:halo,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      toneMapped:false
    }));
  }
  const bloom=haze('Warm light',.76,0xff370a);
  bloom.position.z=.079;
  const glow=haze('Eyelet glow',.231,0xffb23c);
  const cue=node('Next eyelet',new T.TorusGeometry(.048,.0028,6,32),
    new T.MeshBasicMaterial({color:0xffdf86,toneMapped:false}));
  function pose(t=0,count=0,tip=null,life=0) {
    count=T.MathUtils.clamp(Math.floor(count),0,sequence.length);
    const done=count===sequence.length;
    const power=done?T.MathUtils.clamp(life,0,1):0;
    const pulse=Math.max(Math.max(0,cos(turn*t))**9,.57*Math.max(0,cos(turn*(t-.28)))**13);
    const strength=power*(.54+.46*pulse);
    sew(count,tip,strength);
    jewel.visible=bloom.visible=power>0;
    jewel.material.opacity=power*(.76+.24*pulse);
    jewel.material.color.setRGB(1,.36+.47*pulse,.58);
    bloom.material.opacity=strength*.66;
    bloom.scale.setScalar(.75+.28*pulse);
    glow.visible=cue.visible=!done;
    if(!done){
      const p=points[sequence[count]],lift=.5+.5*sin(t*4.8);
      cue.position.set(p.x,p.y,.073);
      glow.position.set(p.x,p.y,.075);
      cue.scale.setScalar(1+.19*lift);
      glow.material.opacity=.29+.45*lift;
    }
  }
  pose();
  return {root,pose};
}
