// Keyboard and mouse: aim with the pointer (or arrow keys), one button does
// the fishing — hold to charge and reel, tap to strike — and B opens the
// market stall, H the help card.

import { buyOrEquipBait, buyOrEquipRod, pressAction, releaseAction, sellCreel } from './world.js';
import { marketButtons } from './panels.js';

export function bindInput(canvas, world, toGameCoords) {
  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    if (world.phase === 'aim') world.aimX = Math.max(360, Math.min(1240, p.x));
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event);
    if (world.panel === 'market') {
      handleMarketClick(world, p);
      return;
    }
    if (world.panel === 'help') {
      world.panel = null;
      return;
    }
    if (world.phase === 'aim') world.aimX = Math.max(360, Math.min(1240, p.x));
    pressAction(world);
  });

  window.addEventListener('pointerup', () => releaseAction(world));

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      world.panel = world.panel === 'market' ? null : 'market';
      return;
    }
    if (key === 'h') {
      world.panel = world.panel === 'help' ? null : 'help';
      return;
    }
    if (key === 'escape') {
      world.panel = null;
      return;
    }
    if (world.panel === 'market') {
      if (key === 's') sellCreel(world);
      else if (key >= '1' && key <= '3') buyOrEquipBait(world, Number(key) - 1);
      else if (key >= '4' && key <= '6') buyOrEquipRod(world, Number(key) - 4);
      return;
    }
    if (key === 'arrowleft' || key === 'a') world.aimX = Math.max(360, world.aimX - 36);
    else if (key === 'arrowright' || key === 'd') world.aimX = Math.min(1240, world.aimX + 36);
    else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      pressAction(world);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') releaseAction(world);
  });
}

function handleMarketClick(world, p) {
  for (const button of marketButtons()) {
    if (p.x < button.x || p.x > button.x + button.w || p.y < button.y || p.y > button.y + button.h) continue;
    if (button.id === 'sell') sellCreel(world);
    else if (button.id === 'close') world.panel = null;
    else if (button.id.startsWith('bait:')) buyOrEquipBait(world, Number(button.id.slice(5)));
    else if (button.id.startsWith('rod:')) buyOrEquipRod(world, Number(button.id.slice(4)));
    return;
  }
}
