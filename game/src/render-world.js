// render-world.js — paints the Aurora Ridge valley in perspective on a 2D
// canvas: layered sky, a strip-built coastal terrain, the runway, the golden
// rings, and the Kestrel herself in chase view or under the cockpit frame.

import { WORLD, LANDMARKS, RINGS, terrainHeight, terrainKind, smoothNoise } from './terrain.js';

const KIND_FILL = {
  meadow: ['#69a84f', '#5c9a45'],
  forest: ['#3d7a3a', '#356e33'],
  beach: ['#e6cf8d', '#dcc27e'],
  rock: ['#8d8577', '#7d7668'],
  snow: ['#f4f7f7', '#e6eded'],
  sea: ['#2e7fb8', '#2a74aa'],
};

// Project a world point into screen space for a camera riding with the plane.
export function makeProjector(ctx, W, H, plane, camera) {
  const camY = plane.y + (camera === 'chase' ? 7 : 1.2);
  const horizon = H * 0.46 + plane.pitch * 6;
  const focal = H * 1.05;
  const hr = (plane.heading * Math.PI) / 180;
  const cosH = Math.cos(hr), sinH = Math.sin(hr);
  const rollR = (-plane.roll * Math.PI) / 180;
  const cosR = Math.cos(rollR), sinR = Math.sin(rollR);
  return function project(wx, wy, wz) {
    let dx = wx - plane.x, dz = wz - plane.z;
    const rx = dx * cosH - dz * sinH;
    const rz = dx * sinH + dz * cosH;
    if (rz < 2) return null;
    let sx = (rx / rz) * focal;
    let sy = -((wy - camY) / rz) * focal;
    const bx = sx * cosR - sy * sinR;
    const by = sx * sinR + sy * cosR;
    return { x: W / 2 + bx, y: horizon + by, z: rz, scale: focal / rz };
  };
}

export function drawSky(ctx, W, H, plane) {
  const horizon = H * 0.46 + plane.pitch * 6;
  const g = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  g.addColorStop(0, '#2d6cb5');
  g.addColorStop(0.55, '#79b4dd');
  g.addColorStop(1, '#ffe3ae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, Math.max(0, horizon * 1.25));
  // Sun, low and golden over the sea at the valley's end.
  const sunX = W * 0.68, sunY = horizon * 0.42;
  const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  sun.addColorStop(0, 'rgba(255,244,200,0.95)');
  sun.addColorStop(0.25, 'rgba(255,214,120,0.55)');
  sun.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();
  // Drifting cloud puffs, seeded so they hold still in the world.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 14; i++) {
    const cz = i * 900 + 500;
    const rel = ((cz - plane.z) % 12600 + 12600) % 12600;
    if (rel < 60 || rel > 5200) continue;
    const cx = W / 2 + (smoothNoise(i * 7.3) - 0.5) * W * 1.1 + (smoothNoise(i * 3.1) - 0.5) * 300;
    const cy = horizon * (0.12 + smoothNoise(i * 5.7) * 0.5);
    const s = Math.max(10, 2600 / rel);
    cloud(ctx, cx, cy, s);
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
  ctx.arc(x + s * 0.45, y + s * 0.08, s * 0.36, 0, Math.PI * 2);
  ctx.arc(x - s * 0.45, y + s * 0.1, s * 0.33, 0, Math.PI * 2);
  ctx.fill();
}

// Strip-built terrain: far bands first, each split across the valley width.
export function drawTerrain(ctx, W, H, plane, project) {
  const bands = 46;
  const near = 12, far = 5200;
  for (let b = bands - 1; b >= 0; b--) {
    const t0 = b / bands, t1 = (b + 1) / bands;
    const dz0 = near + (far - near) * t0 * t0;
    const dz1 = near + (far - near) * t1 * t1;
    const cols = 12;
    for (let c = 0; c < cols; c++) {
      const x0 = -1500 + (3000 / cols) * c;
      const x1 = -1500 + (3000 / cols) * (c + 1);
      const hr = (plane.heading * Math.PI) / 180;
      // Sample the corners in world space, ahead of the plane.
      const corners = [
        [x0, plane.z + dz0 / Math.max(0.35, Math.cos(hr))],
        [x1, plane.z + dz0 / Math.max(0.35, Math.cos(hr))],
        [x1, plane.z + dz1 / Math.max(0.35, Math.cos(hr))],
        [x0, plane.z + dz1 / Math.max(0.35, Math.cos(hr))],
      ];
      // Lateral offset follows heading so the world does not slide sideways.
      const pts = corners.map(([lx, wz], i) => {
        const wx = lx + Math.sin(hr) * (wz - plane.z) + plane.x * 0 + (lx - plane.x * 0);
        const worldX = plane.x + (lx - 0) * Math.cos(hr) + (wz - plane.z) * Math.sin(hr);
        const worldZ = plane.z - (lx - 0) * Math.sin(hr) + (wz - plane.z) * Math.cos(hr);
        void wx; void i;
        return project(worldX, terrainHeight(worldX, worldZ) - 2, worldZ);
      });
      if (pts.some((p) => !p)) continue;
      const kind = terrainKind((corners[0][0] + corners[1][0]) / 2 + plane.x * Math.cos(hr), plane.z + dz0);
      const pair = KIND_FILL[kind];
      ctx.fillStyle = pair[b % 2];
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(pts[k].x, pts[k].y);
      ctx.closePath(); ctx.fill();
    }
  }
  drawRunway(ctx, plane, project);
  drawLandmarks(ctx, plane, project);
}

function drawRunway(ctx, plane, project) {
  const z0 = WORLD.runwayZ - WORLD.runwayLength / 2;
  const z1 = WORLD.runwayZ + WORLD.runwayLength / 2;
  const hw = WORLD.runwayWidth / 2;
  const c = [project(-hw, 1, z0), project(hw, 1, z0), project(hw, 1, z1), project(-hw, 1, z1)];
  if (c.some((p) => !p)) {
    // Runway behind or beside: still paint the near end if it projects.
    const n = [project(-hw, 1, Math.max(z0, plane.z + 4)), project(hw, 1, Math.max(z0, plane.z + 4)), project(hw, 1, z1), project(-hw, 1, z1)];
    if (n.some((p) => !p)) return;
    paintRunway(ctx, n, plane, project, Math.max(z0, plane.z + 4), z1);
    return;
  }
  paintRunway(ctx, c, plane, project, z0, z1);
}

function paintRunway(ctx, c, plane, project, z0, z1) {
  ctx.fillStyle = '#4a4f55';
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  for (let k = 1; k < 4; k++) ctx.lineTo(c[k].x, c[k].y);
  ctx.closePath(); ctx.fill();
  // Centreline dashes.
  ctx.fillStyle = '#f7f3df';
  for (let z = z0 + 60; z < z1 - 40; z += 110) {
    const a = project(-2.2, 1.4, z), b = project(2.2, 1.4, z), d = project(2.2, 1.4, z + 46), e = project(-2.2, 1.4, z + 46);
    if (!a || !b || !d || !e) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fill();
  }
  // Threshold bars and glowing edge lights.
  for (const side of [-1, 1]) {
    for (let z = z0 + 30; z < z1; z += 130) {
      const p = project(side * (WORLD.runwayWidth / 2 + 3), 2, z);
      if (!p) continue;
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 0.06), 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLandmarks(ctx, plane, project) {
  for (const lm of LANDMARKS) {
    const base = project(lm.x, terrainHeight(lm.x, lm.z), lm.z);
    if (!base || base.z > 4200) continue;
    const s = base.scale;
    ctx.fillStyle = lm.kind === 'lighthouse' ? '#f2ede0' : '#a5502f';
    if (lm.kind === 'lighthouse') {
      ctx.fillRect(base.x - s * 0.12, base.y - s * 1.5, s * 0.24, s * 1.5);
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(base.x, base.y - s * 1.55, s * 0.14, 0, Math.PI * 2); ctx.fill();
    } else {
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(base.x + i * s * 0.5 - s * 0.2, base.y - s * 0.34, s * 0.4, s * 0.34);
        ctx.fillStyle = '#6e3520';
        ctx.beginPath();
        ctx.moveTo(base.x + i * s * 0.5 - s * 0.26, base.y - s * 0.34);
        ctx.lineTo(base.x + i * s * 0.5, base.y - s * 0.55);
        ctx.lineTo(base.x + i * s * 0.5 + s * 0.26, base.y - s * 0.34);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#a5502f';
      }
    }
  }
}

// Golden rings: the next one burns bright, the rest wait pale in the haze.
export function drawRings(ctx, plane, project, nextRing, flash) {
  for (let i = RINGS.length - 1; i >= 0; i--) {
    if (i < nextRing) continue;
    const ring = RINGS[i];
    const centre = project(ring.x, ring.y, ring.z);
    if (!centre || centre.z > 5200) continue;
    const pts = [];
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      pts.push(project(ring.x + Math.cos(a) * 46, ring.y + Math.sin(a) * 46, ring.z));
    }
    if (pts.some((p) => !p)) continue;
    const active = i === nextRing;
    ctx.strokeStyle = active ? '#ffbf1f' : 'rgba(255,205,80,0.45)';
    ctx.lineWidth = active ? Math.max(3, centre.scale * 0.16) : Math.max(1.5, centre.scale * 0.08);
    ctx.shadowColor = active ? '#ffb400' : 'transparent';
    ctx.shadowBlur = active ? 18 + flash * 22 : 0;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}

// The Kestrel in chase view: cream and courier-orange, banking with the stick.
export function drawPlaneChase(ctx, W, H, plane) {
  const cx = W / 2, cy = H * 0.66;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((plane.roll * Math.PI) / 180 * 0.55);
  ctx.translate(0, plane.pitch * 1.1);
  const s = Math.min(W, H) / 430;
  ctx.scale(s, s);
  // Soft shadow under the airframe so she sits in the scene, not on it.
  ctx.fillStyle = 'rgba(20,40,20,0.18)';
  ctx.beginPath(); ctx.ellipse(6, 26, 120, 30, 0, 0, Math.PI * 2); ctx.fill();
  // Wing, broad and straight, with a shaded trailing edge.
  ctx.fillStyle = '#e8641e';
  roundRect(ctx, -118, -6, 236, 20, 9); ctx.fill();
  ctx.fillStyle = '#c24e12';
  roundRect(ctx, -118, 6, 236, 8, 4); ctx.fill();
  // Fuselage with a lit spine.
  ctx.fillStyle = '#f6ead2';
  roundRect(ctx, -17, -58, 34, 108, 16); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -5, -52, 7, 96, 3); ctx.fill();
  // Tail feathers.
  ctx.fillStyle = '#e8641e';
  roundRect(ctx, -52, 38, 104, 15, 7); ctx.fill();
  roundRect(ctx, -6, 30, 12, 30, 5); ctx.fill();
  // Canopy and nose.
  ctx.fillStyle = '#274b63';
  roundRect(ctx, -11, -34, 22, 30, 9); ctx.fill();
  ctx.fillStyle = '#33393f';
  roundRect(ctx, -13, -68, 26, 14, 6); ctx.fill();
  // Spinning propeller blur.
  ctx.strokeStyle = 'rgba(240,240,240,0.65)';
  ctx.lineWidth = 3;
  const pa = plane.propSpin % Math.PI;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * -30, -66 + Math.sin(pa) * -8);
  ctx.lineTo(Math.cos(pa) * 30, -66 + Math.sin(pa) * 8);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Cockpit view: cowl, pillars and a deep dashboard the HUD gauges sit on.
export function drawCockpit(ctx, W, H, plane) {
  ctx.fillStyle = '#22282e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.62);
  ctx.quadraticCurveTo(W * 0.5, H * 0.52, W, H * 0.62);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e363d';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.60);
  ctx.quadraticCurveTo(W * 0.5, H * 0.50, W, H * 0.60);
  ctx.lineTo(W, H * 0.66);
  ctx.quadraticCurveTo(W * 0.5, H * 0.56, 0, H * 0.66);
  ctx.closePath(); ctx.fill();
  // Pillars.
  ctx.fillStyle = '#1b2025';
  ctx.save();
  ctx.translate(W * 0.06, H * 0.30); ctx.rotate(0.22); ctx.fillRect(-14, -H * 0.32, 28, H * 0.36); ctx.restore();
  ctx.save();
  ctx.translate(W * 0.94, H * 0.30); ctx.rotate(-0.22); ctx.fillRect(-14, -H * 0.32, 28, H * 0.36); ctx.restore();
  // Engine cowl in the middle distance.
  ctx.fillStyle = '#e8641e';
  ctx.beginPath();
  ctx.moveTo(W * 0.40, H * 0.60);
  ctx.quadraticCurveTo(W * 0.5, H * 0.545, W * 0.60, H * 0.60);
  ctx.lineTo(W * 0.585, H * 0.635);
  ctx.quadraticCurveTo(W * 0.5, H * 0.585, W * 0.415, H * 0.635);
  ctx.closePath(); ctx.fill();
  // Control yoke, swinging with roll.
  ctx.save();
  ctx.translate(W / 2, H * 0.90);
  ctx.rotate((plane.roll * Math.PI) / 180 * 0.7);
  ctx.strokeStyle = '#12161a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 56); ctx.stroke();
  ctx.restore();
}
