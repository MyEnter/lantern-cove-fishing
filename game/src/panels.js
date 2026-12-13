// The paper side of the cove: the catch card, the market stall with the
// species log, the help card, and the day's settlement at dusk.

import { BAITS, RARITY_STYLE, RODS, SPECIES, speciesById } from './species.js';
import { creelValue } from './world.js';
import { drawFish } from './fish-art.js';

const W = 1280;
const H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,20,30,0.45)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = 'rgba(250,243,226,0.97)';
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(146,104,52,0.65)';
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 22);
  ctx.stroke();
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(6,28,40,0.52)';
  ctx.fillRect(0, 0, W, H);
}

export function drawPanels(ctx, world) {
  if (world.phase === 'caught' && world.lastCatch) drawCatchCard(ctx, world);
  if (world.phase === 'dayover' && world.daySummary) drawDayOver(ctx, world);
  if (world.panel === 'market') drawMarket(ctx, world);
  if (world.panel === 'help') drawHelp(ctx, world);
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  const sp = c.species;
  const rarity = RARITY_STYLE[sp.rarity];
  const pop = Math.min(1, world.catchTimer * 3.2);
  const scale = 0.82 + 0.18 * (1 - Math.pow(1 - pop, 3));
  const cx = 880;
  const cy = 300;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  panel(ctx, cx - 252, cy - 178, 504, 356);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(c.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', cx, cy - 138);
  ctx.fillStyle = '#274b5c';
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText(sp.name, cx, cy - 96);
  ctx.fillStyle = rarity.color === '#b9d6de' ? '#5b7d8c' : rarity.color;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(rarity.label.toUpperCase(), cx, cy - 70);

  // The fish itself, leaping over a painted splash.
  ctx.fillStyle = 'rgba(64,150,175,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 196, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy - 6);
  ctx.rotate(-0.16 + Math.sin(world.time * 6) * 0.05);
  ctx.translate(-cx, -(cy - 6));
  drawFish(ctx, sp, cx, cy + 4, 200 + Math.min(70, c.cm), 1, world.time * 1.6);
  ctx.restore();

  ctx.fillStyle = '#274b5c';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`${c.cm.toFixed(1)} cm · ${c.kg.toFixed(2)} kg · worth ${c.price} coins`, cx, cy + 92);
  ctx.fillStyle = '#6d7f88';
  ctx.font = 'italic 600 17px Georgia, serif';
  ctx.fillText(`“${sp.note}”`, cx, cy + 122);
  ctx.fillStyle = '#8a5a24';
  ctx.font = '700 16px system-ui, sans-serif';
  const log = world.log[sp.id];
  ctx.fillText(`Creel: ${world.creel.length} fish · ${creelValue(world)} coins   ·   ${sp.name} caught ×${log ? log.count : 1}`, cx, cy + 152);
  ctx.restore();
}

// Clickable regions of the market panel, shared with input.js.
export function marketButtons() {
  const buttons = [{ id: 'sell', x: 128, y: 548, w: 300, h: 52, label: 'SELL THE CREEL' }];
  BAITS.forEach((bait, i) => buttons.push({ id: `bait:${i}`, x: 872, y: 196 + i * 78, w: 320, h: 66 }));
  RODS.forEach((rod, i) => buttons.push({ id: `rod:${i}`, x: 872, y: 452 + i * 62, w: 320, h: 52 }));
  buttons.push({ id: 'close', x: 872, y: 112, w: 320, h: 44, label: 'Back to the dock (B)' });
  return buttons;
}

function drawMarket(ctx, world) {
  dim(ctx);
  panel(ctx, 84, 66, 1112, 588);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#274b5c';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('The Market Stall & Catch Log', 128, 128);
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Coins ${world.coins} · Day ${world.day}`, 1152, 128);
  ctx.textAlign = 'left';

  drawCreelColumn(ctx, world);
  drawLogColumn(ctx, world);
  drawShopColumn(ctx, world);

  ctx.fillStyle = '#6d7f88';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Keys: S sell · 1–3 bait · 4–6 rod · B or Esc back to fishing', 128, 638);
}

function drawCreelColumn(ctx, world) {
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`TODAY'S CREEL — ${world.creel.length} fish`, 128, 176);
  const rows = world.creel.slice(-9);
  if (rows.length === 0) {
    ctx.fillStyle = '#6d7f88';
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillText('Empty. The cove is waiting.', 128, 214);
  }
  rows.forEach((fish, i) => {
    const sp = speciesById(fish.speciesId);
    const y = 206 + i * 38;
    drawFish(ctx, sp, 162, y - 6, 54, 1, i * 1.3);
    ctx.fillStyle = '#274b5c';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(sp.name, 204, y);
    ctx.fillStyle = '#6d7f88';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`${fish.cm.toFixed(0)} cm`, 330, y);
    ctx.fillStyle = '#8a5a24';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${fish.price}`, 428, y);
    ctx.textAlign = 'left';
  });
  const sell = marketButtons()[0];
  ctx.fillStyle = world.creel.length ? '#2e8b57' : '#9db3ac';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SELL ALL — ${creelValue(world)} COINS`, sell.x + sell.w / 2, sell.y + 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6d7f88';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Lifetime earnings: ${world.lifetimeCoins} coins`, 128, 528);
}

function drawLogColumn(ctx, world) {
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('SPECIES LOG', 472, 176);
  SPECIES.forEach((sp, i) => {
    const y = 206 + i * 52;
    const entry = world.log[sp.id];
    ctx.fillStyle = i % 2 ? 'rgba(39,75,92,0.06)' : 'rgba(39,75,92,0.12)';
    roundRect(ctx, 464, y - 26, 372, 46, 10);
    ctx.fill();
    if (entry) {
      drawFish(ctx, sp, 508, y - 3, 58, 1, i);
      ctx.fillStyle = '#274b5c';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(sp.name, 556, y - 2);
      ctx.fillStyle = RARITY_STYLE[sp.rarity].color === '#b9d6de' ? '#5b7d8c' : RARITY_STYLE[sp.rarity].color;
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillText(RARITY_STYLE[sp.rarity].label.toUpperCase(), 556, y + 15);
      ctx.fillStyle = '#274b5c';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`×${entry.count} · best ${entry.bestCm.toFixed(0)} cm`, 822, y + 4);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(39,75,92,0.45)';
      ctx.font = '900 24px Georgia, serif';
      ctx.fillText('?', 500, y + 6);
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText('Undiscovered', 556, y - 2);
      ctx.font = '600 13px system-ui, sans-serif';
      const zoneNames = sp.zones.map((z) => ({ shallows: 'Shallows', kelp: 'Kelp Beds', deep: 'Deep Channel' }[z])).join(' · ');
      ctx.fillText(`${zoneNames} · feeds ${sp.hours[0]}:00–${sp.hours[1]}:00`, 556, y + 15);
    }
  });
}

function drawShopColumn(ctx, world) {
  const buttons = marketButtons();
  const close = buttons[buttons.length - 1];
  ctx.fillStyle = '#274b5c';
  roundRect(ctx, close.x, close.y, close.w, close.h, 12);
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(close.label, close.x + close.w / 2, close.y + 29);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('BAIT', 872, 186);
  BAITS.forEach((bait, i) => {
    const b = buttons[1 + i];
    const active = world.baitIndex === i;
    ctx.fillStyle = active ? '#ffe9b8' : 'rgba(39,75,92,0.08)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#d99a2b' : 'rgba(39,75,92,0.25)';
    ctx.lineWidth = active ? 3 : 1.6;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#274b5c';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${bait.name}`, b.x + 16, b.y + 27);
    ctx.fillStyle = '#6d7f88';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(bait.blurb, b.x + 16, b.y + 50);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a5a24';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(active ? 'TIED ON' : world.ownedBaits[i] ? 'owned' : `${bait.price} coins`, b.x + b.w - 14, b.y + 27);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('RODS', 872, 442);
  RODS.forEach((rod, i) => {
    const b = buttons[4 + i];
    const active = world.rodIndex === i;
    ctx.fillStyle = active ? '#ffe9b8' : 'rgba(39,75,92,0.08)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#d99a2b' : 'rgba(39,75,92,0.25)';
    ctx.lineWidth = active ? 3 : 1.6;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#274b5c';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`${i + 4}. ${rod.name}`, b.x + 16, b.y + 24);
    ctx.fillStyle = '#6d7f88';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(rod.blurb, b.x + 16, b.y + 43);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a5a24';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(active ? 'IN HAND' : world.ownedRods[i] ? 'owned' : `${rod.price} coins`, b.x + b.w - 14, b.y + 24);
    ctx.textAlign = 'left';
  });
}

function drawHelp(ctx, world) {
  dim(ctx);
  panel(ctx, 290, 92, 700, 536);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#274b5c';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('How to fish Lantern Cove', W / 2, 160);
  const lines = [
    ['1 · Aim & cast', 'Move the mouse, HOLD click or SPACE to charge, release to throw.'],
    ['', 'Where the bobber lands is the spot you fish: Shallows, Kelp Beds, Deep Channel.'],
    ['2 · Read the bite', 'Nibbles ripple the surface. When the bobber plunges and “!” appears, strike fast —'],
    ['', 'a perfect hook holds better than a late one.'],
    ['3 · Fight on tension', 'HOLD to reel, RELEASE when the fish runs (it shivers first).'],
    ['', 'Red snaps the line; a slack line drops the hook. Green is home.'],
    ['4 · Sell & upgrade', 'Press B for the market: sell the creel, buy bait and rods, check the log.'],
    ['', 'Species feed at certain hours in certain spots — the log hints where.'],
    ['5 · Beat the dusk', 'The day ends at 19:30. Lantern Trout and the Crown Koi hunt at dusk;'],
    ['', 'Velvet Sturgeon only bite in the early deep.'],
  ];
  let y = 216;
  for (const [head, body] of lines) {
    if (head) {
      ctx.fillStyle = '#8a5a24';
      ctx.font = '800 19px system-ui, sans-serif';
      ctx.fillText(head, W / 2, y);
      y += 28;
    }
    ctx.fillStyle = '#3c5a68';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(body, W / 2, y);
    y += head ? 40 : 34;
  }
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('Press H or Esc to return to the dock', W / 2, 596);
}

function drawDayOver(ctx, world) {
  const s = world.daySummary;
  dim(ctx);
  panel(ctx, 340, 150, 600, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a24';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('THE LANTERNS ARE LIT', W / 2, 214);
  ctx.fillStyle = '#274b5c';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(`Day ${s.day} is done`, W / 2, 266);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = '#3c5a68';
  const rows = [
    `Fish caught all season: ${s.caught}`,
    `Still in the creel: ${s.creelCount} fish`,
    `The stall will pay for them: ${s.creelValue} coins`,
    `Coins in your pocket: ${s.coins}`,
    `What the day was worth: ${s.creelValue + s.coins} coins`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, W / 2, 326 + i * 40));
  ctx.fillStyle = '#2e8b57';
  roundRect(ctx, W / 2 - 170, 486, 340, 54, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('START THE NEXT DAY', W / 2, 521);
}
