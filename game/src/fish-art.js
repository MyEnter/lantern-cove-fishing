// Every fish is drawn from its species card: body gradient, tail wag,
// pattern markings and a glow for the dusk hunters. No image files.

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

/**
 * Draw one fish centred at (x, y), `size` pixels nose-to-tail, facing `dir`
 * (1 = right, -1 = left). `t` animates the tail; `alpha` fades distant fish.
 */
export function drawFish(ctx, species, x, y, size, dir, t, alpha = 1) {
  const [light, mid, dark] = species.colors;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.95);
    glow.addColorStop(0, 'rgba(255,214,120,0.34)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  const bodyH = size * (species.id === 'eel' ? 0.13 : 0.27);
  const grad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
  grad.addColorStop(0, shade(light, 18));
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, dark);

  // Tail fin, swinging with the wag.
  ctx.save();
  ctx.translate(-size * 0.42, 0);
  ctx.rotate(wag);
  ctx.fillStyle = shade(dark, 14);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size * 0.3, -bodyH * 0.95);
  ctx.quadraticCurveTo(-size * 0.18, 0, -size * 0.3, bodyH * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = shade(dark, 26);
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, -bodyH * 0.72);
  ctx.quadraticCurveTo(size * 0.02, -bodyH * 1.35, size * 0.22, -bodyH * 0.66);
  ctx.quadraticCurveTo(0, -bodyH * 0.5, -size * 0.18, -bodyH * 0.72);
  ctx.fill();

  // Body.
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.quadraticCurveTo(size * 0.28, -bodyH, -size * 0.08, -bodyH * 0.92);
  ctx.quadraticCurveTo(-size * 0.42, -bodyH * 0.55, -size * 0.46, 0);
  ctx.quadraticCurveTo(-size * 0.42, bodyH * 0.55, -size * 0.08, bodyH * 0.92);
  ctx.quadraticCurveTo(size * 0.28, bodyH, size * 0.5, 0);
  ctx.fill();

  // Pattern markings, clipped to the body silhouette.
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = dark;
  if (species.pattern === 'stripes') {
    for (let i = 0; i < 4; i += 1) {
      const bx = size * (0.24 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(bx, 0, size * 0.045, bodyH * 1.05, 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(size * (0.18 - i * 0.24), -bodyH, size * 0.09, bodyH * 2);
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = shade(dark, -6);
    const spots = [[0.3, -0.3], [0.08, 0.25], [-0.12, -0.42], [-0.28, 0.3], [0.18, 0.55], [-0.02, -0.05]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(size * sx, bodyH * sy, size * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(size * (0.3 - i * 0.16), bodyH * 0.28, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Belly light.
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = shade(light, 42);
  ctx.beginPath();
  ctx.ellipse(size * 0.02, bodyH * 0.62, size * 0.36, bodyH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pectoral fin, eye and gill line.
  ctx.save();
  ctx.translate(size * 0.08, bodyH * 0.3);
  ctx.rotate(0.7 + wag * 0.7);
  ctx.fillStyle = shade(mid, -18);
  ctx.beginPath();
  ctx.ellipse(0, size * 0.09, size * 0.055, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1, size * 0.016);
  ctx.beginPath();
  ctx.arc(size * 0.3, 0, bodyH * 0.72, -1.1, 1.1);
  ctx.stroke();

  ctx.fillStyle = '#10222b';
  ctx.beginPath();
  ctx.arc(size * 0.36, -bodyH * 0.24, Math.max(1.6, size * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(size * 0.375, -bodyH * 0.3, Math.max(0.8, size * 0.018), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
