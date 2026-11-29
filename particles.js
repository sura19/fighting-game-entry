// Tidebreak Clash — particles: hit sparks, dust, floating damage numbers
// and the little lantern embers that drift over the victory screen.

export function createParticleSystem() {
  return { sparks: [], dust: [], texts: [], embers: [] };
}

/** A star-burst of sparks where a hit lands. */
export function spawnHitSparks(system, x, y, color, power) {
  const count = 10 + Math.floor(power * 2);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * (3 + power);
    system.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.floor(Math.random() * 10),
      maxLife: 24,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

/** A blue ring flash where a block absorbs a hit. */
export function spawnBlockSpark(system, x, y) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    system.sparks.push({
      x, y,
      vx: Math.cos(angle) * 3.2,
      vy: Math.sin(angle) * 3.2,
      life: 12, maxLife: 12,
      color: '#9fd8ff', size: 2.5,
    });
  }
}

/** Dust kicked up by a landing, a dash or a heavy step. */
export function spawnDust(system, x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    system.dust.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y - Math.random() * 4,
      vx: (Math.random() - 0.5) * 2.2,
      vy: -0.4 - Math.random() * 0.9,
      life: 18 + Math.floor(Math.random() * 10),
      maxLife: 28,
      size: 4 + Math.random() * 6,
    });
  }
}

/** A floating damage number that rises and fades. */
export function spawnDamageText(system, x, y, text, color) {
  system.texts.push({ x, y, text, color, life: 42, maxLife: 42 });
}

/** Golden embers drifting up for the victory screen. */
export function spawnEmber(system, x, y) {
  system.embers.push({
    x: x + (Math.random() - 0.5) * 900,
    y,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -0.5 - Math.random() * 0.8,
    life: 150 + Math.floor(Math.random() * 90),
    maxLife: 240,
    size: 1.5 + Math.random() * 2.5,
  });
}

export function updateParticles(system) {
  for (const s of system.sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.vx *= 0.94; s.life--;
  }
  system.sparks = system.sparks.filter((s) => s.life > 0);
  for (const d of system.dust) {
    d.x += d.vx; d.y += d.vy; d.vy += 0.02; d.vx *= 0.96; d.life--;
  }
  system.dust = system.dust.filter((d) => d.life > 0);
  for (const t of system.texts) {
    t.y -= 1.1; t.life--;
  }
  system.texts = system.texts.filter((t) => t.life > 0);
  for (const e of system.embers) {
    e.x += e.vx; e.y += e.vy; e.life--;
  }
  system.embers = system.embers.filter((e) => e.life > 0 && e.y > -10);
}

export function drawParticles(ctx, system) {
  for (const d of system.dust) {
    ctx.globalAlpha = (d.life / d.maxLife) * 0.35;
    ctx.fillStyle = '#c9b8a3';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of system.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const t of system.texts) {
    ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.6);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,8,20,0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  for (const e of system.embers) {
    ctx.globalAlpha = Math.min(0.9, (e.life / e.maxLife) * 1.4);
    ctx.fillStyle = '#ffd28a';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
