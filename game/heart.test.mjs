import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeHeart,points,sequence,advance} from './heart.mjs';

test('Five distinct ports close a continuous five-point star',()=>{
  assert.equal(points.length,5);
  assert.equal(sequence.length,6);
  assert.equal(sequence.at(-1),sequence[0]);
  assert.equal(new Set(sequence).size,5);
  assert.ok(points[sequence[0]].y>0);
  for(let i=0;i<5;i++){
    const a=points[sequence[i]],b=points[sequence[i+1]];
    assert.ok(Math.abs(Math.hypot(a.x,a.y)-.296)<1e-9);
    assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-2*.296*Math.sin(.4*Math.PI))<1e-9);
  }
});

test('Missteps preserve the last good stitch and tying off is terminal',()=>{
  let count=0;
  for(const target of sequence) {
    for(let i=-1;i<=5;i++)if(i!==target)assert.equal(advance(count,i),count);
    assert.equal(advance(count,null),count);
    count=advance(count,target);
  }
  assert.equal(count,sequence.length);
  for(const i of [...sequence,undefined])assert.equal(advance(count,i),count);
});

test('Sew, light and rewind without rebuilding geometry',()=>{
  const {root,pose}=makeHeart();
  const find=name=>root.getObjectByName(name);
  const cue=find('Next eyelet'), trail=find('Leading yarn');
  const seam=find('Scarlet plies'), star=find('Returning pulse');
  const geom=seam.geometry;
  let draws=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    draws++;
    const g=o.geometry;
    assert.ok(g.index.count>0);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name);
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count),o.name);
  });
  assert.ok(draws<=10);
  const limits=[];
  for(let count=0;count<=sequence.length;count++){
    const done=count===sequence.length,tip={x:.02,y:.11};
    pose(.17,count,tip,1);
    root.updateMatrixWorld(true);
    assert.equal(seam.visible,count>0);
    assert.equal(cue.visible,!done);
    assert.equal(trail.visible,count>0&&!done);
    assert.equal(star.visible,done);
    assert.equal(geom,seam.geometry);
    if(count)assert.ok(geom.drawRange.count>limits.at(-1));
    limits.push(geom.drawRange.count);
    if(!done){
      const p=points[sequence[count]];
      assert.equal(cue.position.x,p.x);
      assert.equal(cue.position.y,p.y);
    }
    if(trail.visible){
      const p=points[sequence[count-1]];
      assert.equal(trail.position.x,p.x);
      assert.equal(trail.position.y,p.y);
      const tipWorld=trail.localToWorld(new T.Vector3(.56,0,0));
      assert.ok(Math.hypot(tipWorld.x-tip.x,tipWorld.y-tip.y)<1e-7);
      pose(.17,count,p,0);
      assert.equal(trail.visible,false);
    }
  }
  assert.equal(limits.at(-1),geom.index.count);
  pose(0,6,null,1);
  const peak=star.material.opacity;
  pose(.5,6,null,1);
  assert.ok(star.material.opacity<peak);
  pose(.5,6,null,0);
  assert.equal(star.visible,false);
  for(let count=5;count>=0;count--){
    pose(9-count,count);
    assert.equal(geom.drawRange.count,limits[count]);
    assert.equal(trail.visible,false);
    assert.equal(cue.visible,true);
    assert.equal(star.visible,false);
  }
  const {min,max}=new T.Box3().setFromObject(root,true);
  assert.ok(min.x>=-.5&&max.x<=.5&&min.y>=-.5&&max.y<=.5);
  assert.ok(min.z>=-.0481&&max.z<=.09);
});
