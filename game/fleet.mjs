// AZRA / Drydock Nine. Broken orbital bulkheads, launch gantries and two
// moored cutters. All positions are in miniature space, behind the playable set.
// Vertex-painted indexed buffers keep the thousands of small cuts in a few draws.
import * as T from 'three';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1);
const {sin,cos}=Math, TAU=Math.PI*2;
const ink=0x08151c, oil=0x0d2431, teal=0x154151, petrol=0x235160,
      shale=0x112e3e, seam=0x3e615f, gold=0xb07c3f, rust=0x785039,
      lamp=0xffba52, flame=0xff762c, linen=0xfedd97;

function workshop(root) {
  let seed=12517;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const batches={};
  const palette=new Map();
  function patch(points,indices,tint,finish='hull',exposure=1){
    const b=batches[finish]??={vertices:[],colors:[],faces:[]};
    const start=b.vertices.length/3;
    if(!palette.has(tint)) palette.set(tint,new T.Color(tint));
    const c=palette.get(tint);
    const k=finish==='lit'?1:.85+.21*rand();
    for(const p of points){
      b.vertices.push(p.x,p.y,p.z);
      const l=exposure*k*(.86+.26*rand());
      b.colors.push(c.r*l,c.g*l,c.b*l);
    }
    for(const i of indices)b.faces.push(start+i);
  }
  function quad(a,b,c,d,tint,finish,h){
    patch([a,b,c,d],[0,1,2,0,2,3],tint,finish,h);
  }
  function plate(p,w,h,d,tint,finish,angle=0){
    const vx=V(cos(angle)*w/2,sin(angle)*w/2,0), vy=V(-sin(angle)*h/2,cos(angle)*h/2,0);
    const pt=(x,y,z)=>p.clone().addScaledVector(vx,x).addScaledVector(vy,y).addScaledVector(Z,z*d/2);
    const A=pt(-1,-1,-1),B=pt(1,-1,-1),C=pt(1,1,-1),D=pt(-1,1,-1);
    const E=pt(-1,-1,1),F=pt(1,-1,1),G=pt(1,1,1),H=pt(-1,1,1);
    quad(E,F,G,H,tint,finish);quad(A,D,C,B,tint,finish,.55);
    quad(A,B,F,E,tint,finish,.31);quad(B,C,G,F,tint,finish,.7);
    quad(D,H,G,C,tint,finish,1.06);quad(A,E,H,D,tint,finish,.73);
  }
  function brace(a,b,width,depth,tint,kind){
    const d=b.clone().sub(a);
    plate(a.clone().lerp(b,.5),d.length(),width,depth,tint,kind,Math.atan2(d.y,d.x));
  }
  // Routed turned profiles, oriented about the supplied axis.
  function lathe(p,axis,profile,tint,finish='hull',n=14){
    const U=Z.clone().cross(axis).normalize(), W=axis.clone().cross(U);
    const pts=[],idx=[];
    for(const [h,r] of profile){
      const j=pts.length;
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        pts.push(p.clone().addScaledVector(axis,h).addScaledVector(U,r*cos(a)).addScaledVector(W,r*sin(a)));
        if(j){
          const k=j+i,l=j+(i+1)%n;
          idx.push(k-n,l-n,l,l,k,k-n);
        }
      }
    }
    patch(pts,idx,tint,finish);
  }
  function thread(from,to,width,sag,color=ink){
    const pts=[];
    for(let i=0;i<=11;i++){
      const t=i/11,mid=from.clone().lerp(to,t);mid.y-=4*t*(1-t)*sag;
      pts.push(mid.clone().addScaledVector(Y,-width/2),mid.clone().addScaledVector(Y,width/2));
    }
    const indices=[];
    for(let i=0;i<22;i+=2)indices.push(i,i+2,i+1,i+1,i+2,i+3);
    patch(pts,indices,color);
  }
  function finish(){
    const lamps=[];
    for(const [style,{vertices,colors,faces}] of Object.entries(batches)){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
      const m=style==='lit'? new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
        new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
          roughness:style==='metal'?.48:.79,metalness:style==='metal'?.59:.22});
      if(style==='lit')lamps.push(m);
      const body=new T.Mesh(g,m);body.name=root.name+' / '+style;
      root.add(body);
    }
    return lamps;
  }
  return {rand,plate,brace,lathe,thread,patch,quad,finish};
}

function bulkheads(k) {
  const {rand,plate,brace,lathe,thread,quad}=k;
  // The arch is cut on two different radii. Staggered broken ends expose
  // the inner rail and a broken run of ribs above the star.
  function arc(side,r0,r1,t0,t1,z,depth,shade,trim=false){
    const P=(r,t,h)=>V(side*(.04+r*cos(t)),.34+.903*r*sin(t),h);
    const steps=Math.ceil((t1-t0)*26);
    for(let i=0;i<steps;i++){
      const a=t0+(t1-t0)*i/steps,b=t0+(t1-t0)*(i+1)/steps;
      const c=P(r0,a,z),d=P(r1,a,z),e=P(r1,b,z),f=P(r0,b,z);
      const C=P(r0,a,z-depth),D=P(r1,a,z-depth),E=P(r1,b,z-depth),F=P(r0,b,z-depth);
      const m=trim?'metal':'hull';
      quad(c,d,e,f,shade,m,.77+.21*rand());quad(C,c,f,F,shade,m,.58);
      quad(d,D,E,e,shade,m,.52);
      if(!i)quad(C,D,d,c,shade,m,.5);
      if(i===steps-1)quad(e,E,F,f,shade,m,.55);
    }
  }
  for(const side of [-1,1]){
    const end=side<0?1.035:.728,begin=-.649;
    arc(side,5.16,5.43,begin,end-.094,-4.39,.21,oil);
    arc(side,5.13,5.168,begin,end-.067,-4.345,.061,gold,true);
    arc(side,5.41,5.52,begin,end,-4.35,.147,teal);
    arc(side,4.782,4.902,begin,end-.129,-4.16,.17,shale);
    arc(side,4.763,4.791,begin,end-.121,-4.13,.049,rust,true);
    const port=(r,a,z=-4.206)=>V(side*(.04+r*cos(a)),.34+.903*r*sin(a),z);
    for(let i=0;begin+i*.099<end-.105;i++){
      const a=begin+i*.099,u=4.842,v=5.22;
      brace(port(u,a),port(v,a),.078,.19,ink);
      brace(port(u,a,-4.101),port(v,a,-4.101),.026,.021,i%3?teal:gold,'metal');
      if(i%3!==1 && a<end-.204)brace(port(u,a),port(v,a+.099),.031,.09,teal);
      if(i%2===0)arc(side,5.212,5.397,a,a+.086,-4.324,.063,pickHull(i));
      if(i%3===1)plate(port(5.28,a+.044,-4.281),.027,.039,.022,lamp,'lit',side*a);
    }
    // Drooping salvage line below the exposed nose.
    const tip=port(5.47,end-.019);
    thread(port(4.86,end-.152),tip,.011,.268,rust);
    thread(port(5.21,end-.271),port(5.45,end-.102),.014,.38);
    // A layered service deck on each side, with a broken keel underfoot.
    const deck=(x,y,z,len)=>{
      plate(V(side*x,y,z),len,.143,.29,oil);
      plate(V(side*x,y+.081,z+.115),len,.033,.11,rust,'metal');
      const n=Math.floor(len/.235);
      for(let i=0;i<n;i++){
        const q=x-len/2+i*len/n;
        brace(V(side*q,y-.056,z+.102),V(side*(q+len/n),y-.316,z+.102),.039,.081,shale);
        if(i%3===1)plate(V(side*(q+.051),y+.006,z+.153),.059,.023,.018,flame,'lit');
      }
      plate(V(side*x,y-.32,z+.06),len,.043,.139,teal);
    };
    deck(4.255,-.69,-4.01,3.39);
    deck(4.57,side<0?.46:.06,-4.405,2.85);
    for(let j=0;j<6;j++){
      const x=side*(2.96+j*.503),h=.59+.553*rand();
      const p=V(x,-1.18-h,-4.158);
      lathe(p,Y,[[0,.16],[h*.35,.196],[h,.169],[h+.17,.142]],pickHull(j));
      for(let l=1;l<4;l++)lathe(p,Y,[[l*h*.254,.205],[l*h*.254+.032,.205]],l===2?rust:ink,'metal');
    }
    angleTower(side,3.71,side<0?1.15:.618,-3.955,.263);
    angleTower(side,4.43,side<0?1.673:1.035,-4.33,.183);
    angleTower(side,5.62,side<0?.76:2.14,-4.022,.245);
    angleTower(side,2.945,side<0?.351:.098,-4.204,.107);
    thread(V(side*3.67,.964,-4.007),V(side*5.6,.71,-4.072),.013,.366);
    thread(V(side*3.67,.984,-4.007),V(side*5.6,.737,-4.072),.008,.214,rust);
  }
  function pickHull(i){return [teal,oil,shale,petrol][i%4]}
  function angleTower(side,x,y,z,r){
    const p=V(side*x,y,z), foot=-y-.68;
    lathe(p,Y,[[foot,1.14*r],[-.19,.84*r],[-.08,.77*r],[0,1.18*r],[.16,1.18*r],[.25,.61*r],[.325,.35*r],[.333,0]],shale);
    for(let j=0;j<3;j++){
      const a=.14-j*.381;
      lathe(p,Y,[[a,r*(j?1.056:1.22)],[a+.041,r*(j?1.056:1.22)]],j===0?gold:ink,'metal');
    }
    for(let i=-3;i<=3;i++){
      const a=i*.393;
      plate(V(side*x+1.18*r*sin(a),y+.074,z+1.18*r*cos(a)),.213*r,.046,.027,i%3===1||i===0?lamp:ink,i%3===1||i===0?'lit':'hull');
    }
    const h=.41+r*.94;
    lathe(p,Y,[[.236,.018],[h,.009]],rust,'metal',7);
    lathe(p,Y,[[h-.021,.006],[h,.026],[h+.036,0]],lamp,'lit',8);
  }
  // Recessed sweeping cross-ship girder, kept below all play action.
  const rail=(x,y,z)=>V(x,y+.053*x*x,z);
  for(let j=-18;j<18;j++){
    const x=j*.268,u=x+.268;
    brace(rail(x,-2.763,-4.31),rail(u,-2.763,-4.31),.24,.29,j%5?shale:teal);
    brace(rail(x,-2.634,-4.18),rail(u,-2.634,-4.18),.028,.028,gold,'metal');
    const pt=rail(x,-2.778,-4.151);
    if(j%3===0)plate(pt,.061,.026,.021,lamp,'lit');
  }
}

// Two repaired cutters, each tethered at the keel. The cab and gas cell
// share a pivot so sway never breaks the mooring. No frame accumulation.
function cutter(side,scale,parent,k){
  const pivot=new T.Group();
  pivot.name=side<0?'Fallow':'Mica';
  pivot.position.set(side*(side<0?3.466:3.265),side<0?1.922:1.437,-4.018);
  pivot.scale.setScalar(scale);
  parent.add(pivot);
  const {lathe,brace,patch,plate,finish}=workshop(pivot);
  const direction=X.clone().multiplyScalar(-side);
  const envelope=V(0,.546,0);
  const ribs=[[-.944,.004],[-.77,.084],[-.448,.19],[-.186,.25],[.158,.281],[.41,.273],[.647,.217],[.788,.138],[.844,.058],[.852,.006]];
  lathe(envelope,direction,ribs,side<0?petrol:shale,'hull',24);
  for(const j of [1,3,5,6,8]){
    const [x,r]=ribs[j];
    lathe(envelope,direction,[[x-.018,r+.002],[x-.013,r+.011],[x+.01,r+.011],[x+.018,r+.002]],j===5?gold:rust,'metal',22);
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    for(let n=0;n<ribs.length-1;n++){
      const [x,r]=ribs[n],[q,h]=ribs[n+1];
      const pos=(t,w,offset)=>V(-side*t,.546+(w+.005)*cos(a+offset),(w+.005)*sin(a+offset));
      patch([pos(x,r,-.017),pos(q,h,-.017),pos(q,h,.017),pos(x,r,.017)],[0,1,2,0,2,3],j%2?oil:seam);
    }
  }
  const pt=(x,y,z=0)=>V(-side*x,y,z);
  for(const d of [-1,1]){
    const tail=pt(-.845,.546),tip=pt(-1.004,.546+d*.319);
    patch([tail,tip,pt(-.789,.546+d*.286),pt(-.417,.546+d*.127)],[0,1,2,2,3,0],side>0?teal:rust,'metal');
    brace(tail,tip,.019,.038,gold,'metal');
    brace(pt(-.312,.08,d*.067),pt(-.492,.398,d*.067),.014,.018,ink);
    brace(pt(.254,.144,d*.067),pt(.395,.37,d*.067),.013,.018,ink);
  }
  lathe(pt(0,.112),direction,[[-.414,.01],[-.247,.102],[.205,.109],[.343,.055],[.446,.021]],oil,'hull',12);
  plate(pt(.013,.171),.416,.114,.162,teal);
  for(let i=-2;i<=2;i++){
    plate(pt(i*.077,.167,.092),.052,.038,.026,i===1?flame:linen,'lit');
  }
  brace(pt(-.386,.216,.077),pt(.287,.216,.077),.024,.029,gold,'metal');
  lathe(pt(.846,.546),direction,[[0,.031],[.044,.029],[.068,.002]],lamp,'lit',8);
  lathe(pt(0,0),Y,[[-.034,.018],[.047,.023]],gold,'metal',7);
  const home=pivot.position;
  const moor=(x,h,z)=>V(x*side,h,z);
  k.thread(moor(3.71,side<0?1.363:.82,-3.955),home,.01,.063,ink);
  k.thread(moor(4.43,side<0?1.85:1.256,-4.33),home,.008,.187,ink);
  const lamps=finish();
  return {pivot,lamps};
}

export function makeFleet(){
  const root=new T.Group();
  root.name='Drydock Nine';
  const k=workshop(root);
  bulkheads(k);
  const left=cutter(-1,1.035,root,k),right=cutter(1,.736,root,k);
  const cabinLights=k.finish();
  function pose(t,power=0){
    const gain=T.MathUtils.clamp(power,0,1);
    left.pivot.rotation.z=.064+.041*sin(.81*t);
    right.pivot.rotation.z=-.112-.054*sin(.699*t+.63);
    for(const m of cabinLights)m.color.setScalar(.39+gain*1.79);
    for(const m of left.lamps)m.color.setScalar(.48+gain*(1.96+.21*cos(2.1*t)));
    for(const m of right.lamps)m.color.setScalar(.45+gain*(1.83+.18*sin(2.1*t)));
  }
  pose(0,0);
  return {root,pose};
}
