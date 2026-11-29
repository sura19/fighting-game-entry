// Tidebreak Clash — the match: rounds, timer, hit-stop, screen shake, K.O.
// and the victory screen. Owns the two fighters and the particle system and
// drives one fixed 60 Hz tick per frame.

import {
  CONTROLS, FIGHTERS, GROUND_Y, ROUNDS_TO_WIN,
  ROUND_END_FRAMES, ROUND_INTRO_FRAMES, ROUND_SECONDS,
} from './config.js';
import { wasPressed } from './input.js';
import {
  createFighter, resetFighterForRound, resolveHit, separateFighters,
  updateFighter, FighterState,
} from './fighter.js';
import {
  createParticleSystem, spawnDust, spawnEmber, updateParticles,
} from './particles.js';
import { playBell, playKnockout, playWinJingle } from './audio.js';
import { drawStage } from './stage.js';
import { drawMatch, drawTitle } from './render.js';

export function createGame() {
  const game = {
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    secondsLeft: ROUND_SECONDS,
    frameInSecond: 0,
    p1: createFighter(FIGHTERS.kiko, 480, 1),
    p2: createFighter(FIGHTERS.bram, 800, -1),
    particles: createParticleSystem(),
    controls: CONTROLS,
    stage: { drawStage },
    hitstop: 0,
    shake: 0,
    roundEndLabel: '',
    roundEndSub: '',
    roundWinner: null,
    winner: null,
    demoFrozen: false,
  };
  return game;
}

function startRound(game) {
  resetFighterForRound(game.p1, 480, 1);
  resetFighterForRound(game.p2, 800, -1);
  game.secondsLeft = ROUND_SECONDS;
  game.frameInSecond = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.phase = 'intro';
  game.phaseFrame = 0;
}

export function startMatch(game) {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  game.winner = null;
  startRound(game);
}

function finishRound(game, winner, label, sub) {
  game.roundWinner = winner;
  game.roundEndLabel = label;
  game.roundEndSub = sub;
  game.phase = 'roundEnd';
  game.phaseFrame = 0;
  game.shake = 0;
  winner.roundsWon++;
  if (label === 'K.O.!') playKnockout();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    game.winner = winner;
    winner.state = FighterState.WIN;
    playWinJingle();
  }
}

function updateFight(game) {
  // Timer.
  game.frameInSecond++;
  if (game.frameInSecond >= 60) {
    game.frameInSecond = 0;
    game.secondsLeft--;
  }

  // Hit-stop freezes the fighters (but not the timer) for a few frames.
  if (game.hitstop > 0) {
    game.hitstop--;
    updateParticles(game.particles);
    return;
  }
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.9);

  updateFighter(game.p1, game.controls.p1, game.p2, game.particles);
  updateFighter(game.p2, game.controls.p2, game.p1, game.particles);
  separateFighters(game.p1, game.p2);

  const stop1 = resolveHit(game.p1, game.p2, game.particles);
  const stop2 = resolveHit(game.p2, game.p1, game.particles);
  const stop = Math.max(stop1, stop2);
  if (stop > 0) {
    game.hitstop = stop;
    if (stop >= 9) game.shake = 7;
    else if (stop >= 6) game.shake = 4;
  }

  updateParticles(game.particles);

  // Round end: K.O. or time up.
  if (game.p1.health <= 0 || game.p2.health <= 0) {
    const winner = game.p1.health > 0 ? game.p1 : game.p2;
    finishRound(game, winner, 'K.O.!', `${winner.name} takes round ${game.round}`);
    return;
  }
  if (game.secondsLeft <= 0) {
    const winner = game.p1.health === game.p2.health
      ? (game.p1.x < game.p2.x ? game.p1 : game.p2)
      : (game.p1.health > game.p2.health ? game.p1 : game.p2);
    finishRound(game, winner, 'TIME UP!', `${winner.name} takes round ${game.round} on health`);
  }
}

/** One fixed tick. Returns nothing; the game object is mutated in place. */
export function updateGame(game) {
  if (game.demoFrozen) return;
  game.phaseFrame++;

  if (game.phase === 'title') {
    updateParticles(game.particles);
    if (wasPressed('Enter') || wasPressed('NumpadEnter') || wasPressed('Space')) {
      startMatch(game);
    }
    return;
  }

  if (game.phase === 'intro') {
    updateParticles(game.particles);
    if (game.phaseFrame === 60) playBell();
    if (game.phaseFrame >= ROUND_INTRO_FRAMES) {
      game.phase = 'fight';
      game.phaseFrame = 0;
    }
    return;
  }

  if (game.phase === 'fight') {
    updateFight(game);
    return;
  }

  if (game.phase === 'roundEnd') {
    updateParticles(game.particles);
    if (game.phaseFrame >= ROUND_END_FRAMES) {
      if (game.winner) {
        game.phase = 'matchEnd';
        game.phaseFrame = 0;
      } else {
        game.round++;
        startRound(game);
      }
    }
    return;
  }

  if (game.phase === 'matchEnd') {
    updateParticles(game.particles);
    if (game.phaseFrame % 12 === 0) spawnEmber(game.particles, 640, GROUND_Y + 40);
    if (wasPressed('Enter') || wasPressed('NumpadEnter') || wasPressed('Space')) {
      startMatch(game);
    }
  }
}

/** Draw the current phase. `time` is a monotonically increasing frame count. */
export function drawGame(ctx, game, time) {
  if (game.phase === 'title') drawTitle(ctx, game, time);
  else drawMatch(ctx, game, time);
}

/** A stable snapshot for tests and debugging (exposed as window.__fight). */
export function gameSnapshot(game) {
  return {
    phase: game.phase,
    round: game.round,
    secondsLeft: game.secondsLeft,
    p1: { name: game.p1.name, health: game.p1.health, x: Math.round(game.p1.x), state: game.p1.state, roundsWon: game.p1.roundsWon },
    p2: { name: game.p2.name, health: game.p2.health, x: Math.round(game.p2.x), state: game.p2.state, roundsWon: game.p2.roundsWon },
    winner: game.winner ? game.winner.name : null,
  };
}
