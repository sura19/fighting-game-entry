// Tidebreak Clash — everything the eye sees of the fighters and the match:
// the two fighters drawn as vector figures (silhouette, gi colour and pose
// tell them apart at a glance), the health bars, round pips, timer, banners
// and the title and victory screens.

import { GROUND_Y, MAX_HEALTH, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { FighterState } from './fighter.js';
import { drawParticles } from './particles.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draw one fighter as a vector figure. The figure always faces right in its
 * own space; the caller flips it with scale() for a fighter facing left.
 * `pose` is derived from the fighter's state inside this function.
 */
export function drawFighter(ctx, fighter, time) {
  const s = fighter.spec;
  const bob = fighter.state === FighterState.IDLE
    ? Math.sin(time * 0.09 + fighter.x * 0.01) * 2
    : 0;
  const lean = fighter.state === FighterState.HIT ? -0.28
    : fighter.state === FighterState.BLOCK || fighter.state === FighterState.BLOCKSTUN ? 0.12
    : fighter.state === FighterState.WALK ? 0.1
    : fighter.state === FighterState.ATTACK && fighter.attackKind === 'surge' ? 0.3
    : 0.04;
  const crouch = fighter.state === FighterState.BLOCK || fighter.state === FighterState.BLOCKSTUN ? 10
    : fighter.state === FighterState.ATTACK && fighter.attackKind === 'kick' ? 4
    : 0;
  const h = s.height;
  const flash = fighter.hitFlash > 0;
  // A hit flashes the fighter lighter, never blank white: the silhouette
  // and the gi colour must stay readable in a screenshot.
  const giColor = flash ? s.light : s.color;
  const skinColor = flash ? '#ffe9c9' : s.skin;
  const darkColor = flash ? s.color : s.dark;

  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob * 0 - crouch);
  ctx.rotate(lean * 0.4);
  ctx.scale(fighter.facing, 1);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, crouch + 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.state === FighterState.KO) {
    drawKnockedOut(ctx, s, flash);
    ctx.restore();
    return;
  }

  const legSwing = fighter.state === FighterState.WALK
    ? Math.sin(fighter.walkPhase) * 14 : 0;
  const jumpTuck = fighter.state === FighterState.JUMP ? 14 : 0;
  const attacking = fighter.state === FighterState.ATTACK;
  const armReach = attacking && fighter.attackKind === 'jab' ? 46
    : attacking && fighter.attackKind === 'surge' ? 40 : 0;
  const kickReach = attacking && fighter.attackKind === 'kick' ? 58 : 0;

  // Back leg.
  ctx.fillStyle = s.dark;
  roundRect(ctx, -22 - legSwing * 0.4, -52 + jumpTuck, 16, 52, 7);
  ctx.fill();
  // Front leg (extends on a kick).
  ctx.fillStyle = s.color;
  if (kickReach > 0) {
    ctx.save();
    ctx.translate(6, -46);
    ctx.rotate(-1.35);
    roundRect(ctx, 0, -8, 62, 15, 7);
    ctx.fill();
    // Foot.
    ctx.fillStyle = s.skin;
    roundRect(ctx, 54, -9, 18, 16, 6);
    ctx.fill();
    ctx.restore();
  } else {
    roundRect(ctx, 8 + legSwing * 0.4, -52 + jumpTuck, 16, 52, 7);
    ctx.fill();
  }

  // Torso: a gi top with a belt. Bram is broader, Kiko slimmer.
  const torsoW = s.id === 'bram' ? 56 : 44;
  const torsoH = h - 84;
  ctx.fillStyle = giColor;
  roundRect(ctx, -torsoW / 2, -96, torsoW, torsoH + 14, 12);
  ctx.fill();
  // Gi fold line.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2 + 8, -92);
  ctx.lineTo(4, -58);
  ctx.stroke();
  // Belt.
  ctx.fillStyle = darkColor;
  ctx.fillRect(-torsoW / 2 - 2, -58, torsoW + 4, 9);
  ctx.fillStyle = '#ffd28a';
  ctx.fillRect(2, -58, 8, 9);

  // Back arm.
  ctx.strokeStyle = giColor;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -88);
  ctx.lineTo(-26, -58 + (fighter.state === FighterState.BLOCK ? -14 : 0));
  ctx.stroke();

  // Head with headband. Kiko: slim head, long band tails. Bram: bigger head,
  // thicker brow, shoulder pad.
  const headY = -h + 12;
  if (s.id === 'bram') {
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.arc(-6, -88, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(6, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1020';
  ctx.beginPath();
  ctx.arc(14, headY - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Headband.
  ctx.fillStyle = s.id === 'kiko' ? '#ff5d73' : '#2b6cb0';
  ctx.fillRect(-10, headY - 12, 34, 7);
  // Band tails flutter behind.
  const flutter = Math.sin(time * 0.16 + fighter.x * 0.02) * 4;
  ctx.strokeStyle = s.id === 'kiko' ? '#ff5d73' : '#2b6cb0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, headY - 9);
  ctx.quadraticCurveTo(-26, headY - 6 + flutter, -36, headY + 2 + flutter);
  ctx.stroke();

  // Front arm: guard, jab extension, or raised on a surge.
  ctx.strokeStyle = giColor;
  ctx.lineWidth = 12;
  if (fighter.state === FighterState.BLOCK || fighter.state === FighterState.BLOCKSTUN) {
    ctx.beginPath();
    ctx.moveTo(6, -86);
    ctx.lineTo(26, -66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -80);
    ctx.lineTo(24, -56);
    ctx.stroke();
    // Guard shimmer.
    ctx.strokeStyle = 'rgba(159,216,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, -66, 26, -1.1, 1.1);
    ctx.stroke();
  } else if (armReach > 0) {
    ctx.beginPath();
    ctx.moveTo(8, -86);
    ctx.lineTo(8 + armReach, -84);
    ctx.stroke();
    // Fist.
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(10 + armReach, -84, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (attacking && fighter.attackKind === 'surge') {
    ctx.beginPath();
    ctx.moveTo(8, -86);
    ctx.lineTo(30, -104);
    ctx.stroke();
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(32, -106, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Relaxed guard: front fist up near the chin.
    ctx.beginPath();
    ctx.moveTo(8, -86);
    ctx.lineTo(24, -70);
    ctx.stroke();
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(26, -68, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKnockedOut(ctx, spec, flash) {
  // Lying flat on the deck, stars circling the head.
  ctx.fillStyle = flash ? spec.light : spec.color;
  roundRect(ctx, -58, -16, 116, 26, 12);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffe9c9' : spec.skin;
  ctx.beginPath();
  ctx.arc(66, -8, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = spec.id === 'kiko' ? '#ff5d73' : '#2b6cb0';
  ctx.fillRect(52, -20, 28, 6);
  ctx.fillStyle = spec.dark;
  roundRect(ctx, -52, -30, 18, 22, 7);
  ctx.fill();
  roundRect(ctx, -20, -30, 18, 22, 7);
  ctx.fill();
}

function drawHealthBar(ctx, x, y, w, fighter, alignRight, name, title, controlsHint) {
  const pct = Math.max(0, fighter.health / MAX_HEALTH);
  const ghostPct = Math.max(0, fighter.healthGhost / MAX_HEALTH);
  ctx.save();
  ctx.textAlign = alignRight ? 'right' : 'left';
  // Name and title above the bar.
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 4;
  ctx.fillText(name, alignRight ? x + w : x, y - 34);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(title, alignRight ? x + w : x, y - 12);
  ctx.shadowBlur = 0;
  // Bar frame.
  ctx.fillStyle = 'rgba(10,6,20,0.8)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6);
  ctx.fill();
  // Ghost (recently lost health, drains slowly).
  ctx.fillStyle = '#ffffff';
  const ghostW = w * ghostPct;
  if (alignRight) ctx.fillRect(x + w - ghostW, y, ghostW, 20);
  else ctx.fillRect(x, y, ghostW, 20);
  // Live health.
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, fighter.spec.light);
  grad.addColorStop(1, fighter.spec.color);
  ctx.fillStyle = grad;
  const liveW = w * pct;
  if (alignRight) ctx.fillRect(x + w - liveW, y, liveW, 20);
  else ctx.fillRect(x, y, liveW, 20);
  // Low-health pulse.
  if (pct > 0 && pct < 0.25) {
    ctx.strokeStyle = `rgba(255,60,60,${0.5 + 0.5 * Math.sin(Date.now() / 120)})`;
    ctx.lineWidth = 2;
    roundRect(ctx, x - 3, y - 3, w + 6, 26, 6);
    ctx.stroke();
  }
  // Controls hint under the bar.
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(controlsHint, alignRight ? x + w : x, y + 44);
  ctx.restore();
}

function drawPips(ctx, cx, y, won, total) {
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? '#ffd24a' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawTimer(ctx, secondsLeft, cx, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.85)';
  ctx.beginPath();
  ctx.arc(cx, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = secondsLeft <= 10 ? '#ff5d5d' : '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(secondsLeft), cx, y + 1);
  ctx.restore();
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,20,0.9)';
  ctx.strokeText(text, VIEW_WIDTH / 2, 300);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_WIDTH / 2, 300);
  if (sub) {
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 6;
    ctx.strokeText(sub, VIEW_WIDTH / 2, 372);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, VIEW_WIDTH / 2, 372);
  }
  ctx.restore();
}

/** The full in-match view: stage, fighters, particles, HUD and banners. */
export function drawMatch(ctx, game, time) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * game.shake,
      (Math.random() - 0.5) * game.shake,
    );
  }
  const { drawStage } = game.stage;
  drawStage(ctx, time);
  drawFighter(ctx, game.p1, time);
  drawFighter(ctx, game.p2, time);
  drawParticles(ctx, game.particles);
  ctx.restore();

  // HUD: health bars, timer, round pips.
  drawHealthBar(ctx, 48, 56, 470, game.p1, false, 'KIKO', 'the Swift Heron', game.controls.p1.hint);
  drawHealthBar(ctx, 762, 56, 470, game.p2, true, 'BRAM', 'the Heavy Bear', game.controls.p2.hint);
  drawTimer(ctx, game.secondsLeft, VIEW_WIDTH / 2, 68);
  drawPips(ctx, VIEW_WIDTH / 2 - 24, 116, game.p1.roundsWon, 2);
  drawPips(ctx, VIEW_WIDTH / 2 + 2, 116, game.p2.roundsWon, 2);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`ROUND ${game.round}  ·  BEST OF 3  ·  FIRST TO 2 WINS`, VIEW_WIDTH / 2, 150);
  ctx.restore();

  if (game.phase === 'intro') {
    banner(ctx, `ROUND ${game.round}`, game.phaseFrame < 55 ? 'Get ready…' : 'FIGHT!', '#ffd24a');
  } else if (game.phase === 'roundEnd') {
    banner(ctx, game.roundEndLabel, game.roundEndSub, game.roundEndLabel === 'K.O.!' ? '#ff5d5d' : '#ffd24a');
  } else if (game.phase === 'matchEnd') {
    banner(ctx, `${game.winner.name} WINS!`, 'Press ENTER for a rematch', '#ffd24a');
  }
}

/** The title screen: game name, both fighters, controls, start prompt. */
export function drawTitle(ctx, game, time) {
  const { drawStage } = game.stage;
  drawStage(ctx, time);
  // Idle fighters posing on the pier, out at the edges so they never cover
  // the controls table in the middle.
  const p1 = { ...game.p1, state: FighterState.IDLE, x: 225, y: GROUND_Y, facing: 1, hitFlash: 0 };
  const p2 = { ...game.p2, state: FighterState.IDLE, x: 1055, y: GROUND_Y, facing: -1, hitFlash: 0 };
  drawFighter(ctx, p1, time);
  drawFighter(ctx, p2, time);
  drawParticles(ctx, game.particles);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd24a';
  ctx.fillText('TIDEBREAK', VIEW_WIDTH / 2, 150);
  ctx.fillStyle = '#19c8b9';
  ctx.fillText('CLASH', VIEW_WIDTH / 2, 238);
  ctx.shadowBlur = 6;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game on the lantern pier', VIEW_WIDTH / 2, 292);
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('KIKO the Swift Heron  vs  BRAM the Heavy Bear', VIEW_WIDTH / 2, 330);

  // Controls table.
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8ff5e8';
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1 — KIKO', 300, 480);
  ctx.fillStyle = '#ffd28a';
  ctx.fillText('PLAYER 2 — BRAM', 700, 480);
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A / D  move      W  jump', 300, 512);
  ctx.fillText('S  block      F  jab', 300, 540);
  ctx.fillText('G  kick      H  surge dash', 300, 568);
  ctx.fillText('← / →  move      ↑  jump', 700, 512);
  ctx.fillText('↓  block      K  jab', 700, 540);
  ctx.fillText('L  kick      ;  surge dash', 700, 568);

  const pulse = 0.65 + 0.35 * Math.sin(time * 0.08);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = `rgba(255,210,74,${pulse})`;
  ctx.fillText('PRESS ENTER TO FIGHT', VIEW_WIDTH / 2, 640);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · Block to cut damage · Surge dashes through', VIEW_WIDTH / 2, 676);
  ctx.restore();
}
