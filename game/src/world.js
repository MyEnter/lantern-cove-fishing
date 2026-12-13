// The day's fishing: cast, wait, read the bite, fight the fish on a tension
// line, fill the creel, and sell the day at the market stall before dark.

import { BAITS, RODS, rollCatch, rollSpecies, speciesById, zoneAt } from './species.js';
import { makeRng } from './rng.js';
import { sfx } from './audio.js';

export const VIEW = { width: 1280, height: 720, surfaceY: 302, floorY: 690 };
export const ROD_TIP = { x: 388, y: 170 };
export const DAY_START = 6 * 60; // minutes since midnight
export const DAY_END = 19 * 60 + 30;

export function createWorld(seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const world = {
    rng,
    time: 0,
    day: 1,
    clock: DAY_START + 95, // the day opens mid-morning, light already good
    coins: 24,
    lifetimeCoins: 0,
    phase: 'aim', // aim | charging | casting | waiting | bite | fighting | caught | dayover
    panel: null, // null | 'market' | 'help'
    aimX: 760,
    power: 0,
    powerDir: 1,
    bobber: null, // {x, y, vx, vy, landed, sink}
    lureDepth: 0,
    waitTimer: 0,
    biteTimer: 0,
    nibbles: 0,
    hooked: null, // {species, catch, stamina, progress, surge, surgeTimer, x, y}
    tension: 0,
    slackTimer: 0,
    reeling: false,
    lastCatch: null,
    catchTimer: 0,
    message: '',
    messageTimer: 0,
    creel: [],
    log: {}, // speciesId -> {count, bestCm}
    totalCaught: 0,
    baitIndex: 0,
    ownedBaits: [true, false, false],
    rodIndex: 0,
    ownedRods: [true, false, false],
    swimmers: [],
    particles: [],
    ripples: [],
    birds: [],
    daySummary: null,
  };
  for (let i = 0; i < 11; i += 1) world.swimmers.push(spawnSwimmer(world, true));
  return world;
}

function spawnSwimmer(world, anywhere = false) {
  const rng = world.rng;
  const species = speciesById(rng.pick(['minnow', 'perch', 'darter', 'carp', 'trout', 'eel']));
  const dir = rng.chance(0.5) ? 1 : -1;
  return {
    species,
    x: anywhere ? rng.range(360, 1240) : (dir > 0 ? 330 : 1260),
    y: rng.range(VIEW.surfaceY + 70, VIEW.floorY - 60),
    dir,
    speed: rng.range(14, 42),
    size: rng.range(34, 74),
    phase: rng.range(0, Math.PI * 2),
    interested: false,
  };
}

export function baitOf(world) { return BAITS[world.baitIndex]; }
export function rodOf(world) { return RODS[world.rodIndex]; }
export function hourOf(world) { return world.clock / 60; }
export function creelValue(world) { return world.creel.reduce((sum, f) => sum + f.price, 0); }

export function clockLabel(world) {
  const h = Math.floor(world.clock / 60);
  const m = Math.floor(world.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageTimer = seconds;
}

function splash(world, x, y, count = 16, spread = 90) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y,
      vx: world.rng.range(-spread, spread),
      vy: world.rng.range(-190, -40),
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: world.rng.range(1.6, 4.2),
      kind: 'drop',
    });
  }
  world.ripples.push({ x, y: VIEW.surfaceY + 4, r: 6, life: 1.4 });
}

function sparkle(world, x, y, count = 22) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + world.rng.range(-46, 46),
      y: y + world.rng.range(-30, 30),
      vx: world.rng.range(-24, 24),
      vy: world.rng.range(-70, -18),
      life: world.rng.range(0.5, 1.1),
      maxLife: 1.1,
      size: world.rng.range(1.8, 3.6),
      kind: 'spark',
    });
  }
}

function advanceClock(world, minutes) {
  world.clock += minutes;
  if (world.clock >= DAY_END && world.phase !== 'dayover') endDay(world);
}

function endDay(world) {
  world.phase = 'dayover';
  world.panel = null;
  world.daySummary = {
    day: world.day,
    caught: world.totalCaught,
    creelCount: world.creel.length,
    creelValue: creelValue(world),
    coins: world.coins,
  };
  say(world, 'The lanterns come on. The market stall is closing.', 5);
}

export function startNextDay(world) {
  // The stall buys whatever is left in the creel at dusk prices.
  const sold = creelValue(world);
  world.coins += sold;
  world.lifetimeCoins += sold;
  world.creel = [];
  world.day += 1;
  world.clock = DAY_START + 30;
  world.phase = 'aim';
  world.bobber = null;
  world.hooked = null;
  world.daySummary = null;
  say(world, `Day ${world.day}. The cove is glassy and full of promises.`, 3.4);
}

// ---- player actions -------------------------------------------------------

export function pressAction(world) {
  if (world.panel) return;
  if (world.phase === 'aim') {
    world.phase = 'charging';
    world.power = 0;
    world.powerDir = 1;
  } else if (world.phase === 'bite') {
    hookFish(world);
  } else if (world.phase === 'fighting') {
    world.reeling = true;
  } else if (world.phase === 'caught') {
    dismissCatch(world);
  } else if (world.phase === 'dayover') {
    startNextDay(world);
  }
}

export function releaseAction(world) {
  if (world.phase === 'charging') castLine(world);
  if (world.phase === 'fighting') world.reeling = false;
}

function castLine(world) {
  const targetX = 360 + world.power * 880;
  const flight = 0.85;
  world.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: (targetX - ROD_TIP.x) / flight,
    vy: (VIEW.surfaceY - ROD_TIP.y) / flight - 0.5 * 620 * flight,
    landed: false,
    targetX,
  };
  world.phase = 'casting';
  world.aimX = targetX;
  sfx.cast();
  advanceClock(world, 4);
}

function landBobber(world) {
  const b = world.bobber;
  b.landed = true;
  b.y = VIEW.surfaceY;
  world.phase = 'waiting';
  const zone = zoneAt(b.x);
  world.lureDepth = zone.depth;
  world.nibbles = 0;
  // Deeper spots and better bait change how long the wait feels.
  const base = world.rng.range(2.6, 5.2) / baitOf(world).lure;
  world.waitTimer = base * (zone.id === 'deep' ? 1.35 : 1);
  splash(world, b.x, VIEW.surfaceY, 18);
  sfx.splash();
  say(world, `${zone.name} — ${zone.blurb}. Watch the bobber.`, 2.8);
  // One swimmer turns toward the lure; the player can watch it coming.
  const near = world.swimmers
    .filter((s) => Math.abs(s.x - b.x) < 420)
    .sort((a, c) => Math.abs(a.x - b.x) - Math.abs(c.x - b.x))[0];
  if (near) near.interested = true;
}

function startBite(world) {
  world.phase = 'bite';
  world.biteTimer = 0.95; // the window to strike
  splash(world, world.bobber.x, VIEW.surfaceY, 10, 50);
  sfx.bite();
  say(world, 'BITE! Strike now — click or press SPACE!', 1.2);
}

function hookFish(world) {
  const zone = zoneAt(world.bobber.x);
  const species = rollSpecies(world.rng, zone, hourOf(world), baitOf(world));
  const caught = rollCatch(world.rng, species);
  const quality = world.biteTimer > 0.62 ? 'Perfect hook!' : world.biteTimer > 0.3 ? 'Hooked!' : 'Just barely hooked…';
  world.hooked = {
    species,
    catch: caught,
    stamina: 1,
    progress: 8,
    surge: 0,
    surgeTimer: world.rng.range(1.2, 2.2),
    telegraph: 0,
    x: world.bobber.x,
    y: VIEW.surfaceY + 90 + zone.depth * 190,
    escapeRisk: world.biteTimer <= 0.3 ? 0.35 : 0,
  };
  world.phase = 'fighting';
  world.tension = 34;
  world.slackTimer = 0;
  world.reeling = false;
  sfx.hook();
  say(world, `${quality} Something strong is on the line.`, 2.4);
  advanceClock(world, 3);
}

function landFish(world) {
  const { species, catch: caught } = world.hooked;
  const entry = { ...caught, speciesId: species.id, day: world.day };
  world.creel.push(entry);
  world.totalCaught += 1;
  const log = world.log[species.id] ?? { count: 0, bestCm: 0 };
  log.count += 1;
  log.bestCm = Math.max(log.bestCm, caught.cm);
  world.log[species.id] = log;
  world.lastCatch = { species, ...caught };
  world.phase = 'caught';
  world.catchTimer = 0;
  world.hooked = null;
  world.bobber = null;
  splash(world, 430, VIEW.surfaceY, 30, 130);
  sparkle(world, 430, VIEW.surfaceY - 70, caught.trophy ? 42 : 20);
  sfx.caught(species.rarity === 'rare' || species.rarity === 'epic' || species.rarity === 'legendary');
  say(world, `${species.name} in the creel! ${world.creel.length} fish worth ${creelValue(world)} coins.`, 3.2);
  advanceClock(world, 6);
}

function loseFish(world, reason) {
  world.phase = 'aim';
  world.hooked = null;
  world.bobber = null;
  world.reeling = false;
  sfx.snap();
  say(world, reason, 3);
  advanceClock(world, 5);
}

function dismissCatch(world) {
  world.phase = 'aim';
  world.lastCatch = null;
}

// ---- market ---------------------------------------------------------------

export function sellCreel(world) {
  if (world.creel.length === 0) { sfx.denied(); return false; }
  const value = creelValue(world);
  world.coins += value;
  world.lifetimeCoins += value;
  world.creel = [];
  sfx.coin();
  say(world, `Sold the day's catch for ${value} coins.`, 3);
  return true;
}

export function buyOrEquipBait(world, index) {
  const bait = BAITS[index];
  if (!world.ownedBaits[index]) {
    if (world.coins < bait.price) { sfx.denied(); say(world, `Not enough coins for ${bait.name}.`, 2.4); return; }
    world.coins -= bait.price;
    world.ownedBaits[index] = true;
    sfx.buy();
  }
  world.baitIndex = index;
  say(world, `Tied on ${bait.name}.`, 2.2);
}

export function buyOrEquipRod(world, index) {
  const rod = RODS[index];
  if (!world.ownedRods[index]) {
    if (world.coins < rod.price) { sfx.denied(); say(world, `Not enough coins for the ${rod.name}.`, 2.4); return; }
    world.coins -= rod.price;
    world.ownedRods[index] = true;
    sfx.buy();
  }
  world.rodIndex = index;
  say(world, `Fishing with the ${rod.name}.`, 2.2);
}

// ---- per-frame update -----------------------------------------------------

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  updateAmbient(world, dt);
  if (world.panel) return;

  if (world.phase === 'charging') {
    world.power += world.powerDir * dt * 0.85;
    if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
    if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
    world.aimX = 360 + world.power * 880;
  } else if (world.phase === 'casting' && world.bobber) {
    const b = world.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= VIEW.surfaceY && b.vy > 0) { b.x = b.targetX; landBobber(world); }
  } else if (world.phase === 'waiting') {
    world.waitTimer -= dt;
    // Curious nibbles telegraph the real bite; striking early spooks nothing
    // because the strike only counts once the bobber truly goes under.
    if (world.waitTimer < 1.1 && world.nibbles === 0) {
      world.nibbles = 1;
      world.ripples.push({ x: world.bobber.x, y: VIEW.surfaceY + 4, r: 4, life: 1 });
      sfx.nibble();
    }
    if (world.waitTimer <= 0) startBite(world);
  } else if (world.phase === 'bite') {
    world.biteTimer -= dt;
    if (world.biteTimer <= 0) {
      world.phase = 'aim';
      world.bobber = null;
      say(world, 'It spat the hook and vanished into the kelp.', 2.8);
      advanceClock(world, 4);
    }
  } else if (world.phase === 'fighting' && world.hooked) {
    updateFight(world, dt);
  } else if (world.phase === 'caught') {
    world.catchTimer += dt;
  }

  // The day drifts on while you fish.
  if (world.phase === 'aim' || world.phase === 'waiting') advanceClock(world, dt * 0.55);
}

function updateFight(world, dt) {
  const fish = world.hooked;
  const rod = rodOf(world);
  const strength = fish.species.fight * (0.7 + fish.catch.cm / 90);

  // The fish surges in bursts; a shiver and a tightening line telegraph it.
  fish.surgeTimer -= dt;
  if (fish.surgeTimer <= 0 && fish.surge <= 0) {
    fish.telegraph = 0.55;
    fish.surgeTimer = world.rng.range(1.6, 3.0) / strength;
  }
  if (fish.telegraph > 0) {
    fish.telegraph -= dt;
    if (fish.telegraph <= 0) fish.surge = world.rng.range(0.7, 1.15);
  }
  if (fish.surge > 0) fish.surge -= dt;

  const surging = fish.surge > 0;
  if (world.reeling) {
    world.tension += dt * (surging ? 62 : 30) * strength / rod.strength;
    fish.progress += dt * (surging ? 2.2 : 9.5) * (0.8 + rod.strength * 0.25);
    fish.stamina -= dt * 0.055;
    if (world.rng.chance(dt * 14)) sfx.reelTick();
  } else {
    world.tension -= dt * (surging ? 16 : 34);
    fish.progress -= dt * (surging ? 6.5 : 1.6) * strength;
    fish.stamina -= dt * (surging ? 0.02 : 0.008);
  }
  world.tension = Math.max(0, Math.min(112, world.tension));
  fish.progress = Math.max(0, Math.min(100, fish.progress));

  if (world.tension > 88 && world.rng.chance(dt * 3)) sfx.strain();

  // Slack line for too long and the hook falls out.
  if (world.tension < 6) {
    world.slackTimer += dt;
    if (world.slackTimer > 1.6 + fish.escapeRisk) {
      loseFish(world, 'Slack line — the hook slipped free.');
      return;
    }
  } else {
    world.slackTimer = Math.max(0, world.slackTimer - dt * 2);
  }

  if (world.tension >= 112) {
    loseFish(world, 'SNAP! The line parted under the strain.');
    return;
  }
  if (fish.progress >= 100 || (fish.stamina <= 0 && fish.progress > 72)) {
    landFish(world);
    return;
  }

  // Where the fish is drawn: closer to the dock as progress grows.
  const targetX = 1180 - fish.progress * 7.4;
  fish.x += (targetX - fish.x) * Math.min(1, dt * 2.2) + (surging ? 46 * dt : 0);
  fish.y = VIEW.surfaceY + 84 + (1 - fish.progress / 100) * 190 + Math.sin(world.time * 3.1) * 12;
  if (world.rng.chance(dt * (surging ? 6 : 1.6))) {
    splash(world, fish.x, VIEW.surfaceY, surging ? 12 : 5, 60);
  }
}

function updateAmbient(world, dt) {
  for (const s of world.swimmers) {
    s.phase += dt * 4;
    let vx = s.dir * s.speed;
    let vy = Math.sin(s.phase * 0.6) * 7;
    if (s.interested && world.bobber && world.bobber.landed) {
      const lureY = VIEW.surfaceY + 40 + world.lureDepth * 200;
      const dx = world.bobber.x - s.x;
      const dy = lureY - s.y;
      vx = Math.sign(dx) * Math.min(70, Math.abs(dx) * 0.9 + 12);
      vy = dy * 0.8;
      s.dir = dx >= 0 ? 1 : -1;
      if (world.phase !== 'waiting' && world.phase !== 'bite') s.interested = false;
    }
    s.x += vx * dt;
    s.y += vy * dt;
    s.y = Math.max(VIEW.surfaceY + 46, Math.min(VIEW.floorY - 34, s.y));
    if (s.x < 300 || s.x > 1290) {
      Object.assign(s, spawnSwimmer(world));
    }
  }

  for (const p of world.particles) {
    p.life -= dt;
    if (p.kind === 'drop') p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const r of world.ripples) { r.r += dt * 46; r.life -= dt; }
  world.ripples = world.ripples.filter((r) => r.life > 0);

  if (world.rng.chance(dt * 0.05) && world.birds.length < 4) {
    world.birds.push({ x: -30, y: world.rng.range(60, 150), vx: world.rng.range(26, 44), phase: 0 });
    if (world.rng.chance(0.4)) sfx.gull();
  }
  for (const b of world.birds) { b.x += b.vx * dt; b.phase += dt * 9; }
  world.birds = world.birds.filter((b) => b.x < 1330);

  // Ambient bubbles from the kelp.
  if (world.rng.chance(dt * 7)) {
    world.particles.push({
      x: world.rng.range(380, 1240), y: VIEW.floorY - world.rng.range(0, 60),
      vx: world.rng.range(-6, 6), vy: world.rng.range(-46, -26),
      life: world.rng.range(1.4, 2.6), maxLife: 2.6,
      size: world.rng.range(1.4, 3.4), kind: 'bubble',
    });
  }
}
