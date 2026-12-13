// Lantern Cove entry point: fit the 1280×720 cove to the window, run the
// fixed-step fishing day, and draw scene + panels each frame.

import { createWorld, updateWorld, VIEW } from './world.js';
import { drawScene } from './render.js';
import { drawPanels } from './panels.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(shot, world);

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  offsetX = (canvas.width - VIEW.width * scale) / 2;
  offsetY = (canvas.height - VIEW.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return {
    x: ((event.clientX - rect.left) * dpr - offsetX) / scale,
    y: ((event.clientY - rect.top) * dpr - offsetY) / scale,
  };
}
bindInput(canvas, world, toGameCoords);

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;
let announced = '';

function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    // Screenshot scenes hold their moment; the water still moves.
    if (shot) {
      world.time += STEP;
      world.messageTimer = Math.max(world.messageTimer, 1);
    } else {
      updateWorld(world, STEP);
    }
    accumulator -= STEP;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b2233';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene(ctx, world);
  drawPanels(ctx, world);
  if (world.message && world.message !== announced) {
    announced = world.message;
    status.textContent = world.message;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
