// hud.js — flight instruments and readouts: altitude, speed and heading up
// top where a pilot scans them, an artificial horizon, throttle and fuel
// bars, and the mission line. Drawn lit, like real gauges at dusk.

import { headingLabel } from './flight-model.js';
import { roundRect } from './render-world.js';

function panel(ctx, x, y, w, h) {
  // Frosted glass: vertical gradient, a bright top edge, hairline border.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(24,40,58,0.78)');
  g.addColorStop(0.5, 'rgba(12,22,34,0.74)');
  g.addColorStop(1, 'rgba(8,15,24,0.80)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(150,205,255,0.30)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 1);
  ctx.lineTo(x + w - 10, y + 1);
  ctx.stroke();
}

function readout(ctx, x, y, label, value, unit, colour = '#bfe6ff') {
  ctx.fillStyle = 'rgba(160,200,230,0.85)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y);
  ctx.fillStyle = colour;
  ctx.font = '700 27px ui-monospace, monospace';
  ctx.fillText(value, x, y + 29);
  ctx.fillStyle = 'rgba(190,220,245,0.8)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText(unit, x, y + 43);
}

export function drawHUD(ctx, W, H, plane, mission, camera) {
  const topW = Math.min(560, W * 0.72);
  const x0 = (W - topW) / 2;
  panel(ctx, x0, 14, topW, 64);
  const col = topW / 4;
  const hdg = ((plane.heading % 360) + 360) % 360;
  readout(ctx, x0 + col * 0.5, 33, 'ALTITUDE', String(Math.max(0, Math.round(plane.y))), 'metres');
  readout(ctx, x0 + col * 1.5, 33, 'SPEED', String(Math.round(plane.speed * 3.6)), 'km/h', plane.stalled ? '#ff7b6b' : '#bfe6ff');
  readout(ctx, x0 + col * 2.5, 33, 'HEADING', `${String(Math.round(hdg)).padStart(3, '0')}°`, headingLabel(hdg));
  readout(ctx, x0 + col * 3.5, 33, 'SCORE', String(mission.score), `${mission.ringsFlown}/8 rings`, '#ffd34d');

  drawHorizonGauge(ctx, W - 118, 104, 52, plane);
  drawCompassStrip(ctx, W / 2, 96, hdg);
  drawSideBars(ctx, 18, H - 178, plane, mission);
  if (camera === 'cockpit') drawDashGauges(ctx, W, H, plane);

  // Mission line, bottom centre.
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(mission.message).width + 34;
  panel(ctx, (W - tw) / 2, H - 44, tw, 32);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(mission.message, W / 2, H - 23);

  if (plane.stalled && mission.phase === 'flying') {
    ctx.fillStyle = '#ff5f4a';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', W / 2, 138);
  }
  if (mission.flash > 0) {
    ctx.fillStyle = `rgba(255,190,40,${mission.flash * 0.16})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// Artificial horizon: sky and earth tilt with the plane's own attitude.
export function drawHorizonGauge(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate((-plane.roll * Math.PI) / 180);
  ctx.translate(0, plane.pitch * 1.6);
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 1.5);
  ctx.fillStyle = '#8a6b42';
  ctx.fillRect(-r * 1.5, 0, r * 3, r * 1.5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.5, 0); ctx.lineTo(r * 1.5, 0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - 6, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx + 20, cy);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,210,250,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(190,225,250,0.9)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HORIZON', cx, cy + r + 14);
}

export function drawCompassStrip(ctx, cx, y, hdg) {
  ctx.fillStyle = 'rgba(10,18,26,0.6)';
  roundRect(ctx, cx - 120, y - 13, 240, 24, 8); ctx.fill();
  ctx.fillStyle = '#cfeaff';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let k = -4; k <= 4; k++) {
    const d = ((Math.round((hdg + k * 10) / 10) * 10) % 360 + 360) % 360;
    const label = d % 90 === 0 ? ['N', 'E', 'S', 'W'][d / 90] : String(d).padStart(3, '0');
    ctx.fillText(label, cx + k * 25, y + 4);
  }
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(cx - 5, y - 13); ctx.lineTo(cx + 5, y - 13); ctx.lineTo(cx, y - 6);
  ctx.closePath(); ctx.fill();
}

function bar(ctx, x, y, w, label, frac, colour) {
  ctx.fillStyle = 'rgba(190,220,245,0.9)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, 12, 6); ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) { roundRect(ctx, x, y, w * Math.min(1, frac), 12, 6); ctx.fill(); }
}

export function drawSideBars(ctx, x, y, plane, mission) {
  panel(ctx, x - 6, y - 22, 168, 118);
  bar(ctx, x + 4, y + 8, 148, `THROTTLE  ${Math.round(plane.throttle * 100)}%`, plane.throttle, '#ffb340');
  bar(ctx, x + 4, y + 44, 148, `FUEL  ${Math.round(plane.fuel)}%`, plane.fuel / 100, plane.fuel < 25 ? '#ff7b6b' : '#69d27c');
  bar(ctx, x + 4, y + 80, 148, `AIRFRAME  ${100 - Math.round(plane.damage)}%`, 1 - plane.damage / 100, '#7cc4ff');
  void mission;
}

// Extra lit gauges that live on the cockpit dashboard itself.
export function drawDashGauges(ctx, W, H, plane) {
  const gy = H * 0.845;
  dial(ctx, W * 0.30, gy, 40, plane.speed * 3.6 / 420, `${Math.round(plane.speed * 3.6)}`, 'km/h');
  dial(ctx, W * 0.70, gy, 40, Math.max(0, plane.y) / 400, `${Math.max(0, Math.round(plane.y))}`, 'ALT m');
}

function dial(ctx, cx, cy, r, frac, value, unit) {
  ctx.fillStyle = '#12181e';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,205,250,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI * 0.75 + (k / 8) * Math.PI * 1.5;
    ctx.strokeStyle = '#9fd0f5';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.min(1, Math.max(0, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#dff2ff';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(value, cx, cy + r * 0.62);
  ctx.font = '600 8px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(180,215,245,0.8)';
  ctx.fillText(unit, cx, cy + r * 0.82);
}
