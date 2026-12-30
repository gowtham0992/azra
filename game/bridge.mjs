// AZRA · The lost ferry span. One stage unit = 1 / 1.35 standing Azras.
// Origins on the two breakwaters are ±2, 1.8, 0. The gap is empty at every
// frame. All moving assemblies are absolute functions of the film clock.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const V = (x,y,z) => new T.Vector3(x,y,z);
const ink = 0x142733, soot = 0x0d1a24, petrol = 0x296370, peacock = 0x418894;
const copper = 0xb46338, gold = 0xe6a653, brass = 0x9f6942, ochre = 0xe89132;
const cream = 0xf4dbac, red = 0xc63e2a, steel = 0x71828a;

function seedNoise(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A small tile of stipple with directional brush streaks and hairline scratches.
// Albedo and height share the pattern so the exposed pits catch raking light.
function enamel() {
  const n = 256, a = new Uint8Array(n*n*4), rnd = seedNoise(376);
  for (let y=0; y<n; y++) {
    const streak = rnd()*11;
    for (let x=0; x<n; x++) {
      const i = (y*n+x)*4;
      let c = 199 + streak + 40*rnd() + 4*Math.sin(x*TAU/64+Math.cos(y*TAU/32));
      if (rnd() < .024) c *= .52;
      a[i] = a[i+1] = a[i+2] = c;
      a[i+3] = 255;
    }
  }
  for (let j=0;j<130;j++) {
    const x = rnd()*n, y = rnd()*n, slope = rnd()-.5, length = 2+rnd()*14;
    for (let d=0;d<length;d++) {
      const i = 4*((Math.floor(y+slope*d)&255)*n+(Math.floor(x+d)&255));
      a[i] = a[i+1] = a[i+2] = 90+100*rnd();
    }
  }
  const map = new T.DataTexture(a,n,n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}


// The ferry chart is painted directly on the miniature baseboard. Sparse
// worn lines leave the center dark enough to read the puppets against it.
function tideChart(map) {
  let inkMap=map;
  if(typeof document!=='undefined') {
    const paper=document.createElement('canvas');
    paper.width=1536;paper.height=1024;
    const ctx=paper.getContext('2d'),rnd=seedNoise(1806);
    const brass='#ae8650',verdigris='#446674';
    const depth=ctx.createLinearGradient(0,0,0,1024);
    depth.addColorStop(0,'#0d1725');
    depth.addColorStop(.43,'#142b38');
    depth.addColorStop(1,'#21404a');
    ctx.fillStyle=depth;
    ctx.fillRect(0,0,1536,1024);
    function line(x,y,xx,yy) {
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
    }
    function ring(x,y,r) {
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
    }
    function star(x,y,r) {
      ctx.beginPath();
      for(let i=0;i<16;i++) {
        const a=TAU*i/16, l=i%2 ? .18 : i%4 ? .47 : 1;
        ctx.lineTo(x+r*l*Math.sin(a),y+r*l*Math.cos(a));
      }
      ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=.36;ctx.strokeStyle=verdigris;ctx.lineWidth=1.5;
    for(let n=0;n<19;n++)line(48+80*n,40,48+80*n,984);
    for(let n=0;n<13;n++)line(48,32+80*n,1488,32+80*n);
    ctx.save();
    ctx.translate(768,581);
    ctx.strokeStyle=brass;ctx.lineWidth=2.4;ctx.globalAlpha=.68;
    for(const r of [56,68,260,266,351,373,383])ring(0,0,r);
    ctx.globalAlpha=.28;
    for(const r of [170,212,310,498,577,651])ring(0,0,r);
    for(let i=0;i<120;i++){
      const a=i*TAU/120;
      const tick=(r,l)=>line(r*Math.sin(a),r*Math.cos(a),(r-l)*Math.sin(a),(r-l)*Math.cos(a));
      ctx.globalAlpha=.82;ctx.lineWidth=i%5===0?3:1.5;
      tick(372,i%5===0?19:9);
      if(i%10===0){
        ctx.globalAlpha=.43;ctx.lineWidth=1.2;tick(350,280);
        ctx.fillStyle=brass;ctx.globalAlpha=.9;star(310*Math.sin(a),310*Math.cos(a),19);
      }
    }
    ctx.globalAlpha=.9;
    ctx.fillStyle=brass;star(0,0,72);
    ctx.fillStyle='#122734';star(0,0,37);
    ctx.strokeStyle='#88aca6';ctx.lineWidth=2;ctx.globalAlpha=.54;
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.ellipse(21,-31,526-i*79,164-i*19,.28-i*.37,0,TAU);ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha=.6;ctx.fillStyle='#e0c082';
    for(let i=0;i<170;i++) {
      const x=42+rnd()*1452,y=42+rnd()*926;
      if(i%8===0) star(x,y,4+7*rnd());
      else ctx.fillRect(x,y,2,2);
    }
    ctx.lineWidth=3;ctx.strokeStyle=brass;
    for(const d of [13,25,35])ctx.strokeRect(d,d,1536-d*2,1024-d*2);
    for(let i=0;i<14;i++){
      const x=88+i*104;
      ctx.beginPath();ctx.arc(x,984,52,Math.PI,TAU);ctx.stroke();
      ctx.beginPath();ctx.arc(x,984,42,Math.PI,TAU);ctx.stroke();
      star(x,961,12);
    }
    // Abraded paint, translucent brush strokes, and circular wear under the
    // two service towers where the scenery screws into the board.
    for(let i=0;i<4800;i++) {
      const x=rnd()*1536,y=rnd()*1024;
      ctx.fillStyle=i%7?'#0e1a23':'#ceac76';
      ctx.globalAlpha=.024+rnd()*.14;
      ctx.fillRect(x,y,rnd()*62,.6+rnd()*2.1);
    }
    for(const x of [230,1306]){
      const soot=ctx.createRadialGradient(x,456,91,x,456,330);
      soot.addColorStop(0,'rgba(0,5,10,.88)');soot.addColorStop(1,'rgba(0,5,10,0)');
      ctx.globalAlpha=1;ctx.fillStyle=soot;ctx.fillRect(0,0,1536,1024);
    }
    inkMap=new T.CanvasTexture(paper);
    inkMap.colorSpace=T.SRGBColorSpace;
    inkMap.anisotropy=4;
  }
  const mat=new T.MeshStandardMaterial({map:inkMap,color:inkMap===map?ink:0xffffff,
    metalness:.16,roughness:.68,bumpMap:map,bumpScale:.004});
  const floor=new T.Mesh(new T.PlaneGeometry(12.365,8.28),mat);
  floor.name='Tide table · the trade winds';
  floor.rotation.x=-Math.PI*.5;
  floor.position.set(0,-3.204,-.72);
  floor.receiveShadow=true;
  return floor;
}

// Keep indexed inputs indexed for the static batches. Three's rounded box
// expands a subdivided unit box to a triangle list. Recover its original
// per-face grid (including the UV seams) before merging. The grid is fixed
// by the bevel count, independent of size, color or transform.
const roundedGrids = new Map();
export function batchPart(g,color) {
  if (!g.index) {
    if (g.type!=='RoundedBoxGeometry') throw Error('Expected indexed bridge geometry');
    const segments=2*g.parameters.segments+1;
    if (!roundedGrids.has(segments)) {
      const index=new T.BoxGeometry(1,1,1,segments,segments,segments).index;
      const source=new Uint32Array(6*(segments+1)**2);
      for(let i=0;i<index.count;i++)source[index.array[i]]=i;
      roundedGrids.set(segments,{index,source});
    }
    const {index,source}=roundedGrids.get(segments);
    for (const [name,{array,itemSize}] of Object.entries(g.attributes)) {
      const out=new Float32Array(source.length*itemSize);
      for (let i=0;i<source.length;i++)
        for(let j=0;j<itemSize;j++)out[i*itemSize+j]=array[source[i]*itemSize+j];
      g.setAttribute(name,new T.BufferAttribute(out,itemSize));
    }
    g.setIndex(index);
  }
  const count=g.attributes.position.count, rgb=new T.Color(color);
  const colors=new Float32Array(3*count);
  for(let i=0;i<count;i++)rgb.toArray(colors,3*i);
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  return g;
}

// Parts in a rigid assembly share a material. Bake local colors, normals and
// transforms before joining, so a moving section costs one draw per finish.
function kit(parent, finishes) {
  const pools = new Map();
  const push = (geom, color, kind='paint') => {
    const g = batchPart(geom,color);
    if (!pools.has(kind)) pools.set(kind,[]);
    pools.get(kind).push(g);
  };
  function panel(p,size,color,r=.015,kind='paint',angle=0) {
    const g = r ? new RoundedBoxGeometry(...size,1,r) : new T.BoxGeometry(...size);
    push(g.rotateZ(angle).translate(...p),color,kind);
  }
  function tube(a,b,r,color,kind='metal',sides=10,endRadius=r) {
    const axis = V(...b).sub(V(...a));
    const g = new T.CylinderGeometry(endRadius,r,axis.length(),sides);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()));
    push(g.translate(...V(...a).lerp(V(...b),.5).toArray()),color,kind);
  }
  function wire(points,r,color,kind='metal',segments=16) {
    const path = new T.CatmullRomCurve3(points.map(p=>V(...p)));
    push(new T.TubeGeometry(path,segments,r,6,false),color,kind);
  }
  function hoop(p,r,w,color,axis='Z',kind='metal') {
    const g = new T.TorusGeometry(r,w,6,32);
    if (axis==='Y') g.rotateX(Math.PI/2);
    push(g.translate(...p),color,kind);
  }
  function finish() {
    for (const [kind, pieces] of pools) {
      const geometry = mergeGeometries(pieces);
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry,finishes[kind]);
      mesh.name = parent.name+' · '+kind;
      mesh.receiveShadow = mesh.castShadow = !finishes[kind].isMeshBasicMaterial;
      parent.add(mesh);
      for (const g of pieces) g.dispose();
    }
    pools.clear();
  }
  return {push,panel,tube,wire,hoop,finish};
}

function group(parent,name,x,y,z) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

export function makeBridge() {
  const root = new T.Group();
  root.name = 'Ebbtide · broken ferry span';
  const map = enamel();
  const material = (metalness,roughness,extra) => new T.MeshStandardMaterial({
    vertexColors:true, metalness, roughness, ...extra
  });
  const finishes = {
    paint: material(.29,.51,{map,bumpMap:map,bumpScale:.0027}),
    metal: material(.57,.39),
    cloth: material(0,.89,{map,side:T.DoubleSide,bumpMap:map,bumpScale:.0015}),
    light: new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    failing: new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  };
  const wall = kit(root,finishes);
  const {panel,tube,wire,hoop} = wall;
  const random = seedNoise(8172);
  const motions = [];
  const bolts = [];
  function rivet(x,y,z,r=.018,color=gold) {
    bolts.push([x,y,z,r,color]);
  }
  function band(x,z,y,r,h,c,material='metal',top=r) {
    tube([x,y-h/2,z],[x,y+h/2,z],r,c,material,24,top);
  }
  function face(x,y,z,r,d,c,kind='metal',n=28) {
    tube([x,y,z],[x,y,z+d],r,c,kind,n);
  }

  // Rear silhouette of the retired ship. The lower rings of service lights
  // are deliberately smaller than the closer cabin windows.
  function silos(s) {
    for (const [j,[cx,h,w]] of [[3.15,2.58,.46],[4.35,3.55,.56],[5.41,3.23,.44]].entries()) {
      const top = h + (s<0 ? [0,.07,-.33][j] : [-.4,-.55,.28][j]);
      const x = s*cx, z = -3.2+j*.12;
      band(x,z,(top-3.23)/2,w,top+3.23,j===1?ink:0x234551,'paint');
      band(x,z,top+.15,w+.01,.30,0x396370,'paint',w*.63);
      band(x,z,top+.35,w*.5,.10,brass);
      // A ribbed crown and a different maintenance collar on each silo.
      const cap=s<0?0x734334:0x295665;
      for(let t=-2;t<=2;t++){
        const a=t*.575, spot=(r,y)=>[x+r*Math.sin(a),y,z+r*Math.cos(a)];
        tube(spot(w+.018,top),spot(.63*w,top+.308),.014,j===0?brass:cap,'metal',6);
        if(t%2===0) tube(spot(w+.003,top-.66),spot(w+.003,top-2.3),.012,cap,'metal',6);
      }
      const chest=top-(s<0?1.28:1.79);
      band(x,z,chest,w+.011,.11,cap,'paint');
      band(x,z,chest+.075,w+.016,.018,brass);
      for (const level of [top-.20,top-.58,top-2.29,-1.85]) {
        band(x,z,level,w+.024,.05,steel);
        for (let i=-3;i<=3;i++) {
          const a = i*.37;
          const g = new T.BoxGeometry(.070,.116,.032);
          const lit = random()<.62;
          wall.push(g.rotateY(a).translate(x+w*Math.sin(a),level-.17,z+w*Math.cos(a)),
            lit ? (random()<.25?gold:0xffd895) : soot, lit?'light':'metal');
        }
      }
      if (j!==1) {
        tube([x,top+.4,z],[x,4.08,z],.021,steel);
        band(x,z,4.105,.036,.065,red,'light');
      }
      for(const dx of [-.18,0,.18])
        tube([x+dx,-2.9,z+w],[x+dx,top-.86,z+w],.032,j===2?brass:ink);
    }
  }


  function vestments(s,x,z) {
    const rnd=seedNoise(s<0?553:342);
    const shades=s<0?[0x88352b,0x932f19,0xc05528,0x9d4326]:[0x296575,0x255262,0x27716b,0x2b5149];
    // Scalloped triangular roof gores pinched between the seams. Each
    // section carries its own warp, dye and stitched edge.
    const step=TAU/16;
    for(let i=-5;i<=5;i++) {
      const tint=shades[Math.floor(rnd()*shades.length)];
      function fold(u,v) {
        const a=(i+u-.5)*step;
        const puff=Math.sin(Math.PI*u);
        const radius=1.163-.29*v+puff*(.041+.034*Math.sin(Math.PI*v))+.006*Math.sin(u*19);
        const y=2.887+.46*v-puff*.058*(1-v);
        return [x+radius*Math.sin(a),y,z+radius*Math.cos(a)];
      }
      const cloth=new T.PlaneGeometry(1,1,8,4);
      for(let j=0;j<=4;j++) for(let k=0;k<=8;k++) {
        cloth.attributes.position.setXYZ(9*j+k,...fold(k/8,1-j/4));
        cloth.attributes.uv.setXY(9*j+k,k/8,j/4);
      }
      cloth.computeVertexNormals();
      wall.push(cloth,tint,'cloth');
      wire([fold(0,0),fold(0,.5),fold(0,1)],.011,brass,'metal',4);
      wire(Array.from({length:7},(_,k)=>fold(k/6,.085)),.009,0xe5ba73,'cloth',7);
      if(i%2===0)rivet(...fold(.5,.39),.026,gold);
    }
    band(x,z,3.346,.892,.056,steel);
    // Recesses and scrolled awning braces over the promenade windows.
    for(let i=-5;i<=5;i++){
      const a=(i+.5)*.263,dx=Math.sin(a),dz=Math.cos(a);
      const spot=(r,y)=>[x+r*dx,y,z+r*dz];
      tube(spot(1.159,2.305),spot(1.159,2.815),.022,brass,'metal',6);
      if(i%2===0) {
        const point=(u,y)=>[x+1.154*Math.sin(a+u),y,z+1.154*Math.cos(a+u)];
        wire([point(-.126,2.345),point(-.08,2.19),point(0,2.086),point(.08,2.19),
          point(.126,2.345)],.016,brass,'metal',8);
        const [u,y,w]=point(0,2.212);
        rivet(u,y,w,.047,gold);
      }
    }
    // Convex grille reads as an eye-shaped pressure gauge on the port
    // tower. Starboard has an exposed spindle and a pair of hose runs.
    if(s<0){
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        wire(Array.from({length:9},(_,k)=>{
          const u=k/8,b=a+.72*Math.sin(Math.PI*u),r=.152+.719*u;
          return [x+r*Math.cos(b),.06+r*Math.sin(b),.836-.119*u*u];
        }),.015,brass,'metal',10);
      }
      hoop([x,.06,.807],.49,.014,copper);
    }else{
      for(let j=0;j<2;j++)wire([[x-.98,.27,.44+j*.052],[x-1.19,-.13,.34+j*.038],
        [x-1.08,-1.08,.42+j*.041],[x-.41,-1.271,.392+j*.037],[x-.39,-1.78,.23]],
        .036,j?ink:brass,'metal',15);
    }
    // Thin copper band on the hub, repeated like a maker's mark.
    for (const d of [-1,1]){
      const X=x+d*.287;
      panel([X,-1.292,.31],[.186,.067,.011],s===d?gold:steel,0,'metal');
      for(let j=0;j<4;j++)rivet(x+d*.573,-1.81-.113*j,.353,.013,brass);
    }
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      rivet(x+.113*Math.sin(a),.06+.113*Math.cos(a),.805,.021,gold);
    }
    // Low tension stays run diagonally behind the ferry and buckle into
    // the gearbox. Secondary winding insulators sit behind the original mast.
    for(let j=0;j<3;j++){
      tube([x+.92*s,-1.78,-.71+j*.07],[x+1.32*s,-3.132,-.71+j*.07],.054,brass);
      const u=x+s*(s<0?-.36:.22)+j*.113;
      tube([u,3.599,z],[u,3.78+j*.075,z],.025,copper);
      tube([u,3.77+j*.075,z],[u,3.825+j*.075,z],.044,cream,'paint',7);
    }
  }

  // A low service port at either side of the canyon. Forced perspective:
  // the far warehouses have smaller windows and flatter, cooler paint.
  function harbor(s) {
    const rnd=seedNoise(s<0?714:2739);
    const colors=[0x163743,0x345b5e,0x263e4b,0x294d56,0x855138];
    const lamp=()=>[0xffb454,0xf07838,0xffda7e,0xffc277][Math.floor(rnd()*4)];
    const ground=-3.198;
    for(let row=0;row<2;row++){
      const z=row?-1.51:-3.32;
      for(let j=0;j<6;j++){
        const x=s*(1.67+j*.274+row*.36),h=.11+rnd()*(row ? .55 : .89);
        const y=ground+h, r=.085+.039*rnd();
        const shade=colors[Math.floor(rnd()*colors.length)];
        if(j%3===0){
          tube([x,ground,z],[x,y,z],r,shade,'paint',9);
          tube([x,y,z],[x,y+.117,z],r+.019,copper,'metal',9,.057);
        } else {
          panel([x,ground+h/2,z],[r*2,h,.31],shade,0);
          panel([x,y,z],[r*2+.032,.05,.35],ink,0);
        }
        if(rnd()<.58){
          const mast=y+.14+rnd()*.25;
          tube([x,y,z],[x,mast,z],.019,steel,'metal',6,.011);
          if(rnd()<.78)rivet(x,mast,z,.021,lamp());
        }
        for(let b=0;b<3&&h>b*.13+.11;b++){
          for(const d of [-1,1])if(rnd()>.38)
            panel([x+d*.037,y-.093-b*.108,z+.154],[.046,.048,.016],lamp(),0,'light');
        }
      }
      const railX=s*(row?2.62:2.34);
      const dy=ground+.097+row*.026;
      panel([railX,dy,z+.211],[1.82,.085,.16],ink,0);
      for(let i=0;i<8;i++){
        const xi=railX+(.236*i-.824);
        tube([xi,dy,z+.28],[xi,dy+.18,z+.28],.009,brass,'metal',5);
        panel([xi,dy,z+.3],[.069,.02,.02],lamp(),0,'light');
      }
      tube([railX-.834,dy+.18,z+.28],[railX+.834,dy+.18,z+.28],.012,brass);
    }
    const mast=s*(s<0?2.23:2.64), z0=-2.68;
    const height=ground+(s<0?1.26:1.28);
    for(const dir of [-1,1])
      tube([mast+.135*dir,ground,z0],[mast+.034*dir,height,z0],.027,ink,'metal',7,.016);
    tube([mast+s*.26,height-.28,z0],[mast-s*.64,height+.041,z0],.03,copper);
    tube([mast+s*.23,height-.28,z0],[mast,height,z0],.014,steel);
    tube([mast,height,z0],[mast-s*.64,height+.041,z0],.011,brass);
    tube([mast-s*.59,height+.025,z0],[mast-s*.59,height-.37,z0],.009,soot);
    panel([mast-s*.59,height-.397,z0],[.086,.086,.073],ochre,0);
    panel([mast,height,z0],[.046,.046,.042],lamp(),0,'light');

    // Raised quay on timber piles, with a tiny rope drum and a maintenance
    // shelter. The two sides were repaired with different spare parts.
    const mid=3.97*s;
    for(let j=0;j<9;j++){
      const x=s*(2.41+j*.39);
      const edge=.86+.14*rnd();
      panel([x,-3.011,edge],[.375,.109,1.24],j%3===0?0x513737:0x724a36,0);
      tube([x,ground,edge+.52],[x,-2.94,edge+.52],.053,brass,'metal',7);
      if(j%3===0)panel([x,-2.897,edge+.52],[.097,.088,.096],lamp(),0,'light');
    }
    panel([mid,-3.106,1.51],[3.47,.082,.07],ink,0);
    const x=s*(s<0?2.79:4.91);
    panel([x,-2.693,.941],[.645,.543,.595],s<0?0x74352c:0x27616a,.038);
    panel([x,-2.387,.941],[.747,.102,.729],0x534331,.02,'metal');
    for(let j=-1;j<=1;j++){
      panel([x+.159*j,-2.604,1.24],[.114,.151,.032],lamp(),0,'light');
      panel([x+.159*j,-2.606,1.264],[.014,.151,.021],ink,0);
    }
    tube([x-.16,-2.349,.871],[x-.16,-2.129,.871],.064,soot);
    panel([x-.16,-2.115,.871],[.196,.043,.19],brass,0,'metal');
    const reel=s*(s<0?4.94:2.95);
    face(reel,-2.711,.72,.21,.48,ink,'metal',14);
    for(let j=0;j<7;j++)
      face(reel,-2.711,.782+j*.055,j===0||j===6 ? .248 : .22,.049,j%6?copper:steel,'metal',16);
    face(reel,-2.711,1.193,.069,.049,brass,'metal',8);
    wire([[reel,-2.62,1.04],[reel-.38*s,-2.911,1.06],[reel-.69*s,-2.93,1.37],
      [reel-.93*s,-3.17,1.81],[reel-.69*s,-3.167,2.16],[reel+.051*s,-3.173,2.111]],
      .027,copper,'metal',22);
    for(let i=0;i<3;i++)hoop([s*(5.11-.02*i),-3.157+.057*i,2.08],.344+.018*i,.03,
      i===1?0x9d5638:brass,'Y');
    const pipeX=s*5.56;
    for(let i=0;i<3;i++) {
      const x=pipeX-s*i*.25, y=-2.6+rnd()*.39;
      tube([x,ground,-.03],[x,y,-.03],.1,ink,'paint',9);
      tube([x,y-.22,-.03],[x,y,-.03],.12,i===0?copper:brass,'metal',9);
    }
    // Flush brass-headed set screws on the chart's perimeter.
    for(let i=0;i<8;i++)
      tube([s*(.31+i*.78),-3.205,3.25],[s*(.31+i*.78),-3.178,3.25],.043,
        i%2?gold:brass,'metal',8,.038);
  }

  function station(s) {
    const x = 4.27*s, z = -1.28;
    // Rounded pressure hull and clad vertical service trunks.
    band(x,z,-.19,1.14,6.08,s<0?0x2a505e:0x206268,'paint');
    band(x,z,3.10,1.14,.5,peacock,'paint',.84);
    band(x,z,3.39,.85,.11,brass);
    band(x,z,3.55,.66,.21,ink,'paint',.44);
    for (const y of [-2.94,-2.14,-1.10,1.10,1.74,2.32,2.84])
      band(x,z,y,1.18,.084,y===2.84?gold:ink);
    band(x,z,2.58,1.146,.37,soot,'paint');
    for(let i=-5;i<=5;i++) {
      const a = i*.263;
      const g = new RoundedBoxGeometry(.196,.235,.047,1,.019);
      const lit = i!==s*4 && i!==-s*2;
      wall.push(g.rotateY(a).translate(x+1.15*Math.sin(a),2.58,z+1.15*Math.cos(a)),
        lit ? (i===s ? 0xfff1c4 : 0xffaf53) : 0x406477, lit?'light':'paint');
    }
    vestments(s,x,z);
    // Warm copper pressure pipes on the tower flanks with repeating ferrules.
    for(let i=0;i<3;i++){
      const u = (5.31+.19*i)*s;
      const lower = -3.22 + i*.2;
      const bend = 2.17+.31*i;
      wire([[u,lower,-.41],[u,bend-.24,-.41],[u-.07*s,bend,-.45],
        [u-.32*s,bend+.14,-.51],[x,bend+.14,-.68]],.071,i===0?ink:copper,'metal',24);
      for(let k=0;k<6;k++) band(u,-.41,-2.51+.86*k,.098,.085,k%2 ? brass:steel);
    }
    // Machinery recess behind the propeller and a worn enamel cowl.
    const cy = .06;
    face(x,cy,-.65,1.13,.99,ink,'paint');
    face(x,cy,.32,1.08,.20,s<0?0x9f4826:peacock,'paint');
    face(x,cy,.50,.92,.07,soot);
    hoop([x,cy,.56],.96,.058,brass);
    hoop([x,cy,.60],.84,.018,steel);
    for (let i=0;i<20;i++){
      const a = i*TAU/20;
      rivet(x+1.037*Math.cos(a),cy+1.037*Math.sin(a),.524,.029,cream);
    }
    const impeller = group(root,'Ventilator',x,cy,.60);
    const fan = kit(impeller,finishes);
    for(let k=0;k<12;k++){
      const a = k*TAU/12;
      const blade = new RoundedBoxGeometry(.191,.64,.045,1,.02);
      blade.rotateY(s*.61).rotateZ(s*.24).translate(0,.489,0).rotateZ(a);
      fan.push(blade,k%3?0x47616a:0x617884,'metal');
    }
    fan.finish();
    motions.push(t=>{impeller.rotation.z = s*(.28*t+.23*Math.sin(1.5*t));});
    face(x,cy,.56,.245,.21,brass);
    face(x,cy,.76,.167,.041,petrol,'paint');
    face(x,cy,.797,.06,.025,cream,'light');
    // A diagonal tubular cradle carries the nose of the walkway.
    for (const z0 of [-.56,.40]){
      tube([3.53*s,.40,z0],[2.44*s,1.60,z0],.077,steel);
      tube([3.72*s,.47,z0],[2.74*s,1.58,z0],.039,copper);
    }
    // Cuffed seats prevent support rods ending midair at grazing angles.
    for(const [axis,dx,dy] of [[.40,3.53,.40],[-.56,3.53,.40]]) {
      face(s*dx,dy,axis-.101,.116,.212,brass,'metal',8);
      face(s*dx,dy,axis+.094,.053,.034,steel,'metal',6);
    }
    // Lower exchanger and slotted vent.
    panel([x,-2.21,-.08],[1.47,1.91,.71],petrol,.12);
    panel([x,-1.9,.295],[1.19,.91,.092],soot,.039);
    for (let k=0;k<7;k++)
      panel([x,-2.26+.12*k,.36],[1.08,.054,.108],k===5?brass:steel,.019);
    for(const dx of [-.62,.62])
      for(let j=0;j<7;j++) rivet(x+dx,-2.87+j*.24,.263,.029);
    // Slow, multicolored loops of armored cable leading to the lower sockets.
    for(let i=0;i<4;i++) {
      const y = -1.76-i*.24;
      wire([[2.52*s,1.48,-.27+i*.15],[2.68*s,.39,.035+i*.15],
        [(3.16+i*.20)*s,y,.61+i*.11],[4.08*s,y-.1,.64],[4.27*s,-2.77,.26]],
        i%2 ? .035 : .049, [soot,red,ink,brass][i],'metal',28);
    }
  }

  // Distressed paint caught in the joints of the walkway, and the exposed
  // docking contacts left behind at the head of each severed beam.
  function endPlate(s) {
    const rnd=seedNoise(s<0?938:116);
    panel([2.049*s,1.573,0],[.042,.216,.977],0x533831,.018,'metal');
    panel([2.025*s,1.571,0],[.014,.133,.847],soot,0,'paint');
    for(let j=-3;j<=3;j++){
      const z=j*.116;
      tube([s*2.009,1.566,z],[s*2.023,1.566,z],.05,j%2?brass:steel,'metal',8);
      tube([s*2,1.566,z],[s*2.012,1.566,z],.031,j%2?soot:copper,'paint',10);
    }
    for(let i=0;i<66;i++) {
      const u=.04+1.64*rnd()**1.7;
      const h=.002+.009*rnd(),w=.008+.035*rnd();
      const y=i%4===0?1.675-h:1.498+.07*rnd();
      const z=i%4!==0 && u<.724 && y<1.564 ? .596 : .583;
      panel([(2+u)*s,y,z],[w,h,.002],i%5===0?0x98633c:i%3===0?0x8c9c8f:0x213b44,
        0,'paint',(rnd()-.5)*.52);
    }
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      const x=s*(2.095+.251*j),z=(k-.5)*.96;
      tube([x,1.795,z],[x,1.803,z],.021,brass,'metal',6);
      panel([x,1.805,z],[.025,.002,.004],soot,0);
    }
  }

  function deck(s) {
    const c = 3.77*s;
    endPlate(s);
    panel([c+.024*s,1.576,0],[3.492,.29,1.11],ink,.044);
    for (const z of [.54,-.54]) {
      panel([c,1.58,z],[3.54,.211,.079],petrol,.022);
      for (let j=0;j<17;j++){
        const x = s*(2.065+j*.208);
        rivet(x,1.618,z+.043,.021,j%2?steel:gold);
        if (j<4 || j>13)
          panel([x,1.514,z+.043],[.083,.054,.009],ochre,0,'paint',.42*s);
      }
      panel([c,1.445,z],[3.54,.056,.096],brass,.018,'metal');
    }
    for (let j=0;j<14;j++) {
      const x = s*(2+(j+.5)*3.54/14);
      panel([x,1.76,0],[.24,.08,1.115],j===0?ochre:[0x5b7376,0x476673,0x4e6b74][j%3],.015);
    }
    panel([c,1.72,.56],[3.54,.036,.056],steel,.009,'metal');
    for(let j=0;j<7;j++){
      const x = s*(2.24+j*.49);
      panel([x,1.722,.593],[.215,.027,.013],j%3===1?ochre:cream,0,'light');
    }
    // Keep the front edge free for a clear view of the boots.
    for (let j=0;j<4;j++) {
      const x=s*(2.58+.86*j);
      tube([x,1.8,-.465],[x,2.26,-.465],.027,steel);
      band(x,-.465,2.279,.041,.057,brass);
    }
    for (let j=0;j<3;j++) {
      const x=s*(2.58+.86*j);
      wire([[x,2.26,-.465],[x+s*.43,2.15,-.465],[x+s*.86,2.26,-.465]],.018,gold);
    }
    const mast = 3.25*s;
    tube([mast,1.8,-.73],[mast,4.055,-.73],.072,ink,'metal',12,.039);
    for(const y of [1.9,2.44,3.36,3.81,4.05]) band(mast,-.73,y,.084,.067,brass);
    for(const z of [-.47,.36]) {
      wire([[mast,3.73,-.73],[2.91*s,2.56,z-.38],[2.63*s,1.732,z]],.024,soot);
      wire([[mast,3.84,-.73],[4.72*s,3.42,-1.17],[5.42*s,3.31,-2.95]],.014,steel);
    }
    const lantern = group(root,'Failed inspection light',2.17*s,1.438,.38);
    const lamp = kit(lantern,finishes);
    lamp.tube([0,0,0],[0,-.43,0],.017,soot);
    lamp.tube([0,-.39,0],[0,-.48,0],.053,brass,'metal',10,.133);
    lamp.tube([0,-.48,0],[0,-.65,0],.073,0xffaa3d,s===-1?'failing':'light');
    lamp.tube([0,-.65,0],[0,-.69,0],.113,brass);
    for(const j of [-1,1]) lamp.tube([j*.10,-.48,0],[j*.095,-.65,0],.012,ink);
    lamp.finish();
    motions.push(t=>{
      lantern.rotation.z = s*(.26+.14*Math.sin(4*t+.61*s)+.21*Math.exp(-1.35*t)*Math.sin(12*t));
    });
    // A snapped leaf hangs from one axle. Rounded tread ends, exposed
    // beams and bolts rotate together without disturbing the static lip.
    const leaf = group(root,'Broken tread',2.39*s,1.47,-.12);
    const tread = kit(leaf,finishes);
    for (let j=0;j<4;j++) {
      const y=-.21-j*.285;
      tread.panel([0,y,0],[.101,.27,.71],j===3?red:petrol,.032);
      tread.panel([0,y,.35],[.14,.235,.047],j===0?gold:steel,.012,'metal');
      tread.tube([0,y,.36],[0,y,.398],.035,brass,'metal',6);
    }
    for(const z of [-.26,.26])
      tread.tube([0,0,z],[0,-1.32,z],.034,brass);
    tread.finish();
    face(2.39*s,1.47,.16,.091,.29,steel);
    face(2.39*s,1.47,.45,.047,.039,gold,'metal',6);
    motions.push(t=>{
      const d = Math.max(0,t-(s===1?.28:.02));
      leaf.rotation.z = s*(.22 + .51*Math.exp(-1.22*d)*Math.cos(7*d) + .05*Math.sin(t*4));
    });

    // Folded hand-stitched semaphore. Two differently cut tails, a chalk
    // stripe, and a central dart follow a fixed curved fabric surface.
    const flag = group(root,'Signal pennant',mast,3.93,-.72);
    const fabric = kit(flag,finishes);
    const fold = (u,v) => [s*(.03+u*.97), -.46*v*(1-u*.28)-.124*u+.047*Math.sin(8*u),
      .12*Math.sin(10*u+.85*v)*u+.04*Math.sin(5*u)];
    const coords = [], uv = [], idx = [];
    for(let i=0;i<=18;i++) {
      const q=i/18;
      for(let j=0;j<=8;j++) {
        const v=j/8;
        const u=q - (1-Math.abs(v*2-1))*.23*Math.pow(q,6);
        coords.push(...fold(u,v));
        uv.push(u*3,v*4);
        if(i<18 && j<8){
          const k=i*9+j;
          idx.push(k,k+1,k+9,k+9,k+1,k+10);
        }
      }
    }
    const fabricGeo = new T.BufferGeometry();
    fabricGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    fabricGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    fabricGeo.setIndex(idx);
    fabricGeo.computeVertexNormals();
    fabric.push(fabricGeo,s<0?red:0xe08b33,'cloth');
    for (let j=0;j<2;j++) {
      const strip = Array.from({length:9},(_,i)=>fold(.2+j*.051,i/8));
      fabric.wire(strip,.012,cream,'cloth',10);
    }
    fabric.wire(Array.from({length:10},(_,i)=>fold(i/9,.024)),.009,ochre,'cloth');
    for(let j=1;j<=20;j++) {
      const u=j*.047;
      fabric.wire([fold(u,.925),fold(u+.009,.961),fold(u+.016,1)],.005,cream,'cloth',3);
    }
    fabric.finish();
    motions.push(t=>{
      flag.rotation.y = .12*Math.sin(3*t+s)+.03*Math.sin(12*t+s);
      flag.rotation.z = s*(.05+.095*Math.cos(4*t+s));
    });
  }

  for(const s of [-1,1]) {
    silos(s);
    station(s);
    harbor(s);
    deck(s);
  }
  wall.finish();
  root.add(tideChart(map));

  const fasteners = new T.InstancedMesh(new T.SphereGeometry(1,8,5),
    new T.MeshStandardMaterial({metalness:.5,roughness:.45}),bolts.length);
  fasteners.name = 'Peened brass and steel fasteners';
  bolts.forEach(([x,y,z,r,c],i)=>{
    fasteners.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r*.6).setPosition(x,y,z));
    fasteners.setColorAt(i,new T.Color(c));
  });
  fasteners.computeBoundingSphere();
  root.add(fasteners);

  // Animated mechanically on twos at 24 fps. No incremental integration.
  let lastExposure;
  function pose(time) {
    const t = Math.floor(Math.max(0,Math.min(4,time))*12+1e-7)/12;
    if (t===lastExposure) return;
    lastExposure=t;
    for(const motion of motions) motion(t);
    const lit = t<.16 || (t>=.25 && t<.58) || (t>=1.33 && t<1.5) || t>=3.67;
    finishes.failing.color.setScalar(lit?1:.046);
  }
  pose(0);
  return {root,pose,light:finishes.light};
}
