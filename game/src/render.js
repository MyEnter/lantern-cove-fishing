// The cove itself: sky that follows the clock, a lantern-lit dock, layered
// water with kelp and light rays, the fisher, the line, and the HUD.

import { ROD_TIP, VIEW, baitOf, clockLabel, creelValue, hourOf, rodOf } from './world.js';
import { ZONES, zoneAt } from './species.js';
import { drawFish } from './fish-art.js';

const W = VIEW.width;
const H = VIEW.height;
const SURFACE = VIEW.surfaceY;

// Sky/water palettes through the day: [hour, skyTop, skyLow, waterTop, waterDeep, sun]
const PALETTES = [
  [6.0, '#3d4a7a', '#f2a56b', '#2e7d8c', '#123c4e', '#ffd9a0'],
  [8.5, '#5aa7d6', '#cfe9f2', '#2f9db4', '#14586e', '#fff3c4'],
  [13.0, '#4f9fd8', '#d8f0f7', '#25a7bd', '#0f5d73', '#ffffff'],
  [16.5, '#5b8fc4', '#f6d9a8', '#2b93a8', '#124e63', '#ffe9b0'],
  [18.5, '#4a4a86', '#f08a5d', '#2a7d90', '#10394e', '#ffb37a'],
  [19.6, '#2c2f5e', '#b85c6e', '#1f6378', '#0b2c3e', '#ff9d6b'],
];

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 0xff, n & 0xff];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function paletteAt(hour) {
  let i = 0;
  while (i < PALETTES.length - 2 && hour > PALETTES[i + 1][0]) i += 1;
  const a = PALETTES[i];
  const b = PALETTES[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0])));
  return {
    skyTop: mix(a[1], b[1], t),
    skyLow: mix(a[2], b[2], t),
    waterTop: mix(a[3], b[3], t),
    waterDeep: mix(a[4], b[4], t),
    sun: mix(a[5], b[5], t),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScene(ctx, world) {
  const pal = paletteAt(hourOf(world));
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawSwimmers(ctx, world);
  drawDockAndFisher(ctx, world, pal);
  drawLineAndBobber(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world, pal);
}

function drawSky(ctx, world, pal) {
  const hour = hourOf(world);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE);

  // Sun travelling its arc; long shadows at both ends of the day.
  const dayT = Math.max(0, Math.min(1, (hour - 6) / 13.5));
  const sunX = 180 + dayT * 920;
  const sunY = SURFACE - 26 - Math.sin(dayT * Math.PI) * 196;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,236,190,0.85)');
  glow.addColorStop(0.25, 'rgba(255,214,150,0.35)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const clouds = [[240, 74, 1], [620, 52, 0.75], [940, 96, 1.15], [1150, 58, 0.65]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + world.time * 7 * s) % (W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(x, cy, 64 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 38 * s, cy + 5 * s, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42 * s, cy + 6 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered headlands and the little lighthouse that names the cove.
  ctx.fillStyle = 'rgba(52,84,110,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.lineTo(0, 218); ctx.lineTo(190, 168); ctx.lineTo(420, 226); ctx.lineTo(640, 196);
  ctx.lineTo(880, 238); ctx.lineTo(1080, 182); ctx.lineTo(W, 224); ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(38,66,88,0.8)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.lineTo(0, 256); ctx.lineTo(300, 232); ctx.lineTo(560, 262); ctx.lineTo(860, 240);
  ctx.lineTo(1120, 266); ctx.lineTo(W, 248); ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();

  const lx = 1176;
  const ly = 252;
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly); ctx.lineTo(lx - 9, ly - 62); ctx.lineTo(lx + 9, ly - 62); ctx.lineTo(lx + 13, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c1440e';
  ctx.fillRect(lx - 11.5, ly - 44, 23, 12);
  ctx.fillRect(lx - 10.5, ly - 20, 21, 12);
  ctx.fillStyle = '#33424f';
  ctx.fillRect(lx - 8, ly - 74, 16, 12);
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 74); ctx.lineTo(lx, ly - 88); ctx.lineTo(lx + 11, ly - 74);
  ctx.closePath(); ctx.fill();
  const lampOn = hour > 17.6 || hour < 7;
  if (lampOn) {
    const beam = ctx.createRadialGradient(lx, ly - 68, 2, lx, ly - 68, 120);
    beam.addColorStop(0, 'rgba(255,224,150,0.9)');
    beam.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 130, ly - 190, 260, 240);
  }
  ctx.fillStyle = lampOn ? '#ffe29a' : '#9fc6d4';
  ctx.fillRect(lx - 5, ly - 72, 10, 8);

  // Gulls.
  ctx.strokeStyle = 'rgba(30,50,66,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const b of world.birds) {
    const flap = Math.sin(b.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 13, b.y + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.55, mix('#1b7f96', '#0d4356', 0.4));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Sun glitter path on the surface.
  const dayT = Math.max(0, Math.min(1, (hourOf(world) - 6) / 13.5));
  const sunX = 180 + dayT * 920;
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffeec2';
  for (let i = 0; i < 42; i += 1) {
    const yy = SURFACE + 8 + i * 5.2;
    const spread = 26 + i * 4.4;
    const xx = sunX + Math.sin(world.time * 1.7 + i * 2.39) * spread * 0.55;
    const len = 14 + ((i * 37) % 30);
    ctx.fillRect(xx - len / 2, yy, len, 2.4);
  }
  ctx.restore();

  // God rays slanting into the deep.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 6; i += 1) {
    const x = 430 + i * 150 + Math.sin(world.time * 0.24 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE);
    ctx.lineTo(x + 54, SURFACE);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy floor, rocks and shells.
  ctx.fillStyle = 'rgba(214,192,148,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, VIEW.floorY + 8);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, VIEW.floorY + Math.sin(x * 0.011) * 9);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(70,92,104,0.85)';
  const rocks = [[430, 676, 58, 26], [700, 686, 84, 32], [980, 674, 66, 28], [1180, 688, 92, 30], [560, 692, 44, 18]];
  for (const [x, y, w, h] of rocks) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  drawKelp(ctx, world);

  // Surface line with moving wavelets.
  ctx.strokeStyle = 'rgba(235,250,255,0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = SURFACE + Math.sin(x * 0.045 + world.time * 2.4) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,235,250,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 18) {
    const y = SURFACE + 13 + Math.sin(x * 0.03 - world.time * 1.8) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Zone markers: where the cast lands decides what can bite.
  if (world.phase === 'aim' || world.phase === 'charging') {
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const zone of ZONES) {
      const cx = (zone.from + zone.to) / 2;
      ctx.fillStyle = 'rgba(8,38,52,0.45)';
      roundRect(ctx, cx - 86, SURFACE + 22, 172, 26, 13);
      ctx.fill();
      ctx.fillStyle = 'rgba(232,248,255,0.95)';
      ctx.fillText(zone.name, cx, SURFACE + 40);
    }
  }
}

function drawKelp(ctx, world) {
  const beds = [585, 640, 705, 770, 835, 895];
  for (let i = 0; i < beds.length; i += 1) {
    const baseX = beds[i];
    const tall = 150 + (i % 3) * 52;
    for (let strand = -1; strand <= 1; strand += 1) {
      const sway = Math.sin(world.time * 0.9 + i * 1.7 + strand) * 16;
      ctx.strokeStyle = strand === 0 ? 'rgba(38,122,74,0.9)' : 'rgba(30,98,60,0.75)';
      ctx.lineWidth = strand === 0 ? 7 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX + strand * 13, VIEW.floorY + 4);
      ctx.bezierCurveTo(
        baseX + strand * 13 - sway * 0.4, VIEW.floorY - tall * 0.4,
        baseX + strand * 13 + sway, VIEW.floorY - tall * 0.75,
        baseX + strand * 13 + sway * 1.3, VIEW.floorY - tall,
      );
      ctx.stroke();
      // Leaves along the strand.
      ctx.fillStyle = 'rgba(64,160,92,0.85)';
      for (let leaf = 1; leaf <= 4; leaf += 1) {
        const ly = VIEW.floorY - (tall * leaf) / 5;
        const lx = baseX + strand * 13 + sway * (leaf / 5) + (leaf % 2 ? 11 : -11);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((leaf % 2 ? 0.7 : -0.7) + Math.sin(world.time + leaf) * 0.14);
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  // Coral fans in the deep channel.
  ctx.strokeStyle = 'rgba(240,128,110,0.8)';
  ctx.lineWidth = 4;
  for (const cx of [1010, 1105, 1215]) {
    for (let branch = -2; branch <= 2; branch += 1) {
      ctx.beginPath();
      ctx.moveTo(cx, VIEW.floorY + 2);
      ctx.quadraticCurveTo(cx + branch * 12, VIEW.floorY - 30, cx + branch * 20, VIEW.floorY - 52 - Math.abs(branch) * -6);
      ctx.stroke();
    }
  }
}

function drawSwimmers(ctx, world) {
  for (const s of world.swimmers) {
    const depthFade = 0.55 + (1 - (s.y - SURFACE) / (H - SURFACE)) * 0.45;
    drawFish(ctx, s.species, s.x, s.y, s.size, s.dir, world.time + s.phase, depthFade);
  }
}

function drawDockAndFisher(ctx, world, pal) {
  const hour = hourOf(world);
  const dusk = hour > 17.4 || hour < 7.2;
  // Dock planks and posts.
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(0, SURFACE - 14, 372, 16);
  ctx.fillStyle = '#825a38';
  for (let x = 6; x < 366; x += 44) ctx.fillRect(x, SURFACE - 14, 38, 6);
  ctx.fillStyle = '#54381f';
  for (const px of [36, 168, 300, 352]) ctx.fillRect(px, SURFACE - 8, 14, 128);
  ctx.fillStyle = 'rgba(20,50,64,0.35)';
  ctx.fillRect(0, SURFACE + 96, 372, 10);

  // Lantern posts with string lights — the cove's namesake.
  const posts = [52, 196, 344];
  for (const px of posts) {
    ctx.fillStyle = '#4a3421';
    ctx.fillRect(px - 3, SURFACE - 118, 7, 106);
    drawLantern(ctx, px, SURFACE - 128, dusk, world.time);
  }
  ctx.strokeStyle = 'rgba(40,32,24,0.7)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < posts.length - 1; i += 1) {
    const x1 = posts[i];
    const x2 = posts[i + 1];
    ctx.beginPath();
    ctx.moveTo(x1, SURFACE - 122);
    ctx.quadraticCurveTo((x1 + x2) / 2, SURFACE - 92, x2, SURFACE - 122);
    ctx.stroke();
    for (let bulb = 1; bulb <= 5; bulb += 1) {
      const t = bulb / 6;
      const bx = x1 + (x2 - x1) * t;
      const by = SURFACE - 122 + Math.sin(t * Math.PI) * 15 + 4;
      ctx.fillStyle = dusk ? '#ffd98a' : 'rgba(255,240,200,0.85)';
      ctx.beginPath();
      ctx.arc(bx, by, dusk ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tackle box, creel basket and a bucket that fills as you catch.
  ctx.fillStyle = '#a8432b';
  roundRect(ctx, 96, SURFACE - 40, 58, 27, 5); ctx.fill();
  ctx.fillStyle = '#7e2f1c';
  ctx.fillRect(96, SURFACE - 40, 58, 8);
  ctx.strokeStyle = '#5d2113';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(125, SURFACE - 40, 13, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b98a4e';
  ctx.beginPath();
  ctx.moveTo(176, SURFACE - 14);
  ctx.lineTo(186, SURFACE - 48);
  ctx.lineTo(232, SURFACE - 48);
  ctx.lineTo(242, SURFACE - 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,74,32,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(182 + i * 2, SURFACE - 24 - i * 9);
    ctx.lineTo(236 - i * 2, SURFACE - 24 - i * 9);
    ctx.stroke();
  }
  if (world.creel.length > 0) {
    ctx.fillStyle = '#7fb6c9';
    ctx.beginPath();
    ctx.ellipse(209, SURFACE - 50, 17, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(192, SURFACE - 54);
    ctx.lineTo(182, SURFACE - 64);
    ctx.lineTo(184, SURFACE - 46);
    ctx.closePath(); ctx.fill();
  }

  drawFisher(ctx, world);
}

function drawLantern(ctx, x, y, lit, time) {
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 74);
    glow.addColorStop(0, 'rgba(255,196,96,0.55)');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 78, y - 78, 156, 156);
  }
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(x - 10, y - 17, 20, 5);
  ctx.fillRect(x - 8, y + 13, 16, 4);
  const flicker = lit ? 0.9 + Math.sin(time * 11 + x) * 0.1 : 0.55;
  ctx.fillStyle = `rgba(255,${Math.round(196 * flicker + 30)},110,${lit ? 0.98 : 0.75})`;
  roundRect(ctx, x - 9, y - 12, 18, 25, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,20,0.55)';
  ctx.lineWidth = 1.4;
  for (const off of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(x + off, y - 12);
    ctx.lineTo(x + off, y + 13);
    ctx.stroke();
  }
}

function drawFisher(ctx, world) {
  const fx = 262;
  const fy = SURFACE - 14; // feet on the dock
  const fighting = world.phase === 'fighting';
  const charging = world.phase === 'charging';
  const lean = fighting ? -0.14 - world.tension / 900 : charging ? -0.1 - world.power * 0.16 : -0.05;
  const bob = Math.sin(world.time * 1.8) * 1.6;

  ctx.save();
  ctx.translate(fx, fy + bob * 0.3);
  // Legs and boots.
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-24, -8, 19, 8);
  ctx.fillRect(9, -8, 20, 8);
  // Coat.
  ctx.save();
  ctx.rotate(lean);
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(-17, -50);
  ctx.quadraticCurveTo(-21, -96, -8, -112);
  ctx.lineTo(15, -112);
  ctx.quadraticCurveTo(24, -88, 19, -50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c97f22';
  ctx.fillRect(-18, -62, 38, 7);
  // Head, hat and scarf.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(4, -126, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a4b2a';
  ctx.beginPath();
  ctx.ellipse(4, -136, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -142, 16, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8433a';
  ctx.fillRect(-9, -116, 27, 9);
  ctx.beginPath();
  ctx.moveTo(-9, -112);
  ctx.quadraticCurveTo(-26, -96 + Math.sin(world.time * 2.6) * 4, -20, -78);
  ctx.lineTo(-8, -84);
  ctx.closePath(); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(12, -104); ctx.lineTo(38, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(30, -76); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(39, -88, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();

  // The rod: it bends with cast power and with line tension.
  const grip = { x: fx + 34, y: fy - 92 };
  const bend = charging ? world.power * 46 : fighting ? 18 + world.tension * 0.42 : world.phase === 'bite' ? 34 : 10;
  const tip = { x: ROD_TIP.x + (charging ? -world.power * 26 : 0), y: ROD_TIP.y + bend * 0.55 };
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 14);
  ctx.quadraticCurveTo(grip.x + 44, grip.y - 52 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(93,64,48,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 14);
  ctx.quadraticCurveTo(grip.x + 44, grip.y - 52 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#33424f';
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d6de';
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  world._rodTipNow = tip;
}

function lineTarget(world) {
  if (world.phase === 'fighting' && world.hooked) return { x: world.hooked.x, y: world.hooked.y - 8 };
  if (world.bobber) {
    const b = world.bobber;
    const dip = world.phase === 'bite' ? 16 : world.phase === 'waiting' ? Math.sin(world.time * 2.6) * 3 : 0;
    return { x: b.x, y: b.y + dip };
  }
  return null;
}

function drawLineAndBobber(ctx, world) {
  const tip = world._rodTipNow ?? ROD_TIP;
  const target = lineTarget(world);

  if (world.phase === 'aim' || world.phase === 'charging') {
    // Aim marker on the water with its zone name.
    const zone = zoneAt(world.aimX);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.ellipse(world.aimX, SURFACE + 6, 44, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,38,52,0.62)';
    roundRect(ctx, world.aimX - 92, SURFACE - 52, 184, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#eaf7ff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.name, world.aimX, SURFACE - 32);
    ctx.restore();
  }

  if (!target) {
    // Idle lure dangling from the rod tip.
    ctx.strokeStyle = 'rgba(240,248,255,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + 6 + Math.sin(world.time * 1.6) * 5, tip.y + 44);
    ctx.stroke();
    return;
  }

  const fighting = world.phase === 'fighting';
  const sag = fighting ? Math.max(2, 26 - world.tension * 0.26) : 42;
  ctx.strokeStyle = fighting && world.tension > 82 ? 'rgba(255,120,90,0.95)' : 'rgba(242,250,255,0.92)';
  ctx.lineWidth = fighting ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (world.phase === 'waiting' || world.phase === 'bite' || world.phase === 'casting') {
    // Bobber, lure and the depth the bait fishes at.
    const dip = world.phase === 'bite' ? 16 : Math.sin(world.time * 2.6) * 3;
    const bx = world.bobber.x;
    const by = world.bobber.y + dip;
    if (world.bobber.landed) {
      const lureY = SURFACE + 40 + world.lureDepth * 200;
      ctx.strokeStyle = 'rgba(235,248,255,0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by + 8);
      ctx.lineTo(bx + Math.sin(world.time * 1.9) * 7, lureY);
      ctx.stroke();
      ctx.fillStyle = baitOf(world).id === 'glow' ? '#ffe28a' : '#e8b4c8';
      ctx.beginPath();
      ctx.ellipse(bx + Math.sin(world.time * 1.9) * 7, lureY, 7, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f4f7f9';
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8433a';
    ctx.beginPath();
    ctx.arc(bx, by, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 1.6, by - 20, 3.2, 12);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(bx, by - 21, 3.6, 0, Math.PI * 2);
    ctx.fill();
    if (world.phase === 'bite') {
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = 'rgba(90,50,0,0.85)';
      ctx.lineWidth = 5;
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const pop = 1 + Math.sin(world.time * 18) * 0.08;
      ctx.save();
      ctx.translate(bx, by - 58);
      ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }

  if (fighting && world.hooked) {
    const fish = world.hooked;
    const size = 74 + fish.catch.cm * 0.85;
    const thrash = Math.sin(world.time * 13) * (fish.surge > 0 ? 0.3 : 0.14);
    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(thrash * 0.5);
    ctx.translate(-fish.x, -fish.y);
    drawFish(ctx, fish.species, fish.x, fish.y, size, -1, world.time * 1.7);
    ctx.restore();
    if (fish.telegraph > 0) {
      ctx.fillStyle = 'rgba(255,214,90,0.95)';
      ctx.font = '800 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('IT IS ABOUT TO RUN — ease off!', fish.x, fish.y - size * 0.62);
    }
  }
}

function drawParticles(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,248,255,${Math.max(0, r.life) * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') ctx.fillStyle = `rgba(225,246,255,${a})`;
    else if (p.kind === 'spark') ctx.fillStyle = `rgba(255,216,110,${a})`;
    else ctx.fillStyle = `rgba(200,238,250,${a * 0.55})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function chip(ctx, x, y, text, accent = '#eaf7ff') {
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(7,34,48,0.66)';
  roundRect(ctx, x, y, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 15, y + 23);
  return w;
}

function drawHud(ctx, world, pal) {
  // Title block, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(7,34,48,0.55)';
  roundRect(ctx, 18, 16, 300, 74, 16);
  ctx.fill();
  ctx.fillStyle = '#fff6df';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('LANTERN COVE', 36, 54);
  ctx.fillStyle = 'rgba(220,242,250,0.92)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('a one-day fishing tale', 37, 78);

  // Day, clock, coins and creel across the top.
  let x = 338;
  x += chip(ctx, x, 22, `Day ${world.day} · ${clockLabel(world)}`) + 10;
  x += chip(ctx, x, 22, `Coins ${world.coins}`, '#ffd94d') + 10;
  x += chip(ctx, x, 22, `Creel ${world.creel.length} fish · ${creelValue(world)} coins`, '#a8e6c9') + 10;
  chip(ctx, x, 22, `${rodOf(world).name} · ${baitOf(world).name}`);

  // (the clock chip carries the time; the sky carries the rest)

  if (world.phase === 'charging') drawPowerMeter(ctx, world);
  if (world.phase === 'fighting') drawTensionMeter(ctx, world);
  drawHintBar(ctx, world);
}

function drawPowerMeter(ctx, world) {
  const x = 470;
  const y = H - 92;
  const w = 340;
  ctx.fillStyle = 'rgba(7,34,48,0.72)';
  roundRect(ctx, x - 16, y - 34, w + 32, 66, 16);
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER — release to throw', x, y - 12);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd48a');
  grad.addColorStop(0.55, '#ffd94d');
  grad.addColorStop(1, '#f2762e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(16, w * world.power), 16, 8);
  ctx.fill();
}

function drawTensionMeter(ctx, world) {
  const x = 400;
  const y = H - 96;
  const w = 480;
  ctx.fillStyle = 'rgba(7,34,48,0.78)';
  roundRect(ctx, x - 18, y - 62, w + 36, 104, 18);
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', x, y - 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8e6c9';
  ctx.fillText(`Reeled in ${Math.round(world.hooked.progress)}%`, x + w, y - 38);

  // Zones: slack (hook falls out), sweet spot, danger (line snaps).
  const zones = [[0, 0.1, '#5b7d8c'], [0.1, 0.72, '#58c472'], [0.72, 0.88, '#ffd94d'], [0.88, 1, '#e84c3a']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * from, y - 24, w * (to - from), 20);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y - 24, w, 20, 6);
  ctx.stroke();
  const needleX = x + w * Math.min(1, world.tension / 112);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y + 4);
  ctx.lineTo(needleX - 8, y + 18);
  ctx.lineTo(needleX + 8, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(234,247,255,0.92)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOLD to reel · RELEASE when it runs · keep the needle in the green', x + w / 2, y + 36);
}

function drawHintBar(ctx, world) {
  const hints = {
    aim: 'Move mouse to aim · HOLD click / SPACE to charge the cast · B market & log · H help',
    charging: 'Release to cast — farther reaches the Deep Channel',
    casting: '…',
    waiting: 'Watch the bobber. A nibble is not the bite. Wait for the plunge!',
    bite: 'STRIKE! Click or press SPACE now!',
    fighting: 'HOLD to reel · RELEASE during a run · slack line loses the fish',
    caught: 'Click or press SPACE to cast again · B to sell at the market',
    dayover: 'Click or press SPACE to start the next day',
  };
  const text = hints[world.phase] ?? '';
  ctx.font = '600 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 40;
  ctx.fillStyle = 'rgba(7,34,48,0.66)';
  roundRect(ctx, (W - w) / 2, H - 42, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 21);
}
