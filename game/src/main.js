// main.js — Aurora Ridge: Sky Courier. Boots the canvas, runs the flight
// loop, owns the title / flying / end screens and the screenshot set-ups.

import { createPlane, stepPlane } from './flight-model.js';
import { createInput } from './input.js';
import { createMission, updateMission } from './missions.js';
import { makeProjector, drawSky, drawTerrain, drawRings, drawPlaneChase, drawPlaneShadow, drawCockpit, drawPostGrade } from './render-world.js';
import { drawHUD } from './hud.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let W = 0, H = 0;
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

const input = createInput(canvas);
let plane = createPlane();
let mission = createMission();
let camera = 'chase';           // 'chase' | 'cockpit'
let elapsed = 0;

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const s = setupShot(shot, plane, mission);
  camera = s.camera;
} else {
  mission.phase = 'title';
}

function reset() {
  plane = createPlane();
  mission = createMission();
  mission.phase = 'flying';
  mission.message = 'Climb away! First golden ring straight ahead.';
  camera = 'chase';
}

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  const dt = Math.min(0.05, t - (frame.last ?? t));
  frame.last = t;
  elapsed += dt;

  input.sample();
  if (input.takeCamera()) camera = camera === 'chase' ? 'cockpit' : 'chase';
  if (mission.phase === 'title' && input.takeStart()) reset();
  else if ((mission.phase === 'landed' || mission.phase === 'crashed') && (input.takeRestart() || input.takeStart())) reset();
  else input.takeStart();

  if (mission.phase === 'flying') {
    const prevZ = plane.z;
    stepPlane(plane, input, dt);
    updateMission(mission, plane, dt, prevZ);
    if (mission.phase === 'landed' || mission.phase === 'crashed') {
      status.textContent = `${mission.endTitle}. Score ${mission.score}. Press R to fly again.`;
    }
  } else if (mission.phase === 'title') {
    // Gentle attract flight: the Kestrel tours the valley behind the title.
    plane.propSpin += dt * 30;
    plane.roll = Math.sin(elapsed * 0.4) * 9;
    plane.z = 600 + Math.sin(elapsed * 0.11) * 120;
    plane.y = 165 + Math.sin(elapsed * 0.5) * 10;
  }

  render();
}

function render() {
  const project = makeProjector(ctx, W, H, plane, camera);
  drawSky(ctx, W, H, plane);
  drawTerrain(ctx, W, H, plane, project);
  drawRings(ctx, plane, project, mission.nextRing, mission.flash);
  if (camera === 'chase') {
    drawPlaneShadow(ctx, plane, project);
    drawPlaneChase(ctx, W, H, plane);
  } else drawCockpit(ctx, W, H, plane);
  drawPostGrade(ctx, W, H, elapsed);
  drawHUD(ctx, W, H, plane, mission, camera);

  if (mission.phase === 'title') drawTitle();
  if (mission.phase === 'landed' || mission.phase === 'crashed') drawEnd();
}

function drawTitle() {
  ctx.fillStyle = 'rgba(8,20,34,0.38)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('A U R O R A   R I D G E', W / 2, H * 0.20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 62px Georgia, serif';
  ctx.fillText('Sky Courier', W / 2, H * 0.20 + 62);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#dff2ff';
  ctx.fillText('Thread 8 golden rings down the coastal valley — then land on the runway by the sea.', W / 2, H * 0.20 + 100);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0f5';
  ctx.fillText('↑ climb · ↓ descend · ← → bank · A/D bank · W/S throttle · mouse hold to steer · C camera', W / 2, H * 0.20 + 132);
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 20px system-ui, sans-serif';
  const pulse = 0.75 + Math.sin(elapsed * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', W / 2, H * 0.20 + 172);
  ctx.globalAlpha = 1;
}

function drawEnd() {
  ctx.fillStyle = 'rgba(8,18,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = mission.phase === 'landed' ? '#8be28b' : '#ff9a86';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText(mission.endTitle, W / 2, H * 0.36);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '600 18px system-ui, sans-serif';
  wrapText(mission.endDetail, W / 2, H * 0.36 + 40, Math.min(620, W * 0.8), 24);
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 26px ui-monospace, monospace';
  ctx.fillText(`SCORE ${mission.score} · RINGS ${mission.ringsFlown}/8 · TIME ${mission.time.toFixed(0)}s`, W / 2, H * 0.36 + 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Press R to fly the mail run again', W / 2, H * 0.36 + 148);
}

function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

requestAnimationFrame(frame);
