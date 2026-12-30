// Run from project root with node --test game/rescue.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, sample } from './rescue.mjs';

const aimed = Object.freeze({ x: 0, y: 0, spread: 0.85 });
const first = Object.freeze({ x: 0.75, y: -0.6, spread: 0.25 });
const high = Object.freeze({ x: -0.08, y: 0.6, spread: 0.95 });
const low = Object.freeze({ x: 0.1, y: -0.62, spread: 0.75 });
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('initial take misses; center, open and land on the opposite lip', () => {
  assert.equal(evaluate(first).caught, false);
  assert.equal(sample(4, first).caught, false);
  assert.ok(sample(4, first).girl[1] < -3);
  const hit = evaluate(aimed);
  assert.equal(hit.caught, true);
  assert.equal(hit.closest, 0);
  assert.equal(hit.time, 2);
  const start = sample(0, aimed);
  assert.ok(dist(start.girl, [-2, 1.8, 0]) < 1e-12);
  assert.ok(start.bird[0] > 2 && start.bird[1] < 0 && start.bird[2] < 0);
  assert.equal(sample(1.99, aimed).caught, false);
  assert.equal(sample(2, aimed).caught, true);
  assert.ok(dist(sample(2, aimed).girl, [0,0,0]) < 1e-12);
  assert.ok(sample(2.2, aimed).girl[1] < 0);
  const end = sample(4, aimed);
  assert.ok(dist(end.girl, [2, 1.8, 0]) < 1e-12);
  assert.ok(end.bird[0] < 2 && end.bird[1] < 1.8 && end.bird[2] > 0);
});

test('steering and load-bearing wing spread each change the result', () => {
  for (const [change, hint] of [
    [{ x: 1 }, /left/], [{ x: -1 }, /right/],
    [{ y: 1 }, /lower/], [{ y: -1 }, /higher/],
    [{ spread: 0.54 }, /wings/],
  ]) {
    const pose = { ...aimed, ...change };
    const miss = evaluate(pose);
    assert.equal(miss.caught, false);
    assert.match(miss.hint, hint);
    assert.notDeepEqual(sample(1.5, pose), sample(1.5, aimed));
  }
  assert.equal(evaluate({ ...aimed, spread: 0.55 }).caught, true);
  const edge = {x: 0.25, y: 0, spread: 0.58};
  assert.equal(evaluate(edge).caught, false);
  assert.equal(evaluate({...edge, spread: 1}).caught, true);
  assert.ok(evaluate(high).time < 2 && evaluate(low).time > 2);
  assert.ok(dist(sample(2.5, high).bird, sample(2.5, low).bird) > 0.4);
});

test('nearest distance agrees with an independent ballistic reference for 441 controls', () => {
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    const pose = {x:i/10, y:j/10, spread:0.9};
    const hit = evaluate(pose);
    function gap(t) {
      const u = t - 2;
      const saddle = [1.25 * pose.x + 0.5*u + 1.15*u*u,
        1.05 * pose.y + u - 0.3*u*u, 1.45*u];
      return dist(saddle, [t-2, 1.8 + 1.2*t - 1.05*t*t, 0]);
    }
    assert.ok(Math.abs(gap(hit.time) - hit.closest) < 1e-10);
    for (let n = 0; n <= 400; n++) assert.ok(gap(n/100) >= hit.closest - 1e-10);
    assert.ok(hit.time > 1.5 && hit.time < 2.5);
    assert.equal(sample(4,pose).caught, hit.caught);
    if (!hit.caught) {
      const pass = sample(hit.time,pose);
      assert.ok(Math.abs(dist(pass.girl,pass.bird) - hit.closest) < 1e-10);
    }
  }
});

test('every lift sticks to the saddle and joins all motion segments with continuous velocity', () => {
  const h = 1e-6;
  let successes = 0;
  for (let i = -4; i <= 4; i++) for (let j = -10; j <= 10; j++) {
    for (const spread of [0.55, 0.72, 1]) {
      const p = {x:i/10, y:j/10, spread};
      const {caught, time} = evaluate(p);
      if (!caught) continue;
      successes++;
      assert.equal(sample(time - h,p).caught, false);
      assert.equal(sample(time,p).caught, true);
      for (let t = time; t <= 3.375; t += 1/24) {
        const { girl, bird } = sample(t,p);
        assert.deepEqual(girl, bird);
      }
      for (const t of [time - 0.32, time - 0.14, time, time + 0.38 - 0.17*spread, 3.375]) {
        const before = sample(t - h,p), at = sample(t,p), after = sample(t + h,p);
        for (const key of ['girl', 'bird']) {
          const a = before[key], b = at[key], c = after[key];
          assert.ok(dist(a, b) < 8*h && dist(b, c) < 8*h, 'position jump');
          const dv = b.map((v,k) => (a[k]-2*v+c[k])/h);
          assert.ok(Math.hypot(...dv) < 0.001, 'velocity jump');
        }
      }
    }
  }
  assert.ok(successes > 100);
});

test('same poses after reverse playback, coarse stepping, edits and range clamping', () => {
  for (const p of [first, high, aimed, low]) {
    const frames = Array.from({length:97}, (_,i) => sample(i/24,p));
    for (const fps of [30,60,144]) {
      for (let i = 4*fps; i >= 0; i--) {
        const f = i * 24 / fps;
        if (Number.isInteger(f)) assert.deepEqual(sample(i/fps,p), frames[f]);
      }
    }
    sample(1, { ...p, x: 0.12, spread: 0.58 });
    for (let i = 96; i >= 0; i--) assert.deepEqual(sample(i/24,p), frames[i]);
    assert.deepEqual(sample(-1,p), frames[0]);
    assert.deepEqual(sample(5,p), frames[96]);
  }
  assert.deepEqual(sample(1,{x:3,y:-9,spread:2}), sample(1,{x:1,y:-1,spread:1}));
});

test('weak wings buckle under the boots and roll clear before recovering', () => {
  const weak = { x: -0.03, y: 0.22, spread: 0.22 };
  const {time, caught} = evaluate(weak);
  assert.equal(caught, false);
  const touch = sample(time, weak);
  assert.deepEqual(touch.bird, touch.girl);
  const slip = sample(time+0.4, weak);
  assert.ok(slip.bird[1] < slip.girl[1]);
  assert.ok(slip.bird[2] > 1);
  assert.ok(slip.bank < -0.5);
  const end = sample(4, weak);
  assert.ok(end.girl[1] < end.bird[1] - 5 && !end.caught);
  for (const at of [time, time+0.4, time+1.05]) {
    const before = sample(at-1e-6,weak), now = sample(at,weak), after = sample(at+1e-6,weak);
    const dv = now.bird.map((v,i) => (before.bird[i]-2*v+after.bird[i])*1e6);
    assert.ok(Math.hypot(...dv) < 0.001);
  }
});
