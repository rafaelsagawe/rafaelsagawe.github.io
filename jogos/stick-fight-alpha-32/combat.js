'use strict';

/* ==========================================================================
   combat.js — lutadores, golpes, física, colisões e efeitos
   ========================================================================== */

const GRAVITY = 0.44;
const PUSH_MIN = 24;

function blankInput() {
  return {
    left: false, right: false, up: false, down: false,
    pressedUp: false, pressedLight: false, pressedHeavy: false, pressedKick: false, pressedSpecial: false
  };
}

function makeFighter(slot, charIndex, isCPU) {
  return {
    slot, charIndex, char: ROSTER[charIndex], isCPU, cpuLevel: 0,
    x: slot === 0 ? 132 : 252, y: 0, vx: 0, vy: 0, facing: slot === 0 ? 1 : -1,
    hp: START_HP, meter: 0, totalDamage: 0,
    state: 'idle', stateTime: 0, animTime: Math.random() * 9, walkPhase: 0,
    grounded: true, airTime: 0, crouching: false, guarding: false, guardHeld: false,
    blockstun: 0, hitstun: 0, hitstunMax: 1, invuln: 0, flash: 0,
    attack: null, downTimer: 0, buffer: null, denyFlash: 0,
    comboTimer: 0, comboHits: 0, comboDamage: 0, comboPopup: 0,
    specialBanner: 0, visible: true, ai: makeAI(),
    lastLandDust: 0
  };
}

function makeAI() {
  return {
    mode: 'wait', timer: 18 + Math.random() * 18, cooldown: 30 + Math.random() * 25,
    reaction: 0, comboLen: 1, comboStep: 0, jumpIn: false, jumpInChecked: false
  };
}

function startJump(f, inp) {
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  f.grounded = false;
  f.state = 'jump';
  f.y = 0.01;
  f.vy = -8.4 * Math.sqrt(f.char.stats.jump);
  f.vx = dir * 1.85 * f.char.stats.speed;
  f.airTime = 0;
  f.attack = null;
  f.crouching = false;
  f.guarding = false;
  f.guardHeld = false;
  sfx('jump');
  spawnDust(f.x, '#EADFC8', 4, -dir * 0.4);
}

function startAirAttack(f) {
  f.attack = {
    type: 'air', def: MOVES.air, frame: 0, connected: false, blocked: false,
    touched: false, hasHit: false, chain: 0, spawned: true, special: false, specialCfg: null
  };
  f.state = 'jump';
}

function startAttack(f, act, chain) {
  let def, sp = null;
  if (act === 'special') {
    if (f.meter < MAX_METER) { if (f.denyFlash <= 0) { sfx('deny'); f.denyFlash = 18; } return false; }
    sp = SPECIALS[f.char.id];
    const base = MOVES[sp.move];
    def = Object.assign({}, base, {
      damage: sp.damage, hitbox: sp.hitbox || base.hitbox, dash: sp.dash || 0,
      projectile: sp.projectile || null, projSpeed: sp.projSpeed || 0, projectileY: sp.projectileY || 0,
      special: true
    });
    f.meter = 0;
  } else {
    def = MOVES[act];
    if (!def) return false;
  }
  f.attack = {
    type: act, def, frame: 0, connected: false, blocked: false, touched: false, hasHit: false,
    chain: chain || 0, spawned: false, specialCfg: sp, special: !!def.special
  };
  f.state = 'attack';
  f.crouching = false;
  f.guarding = false;
  f.guardHeld = false;
  f.vx = 0;
  if (def.special) {
    f.specialBanner = 52;
    game.superBanner = { slot: f.slot, text: f.char.specialName, color: f.char.light, frames: 52 };
    sfx('special');
    for (let i = 0; i < 8; i++) {
      game.particles.push({
        x: f.x + rand(-9, 9), y: FLOOR - rand(4, 56), vx: rand(-0.7, 0.7), vy: rand(-1.8, -0.4),
        gravity: -0.01, drag: 0.97, life: rand(12, 26), maxLife: 26, color: f.char.light,
        size: rand(1, 2.6) | 0, shape: 'sq'
      });
    }
  }
  return true;
}

function updateFighter(f, opp, inp, allowControl) {
  if (f.denyFlash > 0) f.denyFlash--;
  if (f.flash > 0) f.flash--;
  if (f.invuln > 0) f.invuln--;
  if (f.blockstun > 0) f.blockstun--;
  if (f.specialBanner > 0) f.specialBanner--;
  if (f.comboPopup > 0) f.comboPopup--;
  if (f.comboTimer > 0) {
    f.comboTimer--;
    if (f.comboTimer === 0) { f.comboHits = 0; f.comboDamage = 0; }
  }
  if (f.buffer) {
    f.buffer.ttl--;
    if (f.buffer.ttl <= 0) f.buffer = null;
  }
  if (allowControl) {
    if (inp.pressedLight) f.buffer = { act: 'light', ttl: 9 };
    else if (inp.pressedHeavy) f.buffer = { act: 'heavy', ttl: 9 };
    else if (inp.pressedKick) f.buffer = { act: 'kick', ttl: 9 };
    else if (inp.pressedSpecial) f.buffer = { act: 'special', ttl: 9 };
  }
  f.animTime += 1;
  f.stateTime += 1;
  const bufferedAct = f.buffer && f.buffer.ttl > 0 ? f.buffer.act : null;

  if (f.attack && f.state === 'attack') {
    updateGroundAttack(f, allowControl, bufferedAct);
    return;
  }
  // Caído ou nocauteado: o estado precisa ser tratado antes do teste de "no ar".
  if (f.state === 'down' || f.state === 'ko') {
    updateDown(f, opp, inp, allowControl);
    return;
  }
  if (!f.grounded) {
    updateAir(f, opp, inp, allowControl, bufferedAct);
    return;
  }
  if (f.state === 'hit') {
    f.x = clamp(f.x + f.vx, STAGE_L, STAGE_R);
    f.vx *= 0.84;
    if (f.hitstun > 0) f.hitstun--;
    if (f.hitstun <= 0) { f.state = 'idle'; f.vx = 0; f.hitstun = 0; }
    f.animTime += 1;
    return;
  }
  updateNeutral(f, opp, inp, allowControl, bufferedAct);
}

function updateGroundAttack(f, allowControl, bufferedAct) {
  const a = f.attack, d = a.def;
  a.frame++;
  if (d.special && d.dash && !a.touched) {
    if (a.frame >= 3 && a.frame < d.startup + d.active) {
      f.x = clamp(f.x + f.facing * d.dash, STAGE_L, STAGE_R);
    }
  }
  if (d.projectile && !a.spawned && a.frame >= d.startup) {
    a.spawned = true;
    spawnProjectile(f, d);
  }
  // Cancelamento: golpe conectou e o jogador já tem outro ataque no buffer.
  if (allowControl && a.connected && a.frame >= d.startup && !d.projectile && a.chain < 2 && bufferedAct) {
    let cancelTo = null;
    if (bufferedAct === 'special') cancelTo = 'special';
    else if ((bufferedAct === 'light' || bufferedAct === 'heavy' || bufferedAct === 'kick') && a.chain < 2) cancelTo = bufferedAct;
    if (cancelTo) {
      const nextChain = cancelTo === 'special' ? 0 : a.chain + 1;
      if (startAttack(f, cancelTo, nextChain)) {
        f.buffer = null;
        return;
      }
    }
  }
  if (a.frame >= d.startup + d.active + d.recovery) {
    f.state = 'idle';
    f.attack = null;
    f.vx = 0;
    f.stateTime = 0;
  }
}

function updateAir(f, opp, inp, allowControl, bufferedAct) {
  // Ataque aéreo: um golpe por pulo, igual para os três botões de ataque.
  if (f.attack) {
    const a = f.attack, d = a.def;
    a.frame++;
    if (a.touched || a.frame >= d.startup + d.active + d.recovery) f.attack = null;
  } else if (allowControl && f.state === 'jump' && bufferedAct && (bufferedAct === 'light' || bufferedAct === 'heavy' || bufferedAct === 'kick')) {
    startAirAttack(f);
    f.buffer = null;
  }

  // y é a altura acima do chão: vy negativo sobe, então y -= vy.
  f.y -= f.vy;
  f.vy += GRAVITY;
  f.x = clamp(f.x + f.vx, STAGE_L, STAGE_R);
  f.airTime++;

  if (f.y <= 0 && f.vy > 0) {
    f.y = 0;
    f.vy = 0;
    f.vx = 0;
    f.grounded = true;
    f.airTime = 0;
    f.attack = null;
    f.state = 'idle';
    f.crouching = false;
    f.guarding = false;
    sfx('land');
    spawnDust(f.x, '#EADFC8', 5, 0);
  }
}

function updateDown(f, opp, inp, allowControl) {
  if (!f.grounded) {
    f.y -= f.vy;
    f.vy += GRAVITY;
    f.x = clamp(f.x + f.vx, STAGE_L, STAGE_R);
    f.airTime++;
    if (f.y <= 0 && f.vy > 0) {
      f.y = 0;
      f.vy = 0;
      f.vx = 0;
      f.grounded = true;
      f.airTime = 0;
      f.downTimer = f.state === 'ko' ? 0 : 34;
      spawnDust(f.x, '#EADFC8', 8, 0);
      sfx('land');
      addImpact(f.x, FLOOR - 4, '#EADFC8', 4, false);
      game.shake = Math.max(game.shake, f.state === 'ko' ? 3 : 1.6);
    }
    return;
  }
  f.vx = 0;
  if (f.state === 'down') {
    if (f.downTimer > 0) f.downTimer--;
    if (f.downTimer <= 0) {
      f.downTimer = 0;
      f.state = 'idle';
      f.invuln = 24;
      f.hitstun = 0;
      f.comboHits = 0;
      f.comboDamage = 0;
    }
  }
}

function updateNeutral(f, opp, inp, allowControl, bufferedAct) {
  // Durante o blockstun o lutador não anda nem ataca, mas continua coberto.
  if (f.blockstun > 0) {
    f.guarding = true;
    f.guardHeld = true;
    f.x = clamp(f.x + f.vx, STAGE_L, STAGE_R);
    f.vx *= 0.8;
    return;
  }

  if (!allowControl) {
    f.state = 'idle';
    f.crouching = false;
    f.guarding = false;
    f.guardHeld = false;
    f.vx = 0;
    if (opp && opp.visible && opp.state !== 'ko') f.facing = opp.x >= f.x ? 1 : -1;
    return;
  }

  // Ataques saem do buffer (o buffer também alimenta os cancelamentos).
  if (bufferedAct) {
    if (bufferedAct === 'special') {
      const ok = startAttack(f, 'special', 0);
      f.buffer = null;
      if (!ok) return;
      return;
    }
    if (startAttack(f, bufferedAct, 0)) { f.buffer = null; return; }
  }

  const dx = opp.x - f.x;
  if (Math.abs(dx) > 2) f.facing = dx >= 0 ? 1 : -1;

  if (inp.up || inp.pressedUp) { startJump(f, inp); return; }

  f.crouching = false;
  f.vx = 0;

  if (inp.down) {
    f.state = 'crouch';
    f.crouching = true;
    f.guarding = true;
    f.guardHeld = true;
    return;
  }

  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const backKey = f.facing === 1 ? !!inp.left : !!inp.right;

  if (dir !== 0) {
    const forward = dir === f.facing;
    const spd = (forward ? 1.9 : 1.5) * f.char.stats.speed;
    f.x = clamp(f.x + dir * spd, STAGE_L, STAGE_R);
    f.state = 'walk';
    f.walkPhase += (forward ? 1 : -1) * 0.22 * f.char.stats.speed;
    if (Math.random() < 0.07) spawnDust(f.x - f.facing * 8, '#D9CCB8', 1, -dir * 0.3);
  } else {
    f.state = 'idle';
  }
  f.guardHeld = backKey;
  f.guarding = backKey;
}

/* Separa os dois lutadores no chão, respeitando as paredes laterais. */
function resolvePushboxes() {
  const a = game.f[0], b = game.f[1];
  if (!a || !b) return;
  if (a.state === 'ko' || b.state === 'ko') return;
  if ((a.state === 'down' && a.grounded) || (b.state === 'down' && b.grounded)) return;
  const bothGrounded = a.grounded && b.grounded;
  const crossingJump = (!a.grounded && a.y > 34) || (!b.grounded && b.y > 34);
  if (!bothGrounded && crossingJump) return;
  const min = bothGrounded ? PUSH_MIN : 18;
  if (!bothGrounded && Math.abs(a.y - b.y) > 26) return;
  let dx = b.x - a.x;
  if (Math.abs(dx) >= min) return;
  const overlap = min - Math.abs(dx);
  if (dx >= 0) {
    // a está à esquerda, b à direita
    a.x -= overlap / 2;
    b.x += overlap / 2;
    if (a.x < STAGE_L) { b.x += STAGE_L - a.x; a.x = STAGE_L; }
    if (b.x > STAGE_R) { a.x -= b.x - STAGE_R; b.x = STAGE_R; }
    if (a.x < STAGE_L) a.x = STAGE_L;
    if (b.x > STAGE_R) b.x = STAGE_R;
  } else {
    b.x -= overlap / 2;
    a.x += overlap / 2;
    if (b.x < STAGE_L) { a.x += STAGE_L - b.x; b.x = STAGE_L; }
    if (a.x > STAGE_R) { b.x -= a.x - STAGE_R; a.x = STAGE_R; }
    if (b.x < STAGE_L) b.x = STAGE_L;
    if (a.x > STAGE_R) a.x = STAGE_R;
  }
}

function getAttackBox(f) {
  const a = f.attack;
  if (!a) return null;
  const d = a.def;
  const hb = d.hitbox;
  if (!hb || d.projectile) return null;
  const feet = FLOOR - f.y;
  const x2 = hb.x2 * f.char.stats.range;
  const x1 = hb.x1;
  const left = f.facing === 1 ? f.x + x1 : f.x - x2;
  const right = f.facing === 1 ? f.x + x2 : f.x - x1;
  return { x1: left, x2: right, y1: feet - hb.y2, y2: feet - hb.y1 };
}

function getHurtBox(f) {
  if (f.state === 'down' || f.state === 'ko' || !f.visible) return null;
  const feet = FLOOR - f.y;
  const crouched = f.crouching || f.state === 'crouch';
  const top = crouched ? 42 : 62;
  return { x1: f.x - 10, x2: f.x + 10, y1: feet - top, y2: feet - 2 };
}

function boxesOverlap(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}

function canBlock(def) {
  return !!(def.guarding && def.grounded && (def.state === 'idle' || def.state === 'crouch' || def.state === 'walk'));
}

function collectAttackEvent(att, def, events) {
  const a = att.attack;
  if (!a || a.hasHit || a.def.projectile) return;
  const d = a.def;
  const frame = a.frame;
  if (!(frame >= d.startup && frame < d.startup + d.active)) return;
  if (def.invuln > 0 || def.state === 'down' || def.state === 'ko' || !def.visible) return;
  const box = getAttackBox(att);
  const hurt = getHurtBox(def);
  if (!box || !hurt || !boxesOverlap(box, hurt)) return;
  let blocked = false;
  if (canBlock(def)) {
    // Golpe aéreo não é low, mas defesa agachada cobre tudo neste jogo.
    blocked = true;
  }
  const cx = (Math.max(box.x1, hurt.x1) + Math.min(box.x2, hurt.x2)) / 2;
  const cy = (Math.max(box.y1, hurt.y1) + Math.min(box.y2, hurt.y2)) / 2;
  a.hasHit = true;
  events.push({ att, def, defData: d, blocked, impact: { x: cx, y: cy }, attackType: a.type });
}

function spawnProjectile(f, def) {
  const sp = f.attack.specialCfg;
  const p = {
    owner: f.slot, x: f.x + f.facing * 27, y: def.projectileY,
    vx: f.facing * def.projSpeed, type: def.projectile, damage: def.damage,
    life: 180, anim: 0, dead: false, color: f.char.color, light: f.char.light, dark: f.char.dark
  };
  game.projectiles.push(p);
  sfx('projectile');
  for (let i = 0; i < 6; i++) {
    game.particles.push({
      x: p.x, y: FLOOR - p.y + rand(-4, 4), vx: p.vx * rand(-0.15, -0.02), vy: rand(-0.8, 0.8),
      gravity: 0, drag: 0.96, life: rand(10, 20), maxLife: 20, color: p.light, size: 2, shape: 'sq'
    });
  }
}

function updateProjectiles(events) {
  const list = game.projectiles;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.dead) continue;
    p.x += p.vx;
    p.anim++;
    p.life--;
    if (p.life <= 0 || p.x < STAGE_L - 20 || p.x > STAGE_R + 20) { p.dead = true; continue; }
    if (p.anim % 2 === 0) {
      game.particles.push({
        x: p.x - Math.sign(p.vx) * 6, y: FLOOR - p.y + rand(-4, 4), vx: rand(-0.4, 0.4), vy: rand(-0.5, 0.5),
        gravity: 0, drag: 0.95, life: rand(8, 16), maxLife: 16, color: p.light, size: rand(1, 2.4) | 0, shape: 'sq'
      });
    }
  }
  // Choque entre projéteis
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.dead || b.dead || a.owner === b.owner) continue;
      if (Math.abs(a.x - b.x) < 16 && Math.abs(a.y - b.y) < 16) {
        a.dead = true; b.dead = true;
        addImpact((a.x + b.x) / 2, FLOOR - (a.y + b.y) / 2, '#FFFFFF', 7, true);
        burstParticles((a.x + b.x) / 2, FLOOR - (a.y + b.y) / 2, '#FFFFFF', 12, false);
        sfx('block');
        game.shake = Math.max(game.shake, 2.5);
      }
    }
  }
  // Colisão com o adversário
  for (const p of list) {
    if (p.dead) continue;
    const def = game.f[1 - p.owner];
    const att = game.f[p.owner];
    if (!def || !att || def.invuln > 0 || def.state === 'down' || def.state === 'ko' || !def.visible) continue;
    const hurt = getHurtBox(def);
    if (!hurt) continue;
    const box = { x1: p.x - 7, x2: p.x + 7, y1: FLOOR - p.y - 7, y2: FLOOR - p.y + 7 };
    if (!boxesOverlap(box, hurt)) continue;
    p.dead = true;
    const defData = {
      damage: p.damage, hitstun: 30, blockstun: 15, hitstop: 7, push: 4.8, blockPush: 3.6,
      special: true, knockdown: true, blockstop: 4, sound: 'specialHit'
    };
    events.push({
      att, def, defData, blocked: canBlock(def),
      impact: { x: p.x, y: FLOOR - p.y }, attackType: 'projectile', projectile: p
    });
  }
  compactArray(game.projectiles, p => !p.dead);
}

function applyHitEvent(ev) {
  const { att, def, defData, blocked, impact } = ev;
  const special = !!defData.special;
  const pushDir = ev.projectile ? (Math.sign(ev.projectile.vx) || 1) : (Math.sign(def.x - att.x) || att.facing || 1);

  if (blocked) {
    const raw = Math.max(1, Math.round(defData.damage * att.char.stats.power * 0.2));
    def.hp = Math.max(0, def.hp - raw);
    def.meter = Math.min(MAX_METER, def.meter + 1);
    if (!special) att.meter = Math.min(MAX_METER, att.meter + 1.5);
    def.blockstun = defData.blockstun;
    def.guarding = true;
    def.vx = pushDir * defData.blockPush;
    if (def.state === 'walk') def.state = def.crouching ? 'crouch' : 'idle';
    if (att.attack) {
      att.attack.touched = true;
      att.attack.blocked = true;
    }
    game.hitstop = Math.max(game.hitstop, special ? 4 : 3);
    game.shake = Math.max(game.shake, special ? 3.2 : 1.4);
    addImpact(impact.x, impact.y, CYAN, special ? 6 : 4, false);
    burstParticles(impact.x, impact.y, CYAN, special ? 9 : 5, true);
    sfx('block');
    return;
  }

  const raw = Math.max(1, Math.round(defData.damage * att.char.stats.power));
  const hpBefore = def.hp;
  def.hp = Math.max(0, def.hp - raw);
  const dealt = hpBefore - def.hp;
  att.totalDamage = (att.totalDamage || 0) + dealt;
  game.stats.damage[att.slot] += dealt;
  game.stats.hits[att.slot] += 1;

  if (att.attack) { att.attack.connected = true; att.attack.touched = true; att.attack.hasHit = true; }
  if (!special) att.meter = Math.min(MAX_METER, att.meter + Math.max(1, Math.round(dealt * 1.05)));
  def.meter = Math.min(MAX_METER, def.meter + Math.max(1, Math.round(dealt * 0.65)));

  def.flash = 2;
  def.guarding = false;
  def.guardHeld = false;
  def.attack = null;
  def.buffer = null;

  const willKO = def.hp <= 0;
  const chainFinisher = !!(att.attack && (att.attack.type === 'heavy' || att.attack.type === 'kick') && att.attack.chain >= 2);
  const knockdown = !!(defData.knockdown || willKO || chainFinisher || (!def.grounded && special !== undefined && def.state === 'jump'));

  // Contador de combo
  const comboing = att.comboTimer > 0 && (def.state === 'hit' || def.state === 'down');
  if (comboing) { att.comboHits += 1; att.comboDamage += dealt; }
  else { att.comboHits = 1; att.comboDamage = dealt; }
  att.comboTimer = 62;
  att.comboPopup = 58;
  game.stats.maxCombo[att.slot] = Math.max(game.stats.maxCombo[att.slot], att.comboHits);

  const wasAirborne = !def.grounded || def.state === 'jump';
  if (knockdown || wasAirborne) {
    def.state = 'down';
    def.hitstun = 0;
    def.downTimer = 0;
    def.y = Math.max(def.y, 0.1);
    def.vy = special ? -4.9 : -4.1;
    def.grounded = false;
    def.airTime = 0;
    def.vx = pushDir * (special ? 5.5 : 4.4 + 0.35 * (att.attack ? Math.min(2, att.attack.chain) : 0));
    def.crouching = false;
  } else {
    def.state = 'hit';
    def.hitstun = defData.hitstun;
    def.hitstunMax = defData.hitstun;
    def.vx = pushDir * defData.push;
    def.y = 0;
    def.vy = 0;
    def.grounded = true;
    def.crouching = false;
    def.downTimer = 0;
  }

  game.hitstop = Math.max(game.hitstop, defData.hitstop || 3);
  game.shake = Math.max(game.shake, special ? 5 : (defData.hitstop >= 5 ? 3 : 1.8));
  addImpact(impact.x, impact.y, special ? att.char.light : '#FFF2B0', special ? 9 : 5, special);
  burstParticles(impact.x, impact.y, att.char.light, special ? 20 : (defData.hitstop >= 5 ? 10 : 6), false);
  sfx(special ? 'specialHit' : (defData.sound || 'light'));

  if (game.phase === 'fight' && def.hp <= 0) {
    // Garante que o nocaute seja tratado depois de todos os eventos deste quadro.
    game.pendingKO = true;
  }
}

/* --------------------------------------------------------------------------
   Partículas, impactos e tremor
   -------------------------------------------------------------------------- */
function compactArray(arr, alive) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) if (alive(arr[i])) arr[j++] = arr[i];
  arr.length = j;
}

function addImpact(x, y, color, size, special) {
  game.impacts.push({ x, y, color, size: size || 5, frames: special ? 8 : 5, max: special ? 8 : 5, rot: rand(0, 3), special: !!special });
  if (game.impacts.length > 8) game.impacts.shift();
}

function burstParticles(x, y, color, count, block) {
  for (let i = 0; i < count; i++) {
    const ang = rand(0, Math.PI * 2);
    const sp = rand(1.0, block ? 3.2 : 4.8);
    game.particles.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.7,
      gravity: 0.14, drag: 0.93, life: rand(10, 24), maxLife: 24,
      color: i % 3 === 0 ? '#FFFFFF' : color, size: rand(1, 3.2) | 0, shape: 'sq'
    });
  }
}

function spawnDust(x, color, count, vx) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + rand(-6, 6), y: FLOOR - rand(1, 4), vx: (vx || 0) + rand(-0.6, 0.6), vy: rand(-1.0, -0.2),
      gravity: 0.025, drag: 0.95, life: rand(12, 24), maxLife: 24, color, size: rand(1, 2.6) | 0, shape: 'sq'
    });
  }
}

function updateEffects() {
  for (const p of game.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= p.drag;
    p.life--;
  }
  compactArray(game.particles, p => p.life > 0 && p.y < H + 30 && p.x > -30 && p.x < W + 30);

  for (const im of game.impacts) im.frames--;
  compactArray(game.impacts, im => im.frames > 0);

  for (const g of game.ghosts) g.life--;
  compactArray(game.ghosts, g => g.life > 0);

  if (game.shake > 0) {
    game.shake *= 0.82;
    if (game.shake < 0.3) game.shake = 0;
  }
  if (game.flash > 0) game.flash = Math.max(0, game.flash - 0.085);
  if (game.superBanner) {
    game.superBanner.frames--;
    if (game.superBanner.frames <= 0) game.superBanner = null;
  }
}

function clearCombatEffects() {
  game.particles.length = 0;
  game.impacts.length = 0;
  game.ghosts.length = 0;
  game.projectiles.length = 0;
  game.superBanner = null;
  game.hitstop = 0;
  game.shake = 0;
  game.flash = 0;
}
