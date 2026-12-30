// Wick's final crossing. Normalized film time, world coordinates, Y up.
// Editor keys contain absolute x and y. Their depth belongs to the set.
export const targets = [
  {x:-.40, y:1.05, z:-1.10},
  {x:-.88, y:2.05, z:-2.90}
];
const radii=[.34,.28];
const launch=[2.35,2.63,.6], shoulder=[.78,2.69,.29], sun=[-1.52,2.42,-4.18];
const times=[0,1/6,1/3,2/3,1];

export function judgeFlight(keys) {
  const passed=targets.map(({x,y},i)=>
    Math.hypot(keys[i].x-x,keys[i].y-y)<=radii[i]+1e-12);
  const missed=passed.indexOf(false);
  if(missed===-1) return {lit:true,passed,hint:'Both lights aligned. Send Wick home.'};
  const dx=targets[missed].x-keys[missed].x;
  const dy=targets[missed].y-keys[missed].y;
  const direction=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'up':'down');
  const which=missed===0?'first':'second';
  return {lit:false,passed,hint:'Move the '+which+' key '+direction+'.'};
}

// Quintic Hermite interpolation. At each waypoint share a tangent on both
// sides and zero second derivative. A harmonic mean limits slopes so
// each coordinate stays between its endpoints, even on awkward edits.
function interpolate(points,i,u) {
  const slope=j=>(points[j+1]-points[j])/(times[j+1]-times[j]);
  function tangent(j){
    if(j===0) return .6*slope(0);
    if(j===4) return 0;
    const a=slope(j-1), b=slope(j);
    return a*b<=0?0:2*a*b/(a+b);
  }
  const step=times[i+1]-times[i], a=points[i], b=points[i+1];
  const v=1-u, h=u*u*u*(10-15*u+6*u*u);
  return a*(1-h)+b*h+step*(
    tangent(i)*u*v*v*v*(1+3*u)-tangent(i+1)*v*u*u*u*(1+3*v)
  );
}

export function flight(t,keys) {
  t=Math.min(1,Math.max(0,t));
  // Climb away from the machinery before diving through the first light.
  const i=t<times[1]?0:t<times[2]?1:t<times[3]?2:3;
  const u=(t-times[i])/(times[i+1]-times[i]);
  const bird=['x','y','z'].map((axis,j)=>interpolate([
    launch[j],shoulder[j],
    j===2?targets[0].z:keys[0][axis],
    j===2?targets[1].z:keys[1][axis],
    sun[j]
  ],i,u));

  // Lean into the port dive, countersteer between the lights and open
  // into a long final glide. The launch upstroke keeps the right wing
  // above the deck until the body is out over the gap.
  const between=keys[1].x-keys[0].x;
  const turn=Math.tanh(between*1.5);
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const bank=(.24+.15*Math.sin(Math.PI*5*t))*(1-ease((t-.14)/.26))
    - .28*turn*Math.sin(Math.PI*2*(t-.32))*ease((t-.2)/.2)*(1-ease((t-.68)/.27));
  const beats=t*6.5+1.4*t*t;
  const sweep=.45+.22*Math.sin(Math.PI*t)**2;
  const flap=.23+sweep*Math.cos(2*Math.PI*beats)
    *ease((t-.035)/.12)*(1-ease((t-.76)/.22));
  return {bird,bank,flap};
}

