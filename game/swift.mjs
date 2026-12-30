// Wick. All rigid pieces are baked into the local coordinates of a moving joint.
// Coordinates in bridge units. The saddle's leather seat touches y = 0.
import * as T from 'three';

const vec = (x,y,z) => new T.Vector3(x,y,z);
const tau = Math.PI * 2;
const ink = 0x142e39, blue = 0x156679, aqua = 0x49b7b0;
const brass = 0xe39b47, copper = 0xb45a2d, gold = 0xffd479, leather = 0x77331d;
const scarlet = 0xc44028, red = 0x872522, ivory = 0xffdf9d;

// Batch by material response within each part, retaining hand-painted colors.
function forge() {
  const finish = (metalness,roughness) => new T.MeshStandardMaterial({
    vertexColors:true, metalness, roughness, side:T.DoubleSide
  });
  const enamel=finish(.32,.27), alloy=finish(.64,.35), cloth=finish(.03,.89);
  const gleam = new T.MeshBasicMaterial({vertexColors:true});
  const molten = new T.MeshStandardMaterial({
    vertexColors:true, metalness:.15, roughness:.12, emissive:0xff5505
  });
  const parts = new Map();
  function piece(parent,name,x=0,y=0,z=0) {
    const part = new T.Group();
    part.name = name;
    part.position.set(x,y,z);
    parent?.add(part);
    parts.set(part,new Map());
    return part;
  }
  function add(part,material,color,geometry) {
    const sets = parts.get(part);
    if (!sets.has(material)) sets.set(material,{p:[],n:[],c:[],i:[]});
    const {p,n,c,i} = sets.get(material);
    const start = p.length / 3, a = geometry.attributes;
    const rgb = new T.Color(color);
    for (let j=0;j<a.position.count;j++) {
      p.push(a.position.getX(j),a.position.getY(j),a.position.getZ(j));
      n.push(a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j));
      c.push(rgb.r,rgb.g,rgb.b);
    }
    for (const k of geometry.index.array) i.push(start+k);
    geometry.dispose();
  }
  function finishParts() {
    for (const [group,sets] of parts) for (const [material,{p,n,c,i}] of sets) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
      geometry.setIndex(i);
      const model = new T.Mesh(geometry,material);
      model.name = group.name + ' / ' + material.type;
      model.castShadow = material !== gleam;
      model.receiveShadow = material !== gleam && material !== molten;
      group.add(model);
    }
    parts.clear();
  }
  function ell(g,m,c,x,y,z,w,h=w,d=w,segments=14) {
    add(g,m,c,new T.SphereGeometry(1,segments,Math.max(5,Math.round(segments*.67)))
        .scale(w,h,d).translate(x,y,z));
  }
  function ring(g,c,x,y,z,r,b,rx=0,ry=0) {
    add(g,alloy,c,new T.TorusGeometry(r,b,6,r>.06?24:14)
        .rotateX(rx).rotateY(ry).translate(x,y,z));
  }
  function wire(g,m,c,r,...points) {
    const curve = new T.CatmullRomCurve3(points.map(p=>vec(...p)));
    add(g,m,c,new T.TubeGeometry(curve,Math.max(3,points.length*3),r,5,false));
  }
  // Map a regular UV grid over a curved patch, giving cloth a bowed profile.
  function sheet(g,m,c,rows,cols,fn) {
    const geo = new T.PlaneGeometry(1,1,rows,cols);
    const attr = geo.attributes.position;
    for(let j=0;j<=cols;j++) for(let i=0;i<=rows;i++)
      attr.setXYZ(j*(rows+1)+i,...fn(i/rows,j/cols));
    geo.computeVertexNormals();
    add(g,m,c,geo);
  }
  return {piece,ell,ring,wire,sheet,finishParts,alloy,enamel,cloth,molten,gleam};
}

function fuselage(g,kit) {
  const {piece,ell,ring,wire,alloy,enamel,cloth,molten,gleam} = kit;
  ell(g,enamel,ink,0,-.256,-.04,.214,.225,.37,24);
  ell(g,enamel,blue,0,-.296,.014,.223,.19,.263,20);
  ell(g,alloy,brass,0,-.092,0,.235,.052,.177);
  ell(g,cloth,leather,0,-.057,0,.247,.057,.188,24);
  for(const side of [-1,1]) {
    wire(g,cloth,0x461d15,.018,[side*.154,-.05,.123],[side*.202,-.17,.1],
      [side*.219,-.3,.04],[side*.18,-.405,.052]);
    for(let i=0;i<5;i++) ell(g,alloy,gold,side*(.042+.032*i),-.052,.181-.011*i*i*.28,.006,.007,.007,7);
    for(let i=0;i<3;i++) {
      const x = side*(.178-.019*i);
      wire(g,alloy,brass,.008,[x,-.15,-.196],[x*1.07,-.284,-.222],
        [x*.73,-.393,-.216],[x*.32,-.46,-.12]);
    }
  }

  // Sun behind a clockmaker's cage. Offset from the chin to keep it visible.
  const cage = piece(g,'Lamp well',-.042,-.372,.189);
  cage.rotation.set(.14,-.19,0);
  ell(cage,alloy,copper,0,0,0,.139,.141,.087);
  ring(cage,ink,0,0,.05,.122,.018);
  ring(cage,gold,0,0,.068,.113,.009);
  ell(cage,molten,0xffb320,0,0,.064,.105,.105,.092,20);
  ell(cage,gleam,0xfff5ac,0,0,.137,.058,.058,.022);
  ell(cage,gleam,0xfffcec,-.057,.041,.133,.019,.01,.008,8);
  for(let i=0;i<10;i++) {
    const a = tau*i/10;
    ell(cage,alloy,brass,.127*Math.cos(a),.127*Math.sin(a),.071,.009,.009,.009,7);
  }
  for(const sign of [-1,1]) wire(cage,alloy,brass,.005,
    [0,.114,.076],[sign*.079,.073,.097],[sign*.09,0,.12],
    [sign*.079,-.073,.097],[0,-.114,.076]);
}

function face(g,kit) {
  const {piece,ell,ring,wire,sheet,alloy,enamel,gleam} = kit;
  ell(g,alloy,brass,0,-.14,.164,.124,.083,.087);
  const head = piece(g,'Crown',.105,-.142,.289);
  ell(head,enamel,blue,0,0,0,.164,.15,.157,22);
  ell(head,enamel,ink,0,-.015,.077,.158,.119,.101,18);
  ell(head,enamel,ivory,0,-.079,.073,.115,.06,.106);
  // Two nested awls make a hooked upper bill and a short lower jaw.
  for(const sign of [-1,1]) sheet(head,alloy,sign===1?gold:copper,9,8,(t,u)=>{
    const f=1-t*.985, a=u*Math.PI;
    return [.062*Math.cos(a)*f,-.057-.036*t*t+sign*.049*f*Math.sin(a),.14+.168*t];
  });
  const lenses=[];
  for (const s of [-1,1]) {
    const eye=piece(head,'Eyepiece '+s,s*.084,.014,.127);
    eye.rotation.y=s*.52;
    ell(eye,alloy,copper,0,0,0,.082,.082,.046);
    ring(eye,brass,0,0,.029,.069,.01);
    ring(eye,gold,0,0,.036,.061,.004);
    const lens=piece(eye,'Iris '+s,0,0,.03);
    ell(lens,enamel,0x05101a,0,0,0,.064,.064,.044,18);
    ell(lens,gleam,0xffc964,0,.006,.032,.041,.041,.013);
    ell(lens,enamel,0x06101c,0,.009,.041,.031,.034,.009);
    ell(lens,gleam,0xfffcea,-.014,.027,.05,.011,.014,.005,9);
    ell(lens,gleam,0x9adfff,.015,-.008,.05,.005,.005,.005,7);
    lenses.push(lens);
    wire(head,alloy,brass,.01,[s*.025,.068,.16],[s*.087,.105,.14],[s*.16,.095,.084]);
    wire(head,enamel,ink,.017,[s*.045,.128,.01],[s*.084,.158,-.082],[s*.09,.177,-.207]);
    wire(head,alloy,brass,.005,[s*.05,.14,.017],[s*.085,.174,-.09],[s*.09,.193,-.207]);
  }
  return {head,lenses};
}

function flightSurface(root,side,kit) {
  const {piece,ell,wire,ring,sheet,alloy,cloth,enamel}=kit;
  // Mirror above the joints so positive Z rotation lifts both shoulders.
  const mirror=piece(root,'Half '+side);
  mirror.scale.x=side;
  const shoulder=piece(mirror,'Clavicle '+side,.174,-.204,-.015);
  const wrist=piece(shoulder,'Carpal fan '+side,.426,.076,.021);
  function pivot(g,r) {
    ell(g,alloy,copper,0,0,0,r,r,r*1.5);
    ring(g,gold,0,0,r,r*.78,r*.105);
    ell(g,enamel,aqua,0,0,r*1.36,r*.46,r*.46,r*.27);
  }
  pivot(shoulder,.082);
  pivot(wrist,.061);

  // Stitched coverts drawn tight between leading and trailing spars.
  const panel=(u,v)=>[.426*u,
    .076*u-.062+.102*v+.048*Math.sin(u*Math.PI)+.018*Math.sin(v*Math.PI),
    .021*u-.264+.365*v];
  for(let i=0;i<5;i++) {
    sheet(shoulder,cloth,[red,scarlet,ivory,scarlet,red][i],5,5,
      (u,v)=>panel((i+u)/5,v));
    wire(shoulder,alloy,brass,.006,...[0,.5,1].map(v=>panel(i/5,v)));
  }
  for(const v of [0,1]) {
    wire(shoulder,alloy,brass,.013,...[0,.3,.7,1].map(u=>panel(u,v)));
    wire(shoulder,alloy,brass,.012,panel(1,v),[.426,.076,.021]);
  }
  wire(shoulder,enamel,blue,.036,[0,.014,.05],[.241,.137,.065],[.422,.082,.043]);
  for(let i=1;i<7;i++) {
    const u=i/7;
    ell(shoulder,alloy,gold,.426*u,.014+.076*u+.082*Math.sin(Math.PI*u),.095,.009,.009,.009,7);
  }
  // Each primary is a separate sail with a bowed keel and a hem of gold.
  const tips=[[.706,.222,-.471],[.68,.137,-.351],[.632,.063,-.244],
    [.551,-.022,-.144],[.455,-.103,-.06],[.338,-.161,.044],[.2,-.193,.129]];
  tips.forEach(([x,y,z],i)=>{
    const edge=vec(x,y,z).cross(vec(0,.8,.6)).normalize();
    const vane=(t,v)=>{
      const arch=Math.sin(Math.PI*t);
      const w=(.011+.077*Math.sin(Math.PI*t**1.4))*(1-.94*t**12);
      const h=(2*v-1)*w;
      const rib=.022*arch*Math.sin(v*Math.PI);
      return [t*x+h*edge.x+.031*arch,t*y+h*edge.y+.057*arch+rib,
        t*z+h*edge.z+.054*arch+.65*rib];
    };
    sheet(wrist,cloth,[ink,scarlet,0xea6127,scarlet,red,blue,ink][i],16,5,vane);
    sheet(wrist,cloth,i===0?gold:ivory,2,5,
      (u,v)=>vane(.667-.021*i+.047*u,v).map((n,k)=>k===0?n:n+.002));
    wire(wrist,alloy,brass,.005,...[0,.24,.45,.63,.79,.93,1].map(t=>vane(t,.02)));
    wire(wrist,alloy,copper,.004,...[0,.22,.4,.7].map(t=>vane(t,.5)));
  });
  wire(wrist,alloy,gold,.009,[.015,.024,.014],[.22,.107,-.041],[.5,.163,-.199],[.706,.222,-.471]);

  const tail = piece(mirror,'Streamer '+side,.042,-.254,-.275);
  const fork=(t,v)=>[t*.174+v*(.12-.113*t),t*.085+.026*Math.sin(t*Math.PI)+.026*v,
    -.39*t+.095*v*(1-t)];
  sheet(tail,cloth,scarlet,12,4,fork);
  wire(tail,alloy,brass,.007,...[0,.4,.7,1].map(t=>fork(t,1)));
  sheet(tail,enamel,blue,7,3,(t,v)=>fork(t*.68,v*.7).map((n,k)=>k===1?n+.01:n));

  return (flap,spread,t)=>{
    const fold=1-spread;
    shoulder.rotation.order='YZX';
    shoulder.rotation.y=.48*fold;
    shoulder.rotation.z=flap-.09*fold;
    shoulder.rotation.x=-.15+.09*flap;
    wrist.rotation.order='YZX';
    wrist.rotation.y=fold*1.09;
    wrist.rotation.z=.32*flap-.4*fold-.11*Math.sin(t*tau*1.75);
    tail.rotation.x=-.31+.23*flap;
    tail.rotation.y=.31*fold-.12*spread;
  };
}

export function makeSwift() {
  const kit=forge(), root=kit.piece(null,'Wick');
  fuselage(root,kit);
  const {head,lenses}=face(root,kit);
  const left=flightSurface(root,-1,kit), right=flightSurface(root,1,kit);
  kit.finishParts();

  // Standalone time evaluation keeps a rewind identical to forward play.
  function pose(flap=0,spread=1,time=0) {
    const s=T.MathUtils.clamp(spread,0,1);
    const a=T.MathUtils.clamp(flap,-.91,.91);
    left(a,s,time);
    right(a,s,time);
    const beat=Math.pow(Math.max(0,Math.cos(tau*1.3*time)),6);
    kit.molten.emissiveIntensity=.61+1.45*beat;
    head.rotation.order='YXZ';
    head.rotation.y=.6+.086*Math.sin(2.2*time);
    head.rotation.x=-.13-.1*Math.sin(3.2*time)-.065*a;
    head.rotation.z=-.05+.071*Math.sin(3*time);
    const blink=Math.pow(Math.max(0,Math.cos((time-.76)*2.52)),96);
    for(const lens of lenses) lens.scale.y=1-.92*blink;
  }
  pose();
  return {root,pose,heart:kit.molten};
}

