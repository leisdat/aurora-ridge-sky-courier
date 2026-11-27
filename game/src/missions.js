// missions.js — the Sky Courier sortie: thread every golden ring in order,
// then put the Kestrel down gently on the coastal runway before fuel runs out.

import { RINGS, RING_RADIUS, WORLD, terrainHeight } from './terrain.js';

export function createMission() {
  return {
    phase: 'title',        // title | flying | landed | crashed
    nextRing: 0,
    ringsFlown: 0,
    score: 0,
    time: 0,
    message: 'Thread all 8 golden rings, then land on the runway by the sea.',
    endTitle: '',
    endDetail: '',
    flash: 0,              // brief gold flash when a ring is threaded
  };
}

export function ringPassed(plane, ring) {
  const dx = plane.x - ring.x;
  const dy = plane.y - ring.y;
  return Math.hypot(dx, dy) < RING_RADIUS;
}

// Check the plane against the course each frame; returns nothing, mutates both.
export function updateMission(m, plane, dt, prevZ) {
  if (m.phase !== 'flying') return;
  m.time += dt;
  m.flash = Math.max(0, m.flash - dt * 2);

  const ring = RINGS[m.nextRing];
  if (ring && prevZ < ring.z && plane.z >= ring.z) {
    if (ringPassed(plane, ring)) {
      m.ringsFlown += 1;
      m.nextRing += 1;
      // Centre hits pay best: a clean thread is worth more than a clip.
      const off = Math.hypot(plane.x - ring.x, plane.y - ring.y);
      m.score += Math.round(500 - off * 6);
      m.flash = 1;
      m.message = m.nextRing >= RINGS.length
        ? 'All rings flown! Slow down and land on the runway ahead.'
        : `Ring ${m.ringsFlown} of ${RINGS.length} — next ring marked ahead.`;
    } else {
      m.nextRing += 1;
      plane.damage = Math.min(100, plane.damage + 4);
      m.message = 'Missed a ring — the mail for that village stays undelivered.';
    }
  }

  const ground = terrainHeight(plane.x, plane.z);
  const onRunway = Math.abs(plane.x) < WORLD.runwayWidth / 2 + 6 &&
    Math.abs(plane.z - WORLD.runwayZ) < WORLD.runwayLength / 2;

  if (plane.y <= ground + 2) {
    if (onRunway && plane.y <= 4) {
      judgeLanding(m, plane);
    } else if (plane.z > WORLD.seaZ && plane.y <= 0) {
      endSortie(m, 'DITCHED IN THE BAY', 'The Kestrel floats, the mail does not. Fly the rings again and aim for the grey strip.');
    } else {
      endSortie(m, 'CRASHED ON THE RIDGE', 'Terrain always wins. Keep speed above the stall and altitude above the ridges.');
    }
  }
  if (plane.damage >= 100) endSortie(m, 'AIRFRAME GAVE UP', 'Too many clipped rings and scrapes. Fly the centres, not the edges.');
  if (plane.fuel <= 0 && plane.speed < 20 && plane.y < 30) {
    endSortie(m, 'OUT OF FUEL', 'The tank ran dry short of home. Ease the throttle between rings to stretch it.');
  }
}

function judgeLanding(m, plane) {
  const gentle = plane.speed < 34;
  const aligned = Math.abs(((plane.heading % 360) + 360) % 360) < 25 || Math.abs(((plane.heading % 360) + 360) % 360) > 335;
  if (gentle && aligned && m.ringsFlown >= 5) {
    m.score += 800 + Math.round(plane.fuel * 10);
    endSortie(m, 'DELIVERED! MAIL RUN COMPLETE', `Touchdown at ${Math.round(plane.speed * 3.6)} km/h with ${m.ringsFlown}/8 rings flown.`);
    m.phase = 'landed';
  } else if (gentle) {
    m.score += 250;
    endSortie(m, 'DOWN, BUT THE RUN IS SHORT', 'You landed safely — next time thread at least 5 rings and line up with the strip.');
    m.phase = 'landed';
  } else {
    endSortie(m, 'HARD ARRIVAL — GEAR COLLAPSED', `You hit the strip at ${Math.round(plane.speed * 3.6)} km/h. Bleed speed on final, under 120 km/h.`);
  }
}

function endSortie(m, title, detail) {
  if (m.phase !== 'flying') return;
  m.phase = 'crashed';
  m.endTitle = title;
  m.endDetail = detail;
}
