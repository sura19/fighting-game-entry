// Tidebreak Clash — the stage: a wooden lantern pier at dusk over calm water.
// Everything is drawn from code each frame: a gradient sky, a low sun, drifting
// clouds, far hills, the water with the sun's reflection, the pier deck and
// two paper lanterns on posts. Nothing here ever covers the fighters.

import { GROUND_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

const LANTERN_X = [150, 1130];

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, '#1b1440');
  sky.addColorStop(0.45, '#4b2a63');
  sky.addColorStop(0.75, '#c65f3c');
  sky.addColorStop(1, '#f2a65a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, 480);

  // Low sun, half-sunk behind the hills.
  const sunX = 640;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.4, 'rgba(255,170,90,0.45)');
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds.
  ctx.fillStyle = 'rgba(255,190,160,0.20)';
  for (let i = 0; i < 4; i++) {
    const cx = ((time * 0.12 + i * 340) % 1500) - 110;
    const cy = 90 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 8, 80, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills.
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(220, 380, 460, 452);
  ctx.quadraticCurveTo(700, 512, 900, 440);
  ctx.quadraticCurveTo(1100, 384, 1280, 452);
  ctx.lineTo(1280, 480);
  ctx.lineTo(0, 480);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, time) {
  const water = ctx.createLinearGradient(0, 480, 0, VIEW_HEIGHT);
  water.addColorStop(0, '#7a4a52');
  water.addColorStop(0.35, '#3d2c55');
  water.addColorStop(1, '#171233');
  ctx.fillStyle = water;
  ctx.fillRect(0, 480, VIEW_WIDTH, VIEW_HEIGHT - 480);

  // The sun's reflection: a shimmering column under the sun.
  for (let i = 0; i < 14; i++) {
    const y = 492 + i * 8;
    const w = 60 + i * 9 + Math.sin(time * 0.05 + i) * 12;
    ctx.fillStyle = `rgba(255,190,110,${0.28 - i * 0.016})`;
    ctx.fillRect(640 - w / 2, y, w, 3);
  }
  // Gentle wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 510 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_WIDTH; x += 32) {
      const yy = y + Math.sin(time * 0.03 + x * 0.01 + i * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawLantern(ctx, x, time) {
  // Post.
  ctx.fillStyle = '#2c1e14';
  ctx.fillRect(x - 5, GROUND_Y - 210, 10, 210);
  ctx.fillStyle = '#3d2a1a';
  ctx.fillRect(x - 9, GROUND_Y - 216, 18, 10);
  // Paper lantern, gently swaying and glowing.
  const sway = Math.sin(time * 0.02 + x) * 4;
  const lx = x + sway;
  const ly = GROUND_Y - 168;
  const glow = ctx.createRadialGradient(lx, ly, 6, lx, ly, 74);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 80, ly - 80, 160, 160);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 26, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d97b1e';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + i * 11, 24 - Math.abs(i) * 3, 6, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(lx - 8, ly - 40, 16, 8);
  ctx.fillRect(lx - 8, ly + 32, 16, 8);
  // Tassel.
  ctx.strokeStyle = '#e8c15a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, ly + 40);
  ctx.lineTo(lx + sway * 0.5, ly + 58);
  ctx.stroke();
}

function drawPier(ctx) {
  // Deck: warm planks with gaps, running the full width.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  for (let i = 0; i < 12; i++) {
    const x = i * 110;
    ctx.fillStyle = i % 2 === 0 ? '#6b4527' : '#54371f';
    ctx.fillRect(x, GROUND_Y, 106, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 106, GROUND_Y, 4, VIEW_HEIGHT - GROUND_Y);
  }
  // Front edge and nails.
  ctx.fillStyle = '#2c1e14';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(i * 110 + 53, GROUND_Y + 66, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // A rope railing behind the deck line, low and out of the fighters' way.
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 8);
  ctx.quadraticCurveTo(640, GROUND_Y + 6, VIEW_WIDTH, GROUND_Y - 8);
  ctx.stroke();
}

/** Draw the whole stage behind the fighters. `time` is the frame counter. */
export function drawStage(ctx, time) {
  drawSky(ctx, time);
  drawWater(ctx, time);
  drawPier(ctx);
  for (const x of LANTERN_X) drawLantern(ctx, x, time);
}
