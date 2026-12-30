import test from 'node:test';
import assert from 'node:assert/strict';
import {flight,judgeFlight,targets} from './flight.mjs';

const key=(x,y)=>({x,y});
const off=[key(.9,-.25),key(-1.42,3.1)];

test('Exact editor poses, launch, sun, and bounded timeline',()=>{
  for(const k of [targets,off]){
    assert.deepEqual(flight(0,k).bird,[2.35,2.63,.6]);
    assert.deepEqual(flight(1,k).bird,[-1.52,2.42,-4.18]);
    assert.deepEqual(flight(1/3,k).bird,[k[0].x,k[0].y,-1.1]);
    assert.deepEqual(flight(2/3,k).bird,[k[1].x,k[1].y,-2.9]);
    assert.deepEqual(flight(-.01,k),flight(0,k));
    assert.deepEqual(flight(1.5,k),flight(1,k));
  }
});

test('Both radial tolerances are inclusive, independent, and ordered',()=>{
  const [a,b]=targets;
  const x=key(a.x+.34,a.y), y=key(b.x,b.y-.28);
  assert.deepEqual(judgeFlight([x,y]).passed,[true,true]);
  assert.equal(judgeFlight([x,y]).lit,true);
  x.x+=.0001;
  assert.deepEqual(judgeFlight([x,y]).passed,[false,true]);
  assert.match(judgeFlight([x,y]).hint,/first key left/);
  y.y-=.0001;
  assert.deepEqual(judgeFlight([x,y]).passed,[false,false]);
  assert.equal(judgeFlight([a,y]).lit,false);
  assert.match(judgeFlight([a,y]).hint,/second key up/);
  assert.equal(judgeFlight([key(a.x+.25,a.y+.25),b]).lit,false);
  assert.deepEqual(judgeFlight([b,a]).passed,[false,false]);
});

test('No tower intrusion, depth reversal, invalid transforms, or overshoot',()=>{
  for(const x1 of [-1.5,0,1.5])for(const x2 of [-1.5,0,1.5]){
    for(const y1 of [-2,3])for(const y2 of [-2,3]){
      const keys=[key(x1,y1),key(x2,y2)];
      let depth=.6;
      for(let frame=0;frame<=600;frame++){
        const {bird:[x,y,z],bank,flap}=flight(frame/600,keys);
        assert.ok([x,y,z,bank,flap].every(Number.isFinite));
        assert.ok(Math.abs(x)<2 || y>=2.4);
        assert.ok(z<=depth && z>=-4.18);
        assert.ok(Math.abs(bank)<.6 && Math.abs(flap)<.91);
        depth=z;
      }
    }
  }
});

test('Velocity passes through each knot continuously',()=>{
  const h=1e-6;
  for(const keys of [targets,off])for(const t of [1/6,1/3,2/3]){
    const a=flight(t-h,keys).bird, b=flight(t,keys).bird, c=flight(t+h,keys).bird;
    assert.ok(b.some((x,i)=>Math.abs(x-a[i])>h));
    for(let i=0;i<3;i++)assert.ok(Math.abs(c[i]-2*b[i]+a[i])/h<.0001);
  }
});

test('Scrubbing backward returns identical transforms without touching keys',()=>{
  const keys=Object.freeze(off.map(k=>Object.freeze({...k})));
  const forward=Array.from({length:145},(_,i)=>flight(i/144,keys));
  for(let i=144;i>=0;i--)assert.deepEqual(flight(i/144,keys),forward[i]);
});

