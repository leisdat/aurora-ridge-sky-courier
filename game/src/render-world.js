// render-world.js — paints the Aurora Ridge valley in perspective on a 2D
// canvas, golden-hour grade: gradient-shaded terrain with slope light and
// depth haze, a winding valley road, pine forest, villages, a glittering
// sea, volumetric clouds, the runway, the golden rings, and the Kestrel
// herself — shaded, lit and shadowed — in chase view or under the cockpit.

import { WORLD, LANDMARKS, RINGS, terrainHeight, terrainKind, smoothNoise, hashNoise } from './terrain.js';

// Base albedo per terrain kind, as [r, g, b].
const KIND_RGB = {
  meadow: [96, 158, 74],
  forest: [52, 106, 56],
  beach: [232, 205, 138],
  rock: [128, 116, 100],
  snow: [238, 243, 244],
  sea: [38, 110, 168],
};
const HAZE = [216, 203, 178]; // warm distance haze, golden hour

function mix(a, b, t) { return a + (b - a) * t; }
function shade(rgb, light, hazeT) {
  const r = mix(rgb[0] * light, HAZE[0], hazeT);
  const g = mix(rgb[1] * light, HAZE[1], hazeT);
  const b = mix(rgb[2] * light, HAZE[2], hazeT);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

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

// World coordinates of a point given lateral offset and distance ahead.
function ahead(plane, lateral, dz) {
  const hr = (plane.heading * Math.PI) / 180;
  return {
    x: plane.x + lateral * Math.cos(hr) + dz * Math.sin(hr),
    z: plane.z - lateral * Math.sin(hr) + dz * Math.cos(hr),
  };
}

export function drawSky(ctx, W, H, plane) {
  const horizon = H * 0.46 + plane.pitch * 6;
  const g = ctx.createLinearGradient(0, 0, 0, horizon * 1.3);
  g.addColorStop(0, '#1d4e89');
  g.addColorStop(0.38, '#4a90c4');
  g.addColorStop(0.68, '#a8c8dd');
  g.addColorStop(0.88, '#f7cf9a');
  g.addColorStop(1, '#ffdfae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, Math.max(0, horizon * 1.3));
  // Sun with a wide warm glow, low over the sea at the valley's end.
  const sunX = W * 0.68, sunY = horizon * 0.40;
  let sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 240);
  sun.addColorStop(0, 'rgba(255,246,205,0.95)');
  sun.addColorStop(0.12, 'rgba(255,220,140,0.55)');
  sun.addColorStop(0.5, 'rgba(255,190,105,0.16)');
  sun.addColorStop(1, 'rgba(255,190,105,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
  ctx.fillStyle = '#fff6d2';
  ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 15, 0, Math.PI * 2); ctx.fill();
  // Volumetric clouds: layered puffs, lit on top, shadowed underneath.
  for (let i = 0; i < 12; i++) {
    const cz = i * 1050 + 600;
    const rel = ((cz - plane.z) % 12600 + 12600) % 12600;
    if (rel < 60 || rel > 5600) continue;
    const cx = W / 2 + (smoothNoise(i * 7.3) - 0.5) * W * 1.15;
    const cy = horizon * (0.20 + smoothNoise(i * 5.7) * 0.46);
    const s = Math.max(46, 11500 / rel) * (0.85 + smoothNoise(i * 9.1) * 0.5);
    volumetricCloud(ctx, cx, cy, s, i);
  }
}

function volumetricCloud(ctx, x, y, s, seed) {
  const puffs = 7;
  // Shadowed belly first, offset down.
  for (let k = 0; k < puffs; k++) {
    const px = x + (hashNoise(seed * 31 + k * 7) - 0.5) * s * 1.7;
    const py = y + (hashNoise(seed * 17 + k * 3) - 0.5) * s * 0.34 + s * 0.16;
    const pr = s * (0.30 + hashNoise(seed * 13 + k) * 0.30);
    const gr = ctx.createRadialGradient(px, py - pr * 0.3, pr * 0.1, px, py, pr);
    gr.addColorStop(0, 'rgba(233,238,244,0.85)');
    gr.addColorStop(0.75, 'rgba(214,224,234,0.62)');
    gr.addColorStop(1, 'rgba(214,224,234,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
  // Lit tops, warm on the sun side.
  for (let k = 0; k < puffs; k++) {
    const px = x + (hashNoise(seed * 31 + k * 7) - 0.5) * s * 1.6;
    const py = y + (hashNoise(seed * 17 + k * 3) - 0.5) * s * 0.30;
    const pr = s * (0.26 + hashNoise(seed * 13 + k) * 0.26);
    const gr = ctx.createRadialGradient(px + pr * 0.25, py - pr * 0.35, pr * 0.1, px, py, pr);
    gr.addColorStop(0, 'rgba(255,252,244,0.96)');
    gr.addColorStop(0.7, 'rgba(244,238,228,0.82)');
    gr.addColorStop(1, 'rgba(244,238,228,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
}

// Terrain: distance bands split across the valley, each quad lit by its
// slope against a low western sun and hazed by its distance — no stripes,
// the variation comes from seeded noise over the world itself.
export function drawTerrain(ctx, W, H, plane, project) {
  const bands = 52, near = 10, far = 5400, cols = 14;
  for (let b = bands - 1; b >= 0; b--) {
    const t0 = b / bands, t1 = (b + 1) / bands;
    const dz0 = near + (far - near) * t0 * t0;
    const dz1 = near + (far - near) * t1 * t1;
    const hazeT = Math.min(0.82, (dz0 / far) ** 1.35);
    for (let c = 0; c < cols; c++) {
      const lx0 = -1600 + (3200 / cols) * c;
      const lx1 = -1600 + (3200 / cols) * (c + 1);
      const w00 = ahead(plane, lx0, dz0), w10 = ahead(plane, lx1, dz0);
      const w11 = ahead(plane, lx1, dz1), w01 = ahead(plane, lx0, dz1);
      const pts = [
        project(w00.x, terrainHeight(w00.x, w00.z) - 2, w00.z),
        project(w10.x, terrainHeight(w10.x, w10.z) - 2, w10.z),
        project(w11.x, terrainHeight(w11.x, w11.z) - 2, w11.z),
        project(w01.x, terrainHeight(w01.x, w01.z) - 2, w01.z),
      ];
      if (pts.some((p) => !p)) continue;
      const cxw = (w00.x + w11.x) / 2, czw = (w00.z + w11.z) / 2;
      const kind = terrainKind(cxw, czw);
      const hC = terrainHeight(cxw, czw);
      const hE = terrainHeight(cxw + 60, czw);
      const hN = terrainHeight(cxw, czw + 60);
      // Slope light: faces turned toward the low sun catch more of it.
      let light = 0.92 + (hE - hC) * 0.006 + (hN - hC) * 0.002;
      // Seeded mottling so meadows and rock read as texture, not flat fill.
      light *= 0.90 + smoothNoise(cxw * 0.011 + czw * 0.013) * 0.22;
      light *= 0.97 + hashNoise(Math.round(cxw / 90) * 131 + Math.round(czw / 90) * 17) * 0.06;
      if (kind === 'sea') light = 0.95 + smoothNoise(czw * 0.02 + cxw * 0.004) * 0.18;
      ctx.fillStyle = shade(KIND_RGB[kind], Math.max(0.55, Math.min(1.22, light)), hazeT);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(pts[k].x, pts[k].y);
      ctx.closePath(); ctx.fill();
    }
  }
  drawRoad(ctx, plane, project);
  drawRunway(ctx, plane, project);
  drawForestAndVillages(ctx, plane, project);
  drawSeaGlitter(ctx, plane, project);
}

// A winding valley road following the river flat, with a pale centre wear.
function drawRoad(ctx, plane, project) {
  ctx.fillStyle = 'rgba(96,88,76,0.9)';
  for (let z = 0; z < WORLD.length - 300; z += 150) {
    const c0 = Math.sin(z * 0.0011) * 150 - 190;
    const c1 = Math.sin((z + 150) * 0.0011) * 150 - 190;
    const pts = [project(c0 - 9, 1.2, z), project(c0 + 9, 1.2, z), project(c1 + 9, 1.2, z + 150), project(c1 - 9, 1.2, z + 150)];
    if (pts.some((p) => !p) || pts[0].z > 3600) continue;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(pts[k].x, pts[k].y);
    ctx.closePath(); ctx.fill();
  }
}

function drawRunway(ctx, plane, project) {
  const z0 = WORLD.runwayZ - WORLD.runwayLength / 2;
  const z1 = WORLD.runwayZ + WORLD.runwayLength / 2;
  const hw = WORLD.runwayWidth / 2;
  const zn = Math.max(z0, plane.z + 4);
  const c = [project(-hw, 1, zn), project(hw, 1, zn), project(hw, 1, z1), project(-hw, 1, z1)];
  if (c.some((p) => !p)) return;
  // Asphalt with a subtle centre wear gradient.
  const grad = ctx.createLinearGradient(c[0].x, c[0].y, c[2].x, c[2].y);
  grad.addColorStop(0, '#3f444a');
  grad.addColorStop(1, '#585e64');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  for (let k = 1; k < 4; k++) ctx.lineTo(c[k].x, c[k].y);
  ctx.closePath(); ctx.fill();
  // Grass apron and a small hangar block beside the strip.
  const hang = project(hw + 60, 0, z0 + 260);
  if (hang && hang.z < 3000) {
    const s = hang.scale;
    ctx.fillStyle = '#7a4a30';
    ctx.fillRect(hang.x, hang.y - s * 0.55, s * 1.5, s * 0.55);
    ctx.fillStyle = '#54331f';
    ctx.beginPath();
    ctx.moveTo(hang.x - s * 0.1, hang.y - s * 0.55);
    ctx.lineTo(hang.x + s * 0.75, hang.y - s * 0.95);
    ctx.lineTo(hang.x + s * 1.6, hang.y - s * 0.55);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f7f3df';
  for (let z = zn + 50; z < z1 - 40; z += 110) {
    const a = project(-2.2, 1.4, z), b = project(2.2, 1.4, z), d = project(2.2, 1.4, z + 46), e = project(-2.2, 1.4, z + 46);
    if (!a || !b || !d || !e) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fill();
  }
  for (const side of [-1, 1]) {
    for (let z = z0 + 30; z < z1; z += 130) {
      const p = project(side * (hw + 3), 2, z);
      if (!p) continue;
      ctx.fillStyle = '#ffd34d';
      ctx.shadowColor = '#ffbe3c';
      ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 0.06), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
}

// Pine forest scattered over the lower slopes, plus the ridge villages.
function drawForestAndVillages(ctx, plane, project) {
  for (let i = 0; i < 340; i++) {
    const tx = (hashNoise(i * 3.7) - 0.5) * 2500;
    const tz = hashNoise(i * 9.3) * (WORLD.length - 600) + 200;
    if (Math.abs(tx) < 330) continue; // keep the valley floor clear
    const h = terrainHeight(tx, tz);
    if (h > 150 || tz > WORLD.seaZ) continue;
    const p = project(tx, h - 1, tz);
    if (!p || p.z > 2400 || p.z < 14) continue;
    const s = p.scale * (1.5 + hashNoise(i * 5.1) * 0.9);
    if (s < 0.7) continue;
    const dark = hashNoise(i * 7.9) > 0.5;
    ctx.fillStyle = dark ? '#2c5a30' : '#38703c';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.15);
    ctx.lineTo(p.x - s * 0.34, p.y - s * 0.35);
    ctx.lineTo(p.x + s * 0.34, p.y - s * 0.35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? '#356b38' : '#43834a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 0.78);
    ctx.lineTo(p.x - s * 0.42, p.y);
    ctx.lineTo(p.x + s * 0.42, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(p.x - s * 0.05, p.y - s * 0.1, s * 0.1, s * 0.12);
  }
  for (const lm of LANDMARKS) {
    const base = project(lm.x, terrainHeight(lm.x, lm.z), lm.z);
    if (!base || base.z > 4200) continue;
    const s = base.scale;
    if (lm.kind === 'lighthouse') {
      ctx.fillStyle = '#f2ede0';
      ctx.fillRect(base.x - s * 0.12, base.y - s * 1.5, s * 0.24, s * 1.5);
      ctx.fillStyle = '#c8452c';
      ctx.fillRect(base.x - s * 0.12, base.y - s * 1.05, s * 0.24, s * 0.3);
      ctx.fillStyle = '#ffd34d';
      ctx.shadowColor = '#ffbe3c'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(base.x, base.y - s * 1.55, s * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      for (let i = -1; i <= 1; i++) {
        const hx = base.x + i * s * 0.55;
        ctx.fillStyle = '#efe6d2';
        ctx.fillRect(hx - s * 0.21, base.y - s * 0.34, s * 0.42, s * 0.34);
        ctx.fillStyle = '#8a4430';
        ctx.beginPath();
        ctx.moveTo(hx - s * 0.27, base.y - s * 0.34);
        ctx.lineTo(hx, base.y - s * 0.58);
        ctx.lineTo(hx + s * 0.27, base.y - s * 0.34);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,205,90,0.95)';
        ctx.fillRect(hx - s * 0.07, base.y - s * 0.22, s * 0.13, s * 0.12);
      }
    }
  }
}

// Sun glitter on the bay: a bright path under the sun plus seeded sparkles.
function drawSeaGlitter(ctx, plane, project) {
  if (plane.z < WORLD.seaZ - 5200) return;
  for (let i = 0; i < 130; i++) {
    const gx = 260 + (hashNoise(i * 4.3) - 0.5) * 700;
    const gz = WORLD.seaZ + 120 + hashNoise(i * 8.7) * 1600;
    const p = project(gx, -10, gz);
    if (!p || p.z > 4200) continue;
    const tw = 0.35 + hashNoise(i * 3.3 + Math.floor(plane.z / 90)) * 0.65;
    ctx.fillStyle = `rgba(255,224,150,${0.5 * tw})`;
    ctx.fillRect(p.x - p.scale * 0.22, p.y, p.scale * 0.44, Math.max(1, p.scale * 0.045));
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

// The plane's soft shadow on the ground below — sells the altitude.
export function drawPlaneShadow(ctx, plane, project) {
  const gy = terrainHeight(plane.x, plane.z);
  const p = project(plane.x, gy + 1, plane.z + 6);
  if (!p) return;
  const alt = Math.max(0, plane.y - gy);
  const r = Math.max(8, p.scale * 2.6) * Math.max(0.35, 1 - alt / 500);
  ctx.fillStyle = `rgba(18,32,20,${Math.max(0.05, 0.34 - alt / 700)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The Kestrel in chase view: gradient-shaded airframe, lit canopy, panel
// lines, navigation lights and a blurred propeller disc.
export function drawPlaneChase(ctx, W, H, plane) {
  const cx = W / 2, cy = H * 0.66;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((plane.roll * Math.PI) / 180 * 0.55);
  ctx.translate(0, plane.pitch * 1.1);
  const s = Math.min(W, H) / 430;
  ctx.scale(s, s);
  // Main wing with a sunlit leading edge and shaded trailing edge.
  let wg = ctx.createLinearGradient(0, -10, 0, 16);
  wg.addColorStop(0, '#f07c2a');
  wg.addColorStop(0.55, '#e8641e');
  wg.addColorStop(1, '#b8480f');
  ctx.fillStyle = wg;
  roundRect(ctx, -118, -8, 236, 22, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,235,200,0.5)';
  roundRect(ctx, -118, -8, 236, 5, 3); ctx.fill();
  // Wing tip navigation lights.
  ctx.fillStyle = '#ff4b3e';
  ctx.beginPath(); ctx.arc(-116, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3eff7a';
  ctx.beginPath(); ctx.arc(116, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  // Fuselage: warm cream lit from above, tan in shadow below.
  let fg = ctx.createLinearGradient(-17, 0, 17, 0);
  fg.addColorStop(0, '#d9c49c');
  fg.addColorStop(0.38, '#f8efdb');
  fg.addColorStop(0.62, '#f3e6c8');
  fg.addColorStop(1, '#cbb489');
  ctx.fillStyle = fg;
  roundRect(ctx, -17, -58, 34, 108, 16); ctx.fill();
  // Courier cheatline and panel seams.
  ctx.fillStyle = '#e8641e';
  ctx.fillRect(-17, 6, 34, 5);
  ctx.strokeStyle = 'rgba(120,95,60,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(16, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, 26); ctx.lineTo(16, 26); ctx.stroke();
  // Tail feathers, shaded like the wing.
  ctx.fillStyle = wg;
  roundRect(ctx, -52, 38, 104, 15, 7); ctx.fill();
  roundRect(ctx, -6, 28, 12, 32, 5); ctx.fill();
  ctx.fillStyle = '#f6ead2';
  roundRect(ctx, -6, 28, 12, 10, 4); ctx.fill();
  // Canopy: deep glass with a sky highlight streak.
  let cg = ctx.createLinearGradient(-11, -36, 11, -4);
  cg.addColorStop(0, '#4d7ea3');
  cg.addColorStop(0.45, '#274b63');
  cg.addColorStop(1, '#16293a');
  ctx.fillStyle = cg;
  roundRect(ctx, -11, -36, 22, 32, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -7, -33, 5, 22, 2.5); ctx.fill();
  // Engine cowling and exhaust stain.
  ctx.fillStyle = '#2f353b';
  roundRect(ctx, -13, -68, 26, 14, 6); ctx.fill();
  ctx.fillStyle = 'rgba(60,50,40,0.35)';
  roundRect(ctx, -4, -54, 8, 12, 3); ctx.fill();
  // Propeller: translucent blur disc plus two blade streaks.
  ctx.fillStyle = 'rgba(235,240,245,0.13)';
  ctx.beginPath(); ctx.arc(0, -66, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,240,240,0.6)';
  ctx.lineWidth = 3;
  const pa = plane.propSpin % Math.PI;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * -30, -66 + Math.sin(pa) * -8);
  ctx.lineTo(Math.cos(pa) * 30, -66 + Math.sin(pa) * 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(0, -66, 3.6, 0, Math.PI * 2); ctx.fill();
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
  let dash = ctx.createLinearGradient(0, H * 0.55, 0, H);
  dash.addColorStop(0, '#39424b');
  dash.addColorStop(0.18, '#272e35');
  dash.addColorStop(1, '#14181d');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.62);
  ctx.quadraticCurveTo(W * 0.5, H * 0.52, W, H * 0.62);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  // Glareshield highlight line where the dash meets the windscreen.
  ctx.strokeStyle = 'rgba(190,220,250,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.615);
  ctx.quadraticCurveTo(W * 0.5, H * 0.515, W, H * 0.615);
  ctx.stroke();
  // Pillars with a soft inner shadow.
  ctx.fillStyle = '#1b2025';
  ctx.save();
  ctx.translate(W * 0.06, H * 0.30); ctx.rotate(0.22); ctx.fillRect(-14, -H * 0.32, 28, H * 0.36); ctx.restore();
  ctx.save();
  ctx.translate(W * 0.94, H * 0.30); ctx.rotate(-0.22); ctx.fillRect(-14, -H * 0.32, 28, H * 0.36); ctx.restore();
  // Engine cowl, shaded orange with a lit crown.
  let cowl = ctx.createLinearGradient(W * 0.40, 0, W * 0.60, 0);
  cowl.addColorStop(0, '#c24e12');
  cowl.addColorStop(0.5, '#f07c2a');
  cowl.addColorStop(1, '#c24e12');
  ctx.fillStyle = cowl;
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
  ctx.strokeStyle = '#0e1216';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 56); ctx.stroke();
  ctx.restore();
}

// Post grade: a warm wash, a gentle vignette and fine film grain laid over
// the whole frame so the render feels photographed, not plotted.
let grainPattern = null;
export function drawPostGrade(ctx, W, H, elapsed) {
  const warm = ctx.createLinearGradient(0, 0, 0, H);
  warm.addColorStop(0, 'rgba(255,170,80,0.05)');
  warm.addColorStop(0.6, 'rgba(255,150,60,0.02)');
  warm.addColorStop(1, 'rgba(30,40,90,0.06)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.42, W / 2, H * 0.5, Math.max(W, H) * 0.78);
  v.addColorStop(0, 'rgba(10,14,24,0)');
  v.addColorStop(1, 'rgba(10,14,24,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (!grainPattern) {
    const gc = document.createElement('canvas');
    gc.width = 140; gc.height = 140;
    const g2 = gc.getContext('2d');
    const img = g2.createImageData(140, 140);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 118 + Math.random() * 90;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    g2.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(gc, 'repeat');
  }
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.translate(-((elapsed * 37) % 140), -((elapsed * 53) % 140));
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, W + 140, H + 140);
  ctx.restore();
}
