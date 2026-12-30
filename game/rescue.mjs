// The bridge runs along X, with the lens looking down -Z. Origins are the
// soles of Azra's boots and the top of the bird's saddle, in stage units.
// Time is in seconds. Quantize only the puppet posing in the renderer.
// Every sample is independent so an editor can play backward or seek freely.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = v => {
  const u = clamp(v, 0, 1);
  return u * u * (3 - 2 * u);
};
const bridge = 1.8;
const halfGravity = 1.05;
const release = 3.375;
const launchSpeed = halfGravity * (4 - release);
const requiredSpread = 0.55;

function controls({ x, y, spread }) {
  return {
    dx: clamp(x, -1, 1) * 1.25,
    dy: clamp(y, -1, 1) * 1.05,
    wings: clamp(spread, 0, 1)
  };
}

// r = time relative to the central keyframe. The girl leaves the lip at
// speed (1,1.2,0) and crosses the origin 2 seconds later.
function fall(r) {
  return [r, -3 * r - halfGravity * r * r, 0];
}

// Relative trajectory of the uncorrected saddle from the falling feet.
// The approach crosses the plane of the bridge from behind.
function offset(r, p) {
  return [p.dx - 0.5 * r + 1.15 * r * r, p.dy + 4 * r + 0.75 * r * r, 1.45 * r];
}

function encounter(p) {
  // Solve d/dr (|offset|² / 2) = 0. Its derivative is positive throughout
  // the control range, so there is one closest pass. Fixed iterations keep
  // results independent of frame rate and the direction of timeline travel.
  let r = 0;
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = offset(r, p);
    const vx = -0.5 + 2.3 * r, vy = 4 + 1.5 * r, vz = 1.45;
    const slope = x * vx + y * vy + z * vz;
    const curvature = vx * vx + vy * vy + vz * vz + 2.3 * x + 1.5 * y;
    r = clamp(r - slope / curvature, -2, 2);
  }
  const [x, y, z] = offset(r, p);
  const closest = Math.hypot(x, y, z);
  const reach = 0.14 + 0.22 * p.wings;
  const touches = closest <= reach;
  const caught = touches && p.wings >= requiredSpread;
  let hint = 'The saddle will catch her.';
  if (!touches) {
    // Compare offsets in the screen plane at the editable keyframe.
    if (Math.abs(x) > Math.abs(z)) hint = x > 0 ? 'Move left.' : 'Move right.';
    else hint = p.dy > 0 ? 'Aim lower.' : 'Aim higher.';
  } else if (!caught) hint = 'Open the wings wider.';
  return { touches, caught, closest, time: r + 2, hint };
}

/** Return closest free-path distance, its time, outcome and a short cue. */
export function evaluate(pose) {
  const { caught, closest, time, hint } = encounter(controls(pose));
  return { caught, closest, time, hint };
}

// The approach ends at the feet with matched position and velocity. The
// lateral correction is available only inside the wings' measured reach.
// The hinge folds down just before contact to take up the falling speed.
function approach(t, feet, p, pass) {
  const delta = offset(t - 2, p);
  if (pass.touches && t > pass.time - 0.32) {
    const dt = t - pass.time;
    if (dt >= 0) {
      // A folded wing cannot sustain the weight. Track the falling boots
      // until the bird tips toward the lens, then flare clear of her body.
      const tip = smooth(dt / 0.4);
      const recover = smooth((dt - 0.4) / 0.65);
      const slip = [0.32 * tip, -0.15 * tip, 1.45 * tip];
      return feet.map((v, i) => v + slip[i] + recover * (delta[i] - slip[i]));
    }
    const error = offset(pass.time - 2, p);
    const lead = smooth(1 + (t - pass.time) / 0.32);
    const tuck = smooth(1 + (t - pass.time) / 0.14);
    for (let i = 0; i < 3; i++) delta[i] = (delta[i] - lead * error[i]) * (1 - tuck);
  }
  return feet.map((v, i) => v + delta[i]);
}

function carry(t, p, contact) {
  const r = contact - 2;
  const impactY = fall(r)[1];
  const speed = -3 - 2 * halfGravity * r;
  const brake = 0.38 - 0.17 * p.wings;
  const dt = t - contact;
  // Cancel downward velocity under constant acceleration. More open wings
  // absorb the impact in less distance.
  if (dt < brake) return [t - 2, impactY + speed * dt * (1 - 0.5 * dt / brake), 0];

  // Hermite climb from the low point to a small ballistic dismount.
  const low = impactY + 0.5 * speed * brake;
  const duration = release - contact - brake;
  const u = (dt - brake) / duration;
  const arc = 16 * u * u * (1 - u) * (1 - u);
  const y = low + (bridge - low) * smooth(u) + launchSpeed * duration * u * u * (u - 1);
  return [t - 2 + (0.11 * p.dx - 0.16) * arc, y + 0.16 * p.wings * arc, -0.34 * arc];
}

/** Positive bank is CCW about +Z. Positive flap lifts both wingtips. Angles in radians. */
export function sample(t, pose) {
  t = clamp(t, 0, 4);
  const p = controls(pose);
  const pass = encounter(p);
  const caught = pass.caught && t >= pass.time;
  let girl, bird;
  if (!caught) {
    girl = fall(t - 2);
    bird = approach(t, girl, p, pass);
  } else if (t < release) {
    girl = carry(t, p, pass.time);
    bird = [...girl];
  } else {
    const d = t - release;
    const rise = bridge + launchSpeed * d;
    girl = [t - 2, rise - halfGravity * d * d, 0];
    // Clear the far lip by diving toward the camera.
    bird = [t - 2 - 1.8 * d * d, rise - 3.4 * d * d, 2.5 * d * d];
  }
  const dt = t - pass.time;
  const lifting = pass.caught ? smooth(dt / 0.19) * smooth((release - t) / 0.35) : 0;
  const turn = Math.sin(Math.PI * (t - 0.58) / 2);
  const buckle = pass.touches && !pass.caught ? smooth(dt / 0.26) * smooth((0.86 - dt) / 0.6) : 0;
  const bank = (0.29 * turn + 0.14 * p.dx) * (1 - 0.72 * lifting) - 1.08 * buckle;
  const flap = (0.16 + 0.38 * p.wings + 0.26 * lifting) * Math.cos(2 * Math.PI * 1.75 * dt) - 0.28 * buckle;
  return { girl, bird, bank, flap, caught };
}
