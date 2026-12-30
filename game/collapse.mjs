// The hanging ferry. The left and right leaves share a breakaway seam.
// Clip time is the same absolute 0–4 seconds as rescue.mjs (no time accumulation).
import * as T from 'three';
import {batchPart} from './bridge.mjs';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const brass=0xcd944d, copper=0x87401f, blue=0x233a42, soot=0x121c23;
const cream=0xf6d791, rust=[0xb74528,0x893a26,0xb4532f,0x9c3620,0x99371c];
const axisX=1.949, axleY=1.71, half=.97, board=-3.204;
const {sin,cos,PI}=Math;
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const seed=()=>{
  let n=617;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
};

function hardware(group,paint,lamp,rnd) {
  const batches=[[],[]];
  function add(raw,color,light=false){
    batches[light?1:0].push(batchPart(raw,color));
  }
  function plate(x,y,z,w,h,d,color,r=0,tilt=0,light=false) {
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
    add(g.rotateZ(tilt).translate(x,y,z),color,light);
  }
  function pin(x,y,z,r,depth,tint,n=8){
    add(new T.CylinderGeometry(r,r,depth,n).rotateX(PI*.5).translate(x,y,z),tint);
  }

  // Deck height at rest is exactly 1.8. The front edge carries small
  // running lights, unpainted steel patch plates and bright worn corners.
  for(let i=0;i<8;i++){
    const x=-half+.12125+i*.2425;
    const dye=rust[Math.floor(rnd()*rust.length)];
    plate(x,.05,0,.235,.08,.774,dye,.012);
    for(const side of [-1,1]){
      plate(x,.085,side*.346,.21,.008,.028,i===0||i===7?brass:blue);
      plate(x,-.046,side*.354,.221,.11,.052,i%3===0?blue:copper,.012);
      pin(x-.068,-.035,side*.38,.017,.021,brass,6);
      if(i%2){
        plate(x+.025,-.042,side*.381,.124,.067,.012,soot);
        plate(x+.025,-.042,side*.39,.095,.04,.016,0xffc357,0,0,true);
      } else {
        for(let k=0;k<2;k++)plate(x+.012+k*.049,-.04,side*.386,.021,.079,.012,
          i===2?brass:cream,0,-.49);
      }
    }
    for(let j=0;j<8;j++){
      const onLip=j<5;
      const xpos=x+(rnd()-.5)*.18, tint=rnd()>.52?0x643727:0xc98751;
      if(onLip)plate(xpos,.031+rnd()*.038,.388,.011+.022*rnd(),.006,.002,tint,0,rnd()-.5);
      else plate(xpos,.0895,(rnd()-.5)*.56,.012,.001,.017+.049*rnd(),tint);
    }
  }
  for(const s of [-1,1]){
    plate(0,-.094,s*.351,1.94,.031,.071,brass,.006);
    plate(0,-.044,s*.288,1.94,.131,.069,soot,.008);
    pin(-half,0,s*.335,.051,.11,copper,14);
    pin(-half,0,s*.394,.032,.018,brass,6);
  }
  for(let i=-2;i<=2;i++)plate(i*.455,-.048,0,.061,.103,.546,blue,.009);
  // Split bus bars at the latch are visible when the leaves yaw.
  for(let j=-2;j<=2;j++)pin(half-.033,-.025,j*.118,.055,.074,j%2?brass:soot);
  batches.forEach((pieces,i)=>{
    const mesh=new T.Mesh(mergeGeometries(pieces),i?lamp:paint);
    mesh.name=i?'Amber edge lamps':'Painted deck and beams';
    mesh.castShadow=mesh.receiveShadow=!i;
    group.add(mesh);
    pieces.forEach(g=>g.dispose());
  });
}

// A length of stranded cable tears away from the middle seam and whips
// around its crimp. Its copper filaments rotate with the insulated end.
function tornWire(group,wire,copperMat){
  const crimp=new T.Group();
  crimp.name='Torn pendant';
  crimp.position.set(half-.327,-.086,.346);
  group.add(crimp);
  function strand(path,r) {
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    return new T.TubeGeometry(curve,10,r,5,false);
  }
  const sheath=strand([[0,0,0],[.076,-.085,.018],[.19,-.092,.041],[.283,-.058,.042]],.016);
  crimp.add(new T.Mesh(sheath,wire));
  const strands=[-1,0,1].map(v=>strand([
    [.275,-.059,.041],[.304,-.046+.009*v,.041],[.336,-.039+.028*v,.043+.017*v]
  ],.004));
  crimp.add(new T.Mesh(mergeGeometries(strands),copperMat));
  strands.forEach(g=>g.dispose());
  return crimp;
}

function leaf(parent,side,paint,rnd) {
  const mirror=new T.Group(), deck=new T.Group();
  mirror.name=side<0?'Port leaf':'Starboard leaf';
  mirror.scale.x=-side;
  parent.add(mirror);
  mirror.add(deck);
  const lamp=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,toneMapped:false});
  hardware(deck,paint,lamp,rnd);
  const crimp=tornWire(deck,new T.MeshStandardMaterial({color:soot}),
    new T.MeshStandardMaterial({color:0xe48847,metalness:.44}));
  const delay=side<0 ? .04 : .109,stop=.323,release=.465,angle=1.044;
  // The sliding hinge travels inboard as the deck folds down. This
  // leaves clearance for the lower spar at the fixed platform lip.
  const travel=.128;
  const x0=-axisX+half*cos(angle)+travel, y0=axleY-half*sin(angle);
  // Slight front twist as the catches bind. Project the fracture away
  // from the flight lane (+Z), with the scenery board as the lower stop.
  const gravity=26.4, rest=board+.11;
  const impact=Math.sqrt(2*(y0-rest)/gravity);
  const landingX=side<0?-1.65:-1.71,landingZ=side<0?2.164:2.025;
  return time=>{
    const d=Math.max(0,time-delay);
    const flicker=d<.06||d>.174&&d<.253||d>.38&&d<.434;
    lamp.color.setScalar(flicker?1:.078);
    const since=d-release;
    if(since<=0) {
      // Pivot under gravity, then bounce back against the cable before
      // the final fastening breaks. Rotate about the axle, not the center.
      const angleNow=d<stop ? 1.247*(1-cos(PI*.5*d/stop))
        :angle+.203*((release-d)/(release-stop))**2;
      deck.position.set(-axisX+half*cos(angleNow)+travel*smooth(d,0,stop),axleY-half*sin(angleNow),0);
      deck.rotation.set(0,0,-angleNow,'YZX');
    }else{
      const u=Math.min(1,since/impact), rebound=Math.max(0,since-impact);
      const lift=.17*Math.abs(sin(23*rebound))*Math.exp(-10*rebound);
      // A short sling draws the upper corner clear of the swaying lamp.
      const x=T.MathUtils.lerp(x0,landingX,u)+.54*sin(PI*u);
      const y=Math.max(rest,y0-.5*gravity*since*since)+lift;
      const yaw=u*(1.52+.102*side);
      deck.position.set(x,y,landingZ*u);
      deck.rotation.set(.14*sin(PI*u),yaw,-angle*(1-u*u)+lift*.49,'YZX');
    }
    const snap=Math.max(0,d-.055);
    crimp.rotation.z=(-1.11*smooth(snap,0,.19)+.49*sin(26*snap)*Math.exp(-3*snap))
        *(1-smooth(since,.01,impact*.8));
    crimp.rotation.x=-1.47*smooth(since,.01,impact*.86);
  };
}

// The amber lenses go dark. Tiny pieces of brass and paint tumble in front
// of the falling leaves. Each fragment's absolute time includes one bounce.
function filings(root,rnd){
  const n=25,mat=new T.MeshStandardMaterial({metalness:.44,roughness:.56});
  const bits=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),mat,n);
  bits.name='Sheared brass bolts and enamel chips';
  bits.frustumCulled=false;
  root.add(bits);
  const data=Array.from({length:n},(_,i)=>{
    const side=i%2?1:-1, bolt=i%6===0;
    bits.setColorAt(i,new T.Color(bolt?brass:i%3===0?rust[i%5]:blue));
    const x=side*(.025+rnd()*.081),r=bolt ? .026 : .009+rnd()*.011;
    const vy=.36+rnd()*.89;
    const impact=(vy+Math.sqrt(vy*vy+2*26.4*(axleY-board-r*1.125)))/26.4;
    return {delay:.041+.074*rnd(),x,r,vy,impact,vx:side*(.45+rnd()*1.61),
      vz:1.2+rnd()*2.25,spin:11+rnd()*13,bolt};
  });
  const body=new T.Object3D();
  const settled=Math.max(...data.map(p=>p.delay+p.impact+.137));
  let resting=false;
  return time=>{
    // Stop uploading instance matrices once all the pieces are still.
    if(resting && time>=settled)return;
    resting=time>=settled;
    for(let i=0;i<n;i++){
      const p=data[i],d=Math.max(0,time-p.delay), t=Math.min(p.impact,d);
      const bounce=Math.min(.137,Math.max(0,d-p.impact));
      const r=d===0?0:p.r;
      body.position.set(p.x+p.vx*(t+.56*bounce),axleY+t*(p.vy-13.2*t)+13.2*bounce*(.137-bounce),
        .251+p.vz*(t+.4*bounce));
      body.rotation.set(p.spin*(t+bounce),p.spin*t*.42,-p.spin*t);
      body.scale.set(r,p.bolt?r:r*.33,p.bolt?r:r*.58);
      body.updateMatrix();
      bits.setMatrixAt(i,body.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;
  };
}

export function makeCollapse(){
  const root=new T.Group();
  root.name='Breakaway ferry leaves';
  const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.56});
  const rnd=seed();
  const move=[leaf(root,-1,paint,rnd),leaf(root,1,paint,rnd),filings(root,rnd)];
  let previous;
  function pose(t) {
    const time=T.MathUtils.clamp(t,0,4);
    if(previous===time)return;
    previous=time;
    for(const update of move)update(time);
  }
  pose(0);
  return {root,pose};
}
