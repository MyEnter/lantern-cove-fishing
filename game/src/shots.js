// Screenshot scenes (?shot=cover|bite|catch|market). Each one sets up a real
// moment of the game — same world, same renderer, same rules — with a
// seeded day so the frame is repeatable: a fish on the line under tension,
// the bite about to be struck, a trophy catch card, and the market log.

import { speciesById } from './species.js';
import { VIEW } from './world.js';

function seedCreel(world) {
  world.creel = [
    { speciesId: 'perch', cm: 27.4, kg: 0.46, price: 14, trophy: false, day: 1 },
    { speciesId: 'darter', cm: 33.1, kg: 0.5, price: 24, trophy: false, day: 1 },
    { speciesId: 'carp', cm: 51.8, kg: 2.41, price: 38, trophy: false, day: 1 },
    { speciesId: 'minnow', cm: 13.2, kg: 0.06, price: 4, trophy: false, day: 1 },
    { speciesId: 'perch', cm: 30.6, kg: 0.55, price: 17, trophy: true, day: 1 },
    { speciesId: 'trout', cm: 44.9, kg: 1.38, price: 71, trophy: false, day: 1 },
  ];
  world.log = {
    minnow: { count: 4, bestCm: 14.8 },
    perch: { count: 6, bestCm: 30.6 },
    darter: { count: 3, bestCm: 33.1 },
    carp: { count: 2, bestCm: 51.8 },
    trout: { count: 1, bestCm: 44.9 },
  };
  world.totalCaught = 16;
  world.coins = 86;
  world.lifetimeCoins = 214;
}

export function stageShot(name, world) {
  seedCreel(world);
  world.message = '';
  world.messageTimer = 0;

  if (name === 'bite') {
    // Golden hour over the kelp beds, bobber plunging, fish turning on it.
    world.clock = 17 * 60 + 42;
    world.phase = 'bite';
    world.biteTimer = 0.8;
    world.bobber = { x: 742, y: VIEW.surfaceY, vx: 0, vy: 0, landed: true, targetX: 742 };
    world.lureDepth = 0.58;
    world.message = 'BITE! Strike now — click or press SPACE!';
    world.messageTimer = 9;
    const hunter = world.swimmers[0];
    hunter.species = speciesById('trout');
    hunter.x = 700;
    hunter.y = VIEW.surfaceY + 118;
    hunter.dir = 1;
    hunter.size = 96;
    hunter.interested = true;
    return;
  }

  if (name === 'catch') {
    // A trophy Lantern Trout just landed at dusk, card up, creel counted.
    world.clock = 18 * 60 + 26;
    world.phase = 'caught';
    world.catchTimer = 1;
    const species = speciesById('trout');
    world.lastCatch = { species, cm: 49.6, kg: 1.62, price: 96, trophy: true };
    world.creel.push({ speciesId: 'trout', cm: 49.6, kg: 1.62, price: 96, trophy: true, day: 1 });
    world.log.trout = { count: 2, bestCm: 49.6 };
    world.message = 'Lantern Trout in the creel! 7 fish worth 264 coins.';
    world.messageTimer = 9;
    return;
  }

  if (name === 'market') {
    world.clock = 18 * 60 + 5;
    world.phase = 'aim';
    world.panel = 'market';
    world.baitIndex = 1;
    world.ownedBaits = [true, true, false];
    return;
  }

  // cover: mid-fight with a Velvet Sturgeon, line singing in the green,
  // the whole loop visible — water, line, fish, creel count, day's worth.
  world.clock = 16 * 60 + 48;
  world.phase = 'fighting';
  world.tension = 63;
  world.reeling = true;
  const species = speciesById('sturgeon');
  world.hooked = {
    species,
    catch: { speciesId: 'sturgeon', cm: 118.4, kg: 10.9, price: 196, trophy: true },
    stamina: 0.42,
    progress: 57,
    surge: 0,
    surgeTimer: 2,
    telegraph: 0,
    x: 758,
    y: VIEW.surfaceY + 168,
    escapeRisk: 0,
  };
  world.message = 'Something huge is on the line — keep the needle in the green!';
  world.messageTimer = 9;
}
