// A suspended, copper-flecked glass sun. The glass, gilt arcs and motes all
// live in the set; the sky is behind them and Wick can fly in front of them.
import * as T from 'three'

const globeVert = /* glsl */`
  varying vec3 local, normalView, toLens;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    local = normal;
    normalView = normalMatrix * normal;
    toLens = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }`

const globeFrag = /* glsl */`
  uniform float clock, life, fade;
  varying vec3 local, normalView, toLens;

  // Smooth, face-seam-free pigment in the original coordinates of the sphere.
  float fleck(vec3 p) {
    p = fract(p * vec3(.1031,.11369,.13787));
    p += dot(p, p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
  }
  float field(vec3 p) {
    vec3 a=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec3 i=vec3(1.,0.,0.);
    vec4 h=mix(
      vec4(fleck(a),fleck(a+i.yxy),fleck(a+i.yyx),fleck(a+i.yxx)),
      vec4(fleck(a+i.xyy),fleck(a+i.xxy),fleck(a+i.xyx),fleck(a+1.)), f.x);
    vec2 k=mix(h.xz,h.yw,f.y);
    return mix(k.x,k.y,f.z);
  }
  void main() {
    vec3 n = normalize(local);
    float incidence = clamp(dot(normalize(normalView),normalize(toLens)), 0., 1.);
    float edge = 1.-incidence;
    float pulse = .5+.5*cos(clock*3.54);
    float w = .096*clock;
    vec3 q = vec3(.87*n.x+.49*n.y,.87*n.y-.49*n.x,n.z);
    vec3 drift=vec3(.18*sin(w),.12*cos(w),w*.27);
    float swirl = field(2.6*q+drift);
    vec3 p = q + vec3(swirl,-swirl,.21*swirl)*.37;
    float amber = .59*field(5.3*p-drift)+.28*field(12.8*p+drift)+.13*field(31.*p);
    float ink = 3.25*p.y + 3.8*amber + .52*sin(4.4*p.x+5.*swirl);
    // Brass leaf caught between successive swirls of red glass. Suppress
    // high-frequency decoration as the camera pulls away from the miniature.
    float thread = pow(max(0.,sin(ink*6.9)),7.)*(1.-smoothstep(.16,.9,fwidth(ink)));
    float grain = field(n*74.);
    float mica = smoothstep(.75,.9,grain)*(1.-smoothstep(.02,.09,length(fwidth(n))));
    float heat = clamp(.19 + (amber-.4)*1.62 + .15*swirl + .10*n.y
      + .08*pulse + .10*(grain-.5) + .22*thread + .48*mica,0.,1.);
    float flush = .24*sin(3.141593*life);
    float kindle = smoothstep(.05,.96,life+.2*(swirl-.5));
    vec3 pigment = mix(vec3(.23,.046,.051),vec3(.91,.30,.076),smoothstep(.04,.7,heat));
    pigment = mix(pigment,vec3(1.,.72,.25),smoothstep(.61,1.,heat));
    vec3 bright = mix(vec3(1.,.54,.145),vec3(1.,.995,.85),smoothstep(.11,.96,heat+flush));
    vec3 color = mix(pigment,bright,kindle);
    color += vec3(.092,.062,.015)*thread + vec3(.18,.15,.065)*mica;
    color = mix(color,vec3(1.,.65,.165),.52*pow(edge,1.65)*(1.-kindle));
    color = mix(color,vec3(1.,.965,.712),smoothstep(.57,.86,edge+thread*.08));
    gl_FragColor = vec4(pow(clamp(color*fade,0.,1.),vec3(2.2)),1.);
    #include <colorspace_fragment>
  }`

// Orbital dust has two populations. A few drifting embers persist at rest.
// As the heart returns, eight fine streams rush in, then scatter outward.
// Use the life parameter for every phase rather than a GPU particle history.
const dustVert = /* glsl */`
  uniform float clock, life, radius, workshop;
  attribute vec4 grain;
  varying vec3 tint;
  varying float strength;
  void main() {
    float angle=position.x, depth=position.y, orbit=position.z;
    float size=grain.x, delay=grain.y, family=grain.z, seed=grain.w;
    float sparkle = .65 + .35*sin(seed*137.+clock*(1.4+2.7*delay));
    float dist;
    if(family < .5) {
      angle += .14*clock*(.55+orbit) + life*.61;
      dist = radius + .055 + .87*orbit*orbit + .032*sin(.78*clock+seed*39.);
      strength = (.24+.61*sparkle)*(.65+.35*life);
    } else {
      float u = clamp(life*1.32-.32*delay,0.,1.);
      float inhale = smoothstep(0.,.47,u);
      float exhale = smoothstep(.50,1.,u);
      float extent = mix(.22,1.42,orbit);
      dist = radius + .015 + extent * (1.-inhale+exhale);
      angle += 1.78*inhale - .84*exhale + (.46-.62*exhale)*orbit;
      strength = smoothstep(0.,.19,u)*(1.-smoothstep(.67,1.,u))*(.55+.45*sparkle);
    }
    vec3 p=vec3(dist*cos(angle),dist*sin(angle)*.91,depth*(.28+.24*orbit));
    // Leave a clear flight lane to the two registration rings at lower right.
    float lane = smoothstep(.05,.34,p.x)*(1.-smoothstep(-.35,.08,p.y));
    strength *= (1.-lane)*(1.-.76*workshop);
    tint = mix(vec3(1.,.16,.018),vec3(1.,.855,.50),.22+.78*seed);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_PointSize = clamp((3.7+size*size*8.8)*(10./max(.1,-eye.z)),1.,25.);
    gl_Position=projectionMatrix*eye;
  }`
const dustFrag = /* glsl */`
  varying vec3 tint;
  varying float strength;
  void main(){
    vec2 p=gl_PointCoord-vec2(.5);
    float d=dot(p,p);
    float a=exp(-118.*d)+.21*exp(-19.*d);
    gl_FragColor = vec4(tint,clamp(a*strength,0.,1.));
    #include <colorspace_fragment>
  }`

function motes(uniforms) {
  const position=[], grain=[];
  let seed=7327
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<920;i++){
    const ambient=i<72, orbit=random()
    const angle=ambient ? (i%3)*2.0944 + orbit*4.4 + random()*.46 :
      (i%8)*Math.PI/4 + (random()-.5)*(.16+orbit*.54)
    position.push(angle,random()*2-1,orbit)
    grain.push(random(),random(),ambient?0:1,random())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('grain',new T.Float32BufferAttribute(grain,4))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),2.5)
  const points=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:dustVert,fragmentShader:dustFrag,
    depthWrite:false,transparent:true,toneMapped:false,blending:T.AdditiveBlending
  }))
  points.name='Loose flecks of gold leaf'
  points.raycast=()=>{}
  return points
}

// Partial gilded ellipses with little engraved leaf tips. The lower right
// is deliberately open. One geometry for the entire suspended wire armillary.
function armillary(){
  const vertices=[]
  const add=(a,b)=>vertices.push(...a,...b)
  function arc(rx,ry,start,end,slant,depth){
    function at(a,s=1) {
      const x=s*rx*Math.cos(a), y=s*ry*Math.sin(a)
      const c=Math.cos(slant),d=Math.sin(slant)
      return [x*c-y*d,x*d+y*c,depth+.11*Math.sin(a)]
    }
    const step=(end-start)/96
    for(let j=0;j<96;j++){
      const a=start+step*j
      add(at(a),at(a+step))
    }
    const tip=end-step*7
    for(const k of [-1,1]){
      add(at(tip-.092),at(tip,1+.039*k))
      add(at(tip,1+.039*k),at(tip+.092))
    }
  }
  arc(1.22,.62,.18,3.86,.34,-.22)
  arc(1.28,.668,.25,2.51,.34,-.24)
  arc(.71,1.125,.46,3.38,-.51,-.39)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({
    color:0xffbe73,transparent:true,opacity:.35,depthWrite:false,toneMapped:false,
    blending:T.AdditiveBlending
  }))
  lines.name='Gilt armillary'
  lines.raycast=()=>{}
  return lines
}

export function makeSolar(scene,sun,halo){
  const u={fade:{value:1},clock:{value:0},life:{value:0},radius:{value:.52},workshop:{value:0}}
  const old=sun.material
  sun.material=new T.ShaderMaterial({
    name:'Hand-pulled amber glass',uniforms:u,
    vertexShader:globeVert,fragmentShader:globeFrag,toneMapped:false
  })
  old.dispose()
  const group=new T.Group(), dust=motes(u), lines=armillary()
  group.name='The last exposure'
  group.position.copy(sun.position)
  group.add(dust,lines)
  scene.add(group)
  // At the equator the depth buffer masks the halo behind the globe,
  // protecting the fine copper surface. The stage owns halo gain and scale.
  halo.position.copy(sun.position)
  function update(t,life,out){
    u.clock.value=t
    u.life.value=T.MathUtils.clamp(life,0,1)
    u.workshop.value=T.MathUtils.clamp(out,0,1)
    u.radius.value=.52*sun.scale.x
    lines.scale.setScalar(.88+.24*u.life.value)
    lines.material.opacity=(.32+.13*Math.sin(Math.PI*u.life.value))*(1-.75*u.workshop.value)
    dust.geometry.setDrawRange(0,u.life.value>0&&u.life.value<1?920:72)
  }
  update(0,0,0)
  return update
}
