// Tidebreak Clash — one fighter: movement, jumping, blocking and the three
// attacks, as a small state machine. The fighter never draws itself; render.js
// reads these fields and draws the pose they describe.

import {
  ARENA_LEFT, ARENA_RIGHT, GROUND_Y, GRAVITY, MAX_HEALTH,
  CHIP_FRACTION,
} from './config.js';
import { playBlock, playHit, playJump, playSwing } from './audio.js';
import { isHeld, wasPressed } from './input.js';
import { spawnBlockSpark, spawnDamageText, spawnDust, spawnHitSparks } from './particles.js';

export const FighterState = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  ATTACK: 'attack',
  BLOCK: 'block',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

export function createFighter(spec, x, facing) {
  return {
    spec,
    name: spec.name,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    state: FighterState.IDLE,
    stateFrame: 0, // frames spent in the current state
    attackKind: null,
    attackHasHit: false,
    surgeCooldown: 0,
    health: MAX_HEALTH,
    healthGhost: MAX_HEALTH, // the white bar that drains after the red one
    roundsWon: 0,
    onGround: true,
    walkPhase: 0,
    hitFlash: 0,
  };
}

export function resetFighterForRound(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.state = FighterState.IDLE;
  fighter.stateFrame = 0;
  fighter.attackKind = null;
  fighter.attackHasHit = false;
  fighter.surgeCooldown = 0;
  fighter.health = MAX_HEALTH;
  fighter.healthGhost = MAX_HEALTH;
  fighter.onGround = true;
  fighter.hitFlash = 0;
}

/** The rectangle of the fighter's body, for push-apart and hit tests. */
export function bodyBox(fighter) {
  const half = fighter.spec.width / 2;
  return {
    left: fighter.x - half,
    right: fighter.x + half,
    top: fighter.y - fighter.spec.height,
    bottom: fighter.y,
  };
}

/** The attack's hitbox while it is in its active frames, else null. */
export function activeHitbox(fighter) {
  if (fighter.state !== FighterState.ATTACK || !fighter.attackKind) return null;
  const move = fighter.spec.moves[fighter.attackKind];
  const inActive = fighter.stateFrame >= move.startup
    && fighter.stateFrame < move.startup + move.active;
  if (!inActive) return null;
  const front = fighter.x + fighter.facing * (fighter.spec.width / 2);
  const reach = front + fighter.facing * move.range;
  return {
    left: Math.min(front, reach),
    right: Math.max(front, reach),
    top: fighter.y - fighter.spec.height + 18,
    bottom: fighter.y - 8,
    move,
  };
}

function startAttack(fighter, kind, particles) {
  const move = fighter.spec.moves[kind];
  if (kind === 'surge' && fighter.surgeCooldown > 0) return;
  fighter.state = FighterState.ATTACK;
  fighter.stateFrame = 0;
  fighter.attackKind = kind;
  fighter.attackHasHit = false;
  fighter.vx = 0;
  if (kind === 'surge') {
    fighter.vx = fighter.facing * 9;
    spawnDust(particles, fighter.x, fighter.y, 8);
  }
  playSwing();
}

function startHit(fighter, move, blocked) {
  if (blocked) {
    fighter.state = FighterState.BLOCKSTUN;
    fighter.stateFrame = 0;
    fighter.vx = fighter.facing * -1.2;
    playBlock();
  } else {
    fighter.state = FighterState.HIT;
    fighter.stateFrame = 0;
    fighter.vx = fighter.facing * -move.knockback;
    fighter.hitFlash = 8;
    playHit(move.damage / 15);
  }
}

/**
 * Resolve one attacker's active hitbox against one defender.
 * Returns the hit-stop in frames when a hit lands, else 0.
 */
export function resolveHit(attacker, defender, particles) {
  const box = activeHitbox(attacker);
  if (!box || attacker.attackHasHit) return 0;
  const body = bodyBox(defender);
  const overlaps = box.right > body.left && box.left < body.right
    && box.bottom > body.top && box.top < body.bottom;
  if (!overlaps) return 0;
  attacker.attackHasHit = true;

  const facingAttacker = defender.facing === -attacker.facing
    || (defender.x - attacker.x) * attacker.facing > 0;
  const blocked = defender.state === FighterState.BLOCK && facingAttacker;
  const move = box.move;
  const hitX = defender.x - defender.facing * (defender.spec.width / 2 + 6);
  const hitY = defender.y - defender.spec.height * 0.62;

  if (blocked) {
    const chip = Math.max(1, Math.round(move.damage * CHIP_FRACTION));
    defender.health = Math.max(0, defender.health - chip);
    spawnBlockSpark(particles, hitX, hitY);
    spawnDamageText(particles, hitX, hitY - 30, `-${chip}`, '#9fd8ff');
    startHit(defender, move, true);
    return 3;
  }
  defender.health = Math.max(0, defender.health - move.damage);
  spawnHitSparks(particles, hitX, hitY, '#ffe066', move.damage);
  spawnHitSparks(particles, hitX, hitY, '#ffffff', move.damage * 0.6);
  spawnDamageText(particles, hitX, hitY - 30, `-${move.damage}`, '#ffe066');
  startHit(defender, move, false);
  if (defender.health <= 0) {
    defender.state = FighterState.KO;
    defender.stateFrame = 0;
    defender.vx = defender.facing * -6;
  }
  return move.hitstop;
}

/** Read one player's keys and drive the fighter for a frame. */
export function updateFighter(fighter, controls, opponent, particles) {
  fighter.stateFrame++;
  if (fighter.hitFlash > 0) fighter.hitFlash--;
  if (fighter.surgeCooldown > 0) fighter.surgeCooldown--;
  // The white ghost bar catches up to the red one a little later.
  if (fighter.healthGhost > fighter.health) {
    fighter.healthGhost = Math.max(fighter.health, fighter.healthGhost - 0.35);
  }

  if (fighter.state === FighterState.KO || fighter.state === FighterState.WIN) {
    applyPhysics(fighter, particles);
    return;
  }

  // Face the opponent while standing on the ground.
  if (fighter.onGround && fighter.state !== FighterState.ATTACK) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  const leftHeld = isHeld(controls.left);
  const rightHeld = isHeld(controls.right);
  const jumpPressed = wasPressed(controls.jump);
  const blockHeld = isHeld(controls.block);

  if (fighter.state === FighterState.HIT) {
    if (fighter.stateFrame >= 12) {
      fighter.state = FighterState.IDLE;
      fighter.stateFrame = 0;
    }
    applyPhysics(fighter, particles);
    return;
  }
  if (fighter.state === FighterState.BLOCKSTUN) {
    if (fighter.stateFrame >= 8) {
      fighter.state = FighterState.IDLE;
      fighter.stateFrame = 0;
    }
    applyPhysics(fighter, particles);
    return;
  }

  if (fighter.state === FighterState.ATTACK) {
    const move = fighter.spec.moves[fighter.attackKind];
    const total = move.startup + move.active + move.recovery;
    if (fighter.attackKind === 'surge' && fighter.stateFrame <= move.startup + move.active) {
      fighter.vx = fighter.facing * 9;
    } else if (fighter.stateFrame === move.startup) {
      fighter.vx = fighter.facing * move.lunge * 0.25;
    }
    if (fighter.stateFrame >= total) {
      if (fighter.attackKind === 'surge') fighter.surgeCooldown = move.cooldown;
      fighter.state = FighterState.IDLE;
      fighter.stateFrame = 0;
      fighter.attackKind = null;
      fighter.vx = 0;
    }
    applyPhysics(fighter, particles);
    return;
  }

  // Airborne: stay in the jump state and allow a little air control. The
  // ground chain below must not run mid-air, or a jump would end the
  // moment it began and the fighter would read as idle while flying.
  if (!fighter.onGround) {
    if (leftHeld) fighter.vx = -fighter.spec.walkSpeed * 0.7;
    else if (rightHeld) fighter.vx = fighter.spec.walkSpeed * 0.7;
    applyPhysics(fighter, particles);
    return;
  }

  // Free to act: blocking, jumping, walking or attacking.
  if (blockHeld && fighter.onGround) {
    fighter.state = FighterState.BLOCK;
    fighter.vx = 0;
  } else if (jumpPressed && fighter.onGround) {
    fighter.state = FighterState.JUMP;
    fighter.stateFrame = 0;
    fighter.vy = -fighter.spec.jumpSpeed;
    fighter.onGround = false;
    spawnDust(particles, fighter.x, fighter.y, 5);
    playJump();
  } else if (leftHeld || rightHeld) {
    fighter.state = FighterState.WALK;
    const dir = leftHeld ? -1 : 1;
    fighter.vx = dir * fighter.spec.walkSpeed;
    fighter.walkPhase += 0.28;
  } else {
    fighter.state = FighterState.IDLE;
    fighter.vx = 0;
  }

  // Attack inputs only count while standing on the ground.
  if (fighter.onGround && fighter.state !== FighterState.JUMP) {
    if (wasPressed(controls.surge)) startAttack(fighter, 'surge', particles);
    else if (wasPressed(controls.kick)) startAttack(fighter, 'kick', particles);
    else if (wasPressed(controls.jab)) startAttack(fighter, 'jab', particles);
  }

  applyPhysics(fighter, particles);
}

function applyPhysics(fighter, particles) {
  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y >= GROUND_Y) {
    if (!fighter.onGround && fighter.vy > 6) spawnDust(particles, fighter.x, GROUND_Y, 5);
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    fighter.onGround = true;
    if (fighter.state === FighterState.JUMP) {
      fighter.state = FighterState.IDLE;
      fighter.stateFrame = 0;
    }
  } else {
    fighter.onGround = false;
  }
  fighter.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, fighter.x));
  // Friction on the ground when not walking or lunging.
  if (fighter.onGround && fighter.state !== FighterState.WALK && fighter.state !== FighterState.ATTACK) {
    fighter.vx *= 0.7;
    if (Math.abs(fighter.vx) < 0.2) fighter.vx = 0;
  }
}

/** Keep the two bodies from overlapping: push them apart. */
export function separateFighters(a, b) {
  const boxA = bodyBox(a);
  const boxB = bodyBox(b);
  const overlap = Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
  if (overlap <= 0) return;
  const push = overlap / 2 + 0.5;
  if (a.x < b.x) {
    a.x = Math.max(ARENA_LEFT, a.x - push);
    b.x = Math.min(ARENA_RIGHT, b.x + push);
  } else {
    a.x = Math.min(ARENA_RIGHT, a.x + push);
    b.x = Math.max(ARENA_LEFT, b.x - push);
  }
}
