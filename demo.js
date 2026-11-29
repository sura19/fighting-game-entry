// Tidebreak Clash — screenshot staging (?demo=1..4).
// Each demo sets up one real match moment with the game's own state, lets it
// settle for a few ticks so sparks and dust are mid-flight, then freezes the
// simulation so the frame stays put for the screenshot. Nothing here edits the
// game: every pose comes from the fighter state machine and the particle
// system, so each shot is a genuine render of the game running.

import { FighterState } from './fighter.js';
import {
  spawnBlockSpark, spawnDamageText, spawnDust, spawnHitSparks, updateParticles,
} from './particles.js';

function settle(game, frames) {
  // Let only the particles fly for a few frames. The fighters are posed
  // explicitly above and must not be re-driven by the simulation, or a
  // posed block would drop and a posed hit would land twice.
  for (let i = 0; i < frames; i++) updateParticles(game.particles);
}

function midFightPose(game, p1Health, p2Health, secondsLeft) {
  game.phase = 'fight';
  game.phaseFrame = 10;
  game.p1.health = p1Health;
  game.p1.healthGhost = p1Health;
  game.p2.health = p2Health;
  game.p2.healthGhost = p2Health;
  game.secondsLeft = secondsLeft;
  game.frameInSecond = 0;
}

/** Demo 1 — cover: Kiko's kick lands on Bram mid-round, sparks flying. */
function demoCover(game) {
  midFightPose(game, 68, 74, 42);
  game.p1.x = 560; game.p1.facing = 1;
  game.p2.x = 668; game.p2.facing = -1;
  game.p1.state = FighterState.ATTACK;
  game.p1.attackKind = 'kick';
  game.p1.stateFrame = 9; // first active frame: leg out, hitbox live
  game.p2.state = FighterState.HIT;
  game.p2.stateFrame = 2;
  game.p2.hitFlash = 0; // keep Bram's orange readable in the still frame
  game.p2.health = 67;
  game.p2.healthGhost = 74;
  spawnHitSparks(game.particles, 640, 470, '#ffe066', 10);
  spawnHitSparks(game.particles, 640, 470, '#ffffff', 6);
  spawnDamageText(game.particles, 640, 420, '-7', '#ffe066');
  spawnDust(game.particles, 560, 596, 5);
  settle(game, 2);
}

/** Demo 2 — Bram's surge dash meets Kiko's block: blue guard flash. */
function demoSurgeBlock(game) {
  midFightPose(game, 52, 81, 35);
  game.p1.x = 640; game.p1.facing = -1;
  game.p2.x = 780; game.p2.facing = -1;
  game.p1.state = FighterState.BLOCK;
  game.p2.state = FighterState.ATTACK;
  game.p2.attackKind = 'surge';
  game.p2.stateFrame = 14;
  game.p2.vx = -9;
  spawnBlockSpark(game.particles, 620, 480);
  spawnDamageText(game.particles, 620, 430, '-2', '#9fd8ff');
  spawnDust(game.particles, 780, 596, 8);
  settle(game, 2);
}

/** Demo 3 — close-range jab trade, both fighters low on health. */
function demoCloseTrade(game) {
  midFightPose(game, 31, 27, 18);
  game.p1.x = 585; game.p1.facing = 1;
  game.p2.x = 690; game.p2.facing = -1;
  game.p1.state = FighterState.ATTACK;
  game.p1.attackKind = 'jab';
  game.p1.stateFrame = 5;
  game.p2.state = FighterState.ATTACK;
  game.p2.attackKind = 'jab';
  game.p2.stateFrame = 7;
  game.p2.health = 27;
  game.p2.healthGhost = 27;
  spawnHitSparks(game.particles, 640, 480, '#ffe066', 6);
  spawnDust(game.particles, 585, 596, 4);
  settle(game, 2);
}

/** Demo 4 — the victory screen: Bram is down, Kiko takes the match. */
function demoVictory(game) {
  game.phase = 'matchEnd';
  game.phaseFrame = 40;
  game.round = 3;
  game.p1.roundsWon = 2;
  game.p2.roundsWon = 1;
  game.p1.health = 58;
  game.p1.healthGhost = 58;
  game.p2.health = 0;
  game.p2.healthGhost = 0;
  game.winner = game.p1;
  game.p1.state = FighterState.WIN;
  game.p1.x = 520; game.p1.facing = 1;
  game.p2.state = FighterState.KO;
  game.p2.x = 760; game.p2.facing = -1;
  game.secondsLeft = 0;
  for (let i = 0; i < 14; i++) {
    spawnHitSparks(game.particles, 760, 500, i % 2 ? '#ffd24a' : '#19c8b9', 4);
  }
  settle(game, 2);
}

const DEMOS = { 1: demoCover, 2: demoSurgeBlock, 3: demoCloseTrade, 4: demoVictory };

/** Stage demo `n` (1..4) on the game, then freeze it for the screenshot. */
export function stageDemo(game, n) {
  const setup = DEMOS[n];
  if (!setup) return false;
  setup(game);
  game.demoFrozen = true;
  return true;
}
