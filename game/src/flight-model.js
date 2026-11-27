// flight-model.js — the little courier plane "Kestrel": honest arcade physics.
// Throttle feeds speed, speed feeds lift, bank turns the nose, and the ground
// always wins an argument. Everything the HUD shows comes from this state.

export function createPlane() {
  return {
    x: 0, y: 120, z: 0,          // position: lateral, altitude, distance (m)
    heading: 0,                  // degrees, 0 = straight down the valley
    pitch: 0, roll: 0,           // degrees, for feel and the horizon gauge
    speed: 62,                   // m/s
    throttle: 0.62,              // 0..1
    fuel: 100,                   // percent
    damage: 0,                   // percent, hard ring clips and ground scrapes
    gearDown: true,
    propSpin: 0,
    stalled: false,
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Advance the plane one step. input: {pitch, roll, throttleDelta} in -1..1.
export function stepPlane(p, input, dt) {
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // Controls answer less at low speed — discipline matters near the ground.
  const authority = clamp(p.speed / 55, 0.25, 1);
  p.pitch += (input.pitch * 34 * authority - p.pitch * 2.4) * dt;
  p.roll += (input.roll * 52 * authority - p.roll * 2.1) * dt;
  p.pitch = clamp(p.pitch, -28, 30);
  p.roll = clamp(p.roll, -62, 62);

  // Banked flight turns; a wings-level plane flies straight.
  p.heading += Math.sin((p.roll * Math.PI) / 180) * 26 * authority * dt;

  // Engine pulls toward a throttle-set speed; drag and climb bleed it off.
  const targetSpeed = 16 + p.throttle * 66;
  p.speed += (targetSpeed - p.speed) * 0.32 * dt;
  p.speed -= Math.sin((p.pitch * Math.PI) / 180) * 13 * dt;
  p.speed = clamp(p.speed, 0, 92);

  // Lift versus weight: below ~26 m/s the Kestrel stalls and mushes down.
  p.stalled = p.speed < 26;
  const climb = Math.sin((p.pitch * Math.PI) / 180) * p.speed;
  const sink = p.stalled ? -9 : -1.1;
  const vy = climb + sink - Math.abs(Math.sin((p.roll * Math.PI) / 180)) * 3.2;

  const hr = (p.heading * Math.PI) / 180;
  p.x += Math.sin(hr) * p.speed * dt;
  p.z += Math.cos(hr) * p.speed * dt;
  p.y += vy * dt;

  // Fuel burns with throttle; an empty tank turns the prop into a weathervane.
  p.fuel = Math.max(0, p.fuel - dt * (0.22 + p.throttle * 0.55));
  if (p.fuel <= 0) p.speed = Math.max(14, p.speed - 9 * dt);

  p.propSpin += dt * (4 + p.throttle * 46);
  return p;
}

export function headingLabel(deg) {
  const d = ((deg % 360) + 360) % 360;
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return pts[Math.round(d / 45) % 8];
}
