// main.js — titik masuk Taman Embun.
// Menyiapkan canvas 1280x480, loop requestAnimationFrame, mouse + keyboard,
// dan mode screenshot (?shot=...&seed=...) untuk mengambil gambar entry.
import { SoundBox } from './audio.js';
import { VIEW_H, VIEW_W } from './config.js';
import { canvasPoint, handleClick, handleKey } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sounds = new SoundBox();
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, inside: false };

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '20261202') || 20261202;

const world = createWorld(seed);
// Pegangan untuk playtest otomatis (dan debugging di konsol browser).
window.__tamanEmbun = world;
if (shotName) {
  applyShot(world, shotName, seed);
  document.title = `Taman Embun — shot ${shotName}`;
} else {
  // Kebun judul: latar yang hidup di balik layar judul.
  world.screen = 'title';
  const demo = createWorld(7);
  for (let i = 0; i < 24; i++) {
    const crops = ['tomat', 'wortel', 'labu', 'bunga'];
    demo.plots[i].crop = crops[i % 4];
    demo.plots[i].growth = [1, 0.35, 0.7, 0.15, 0.9, 0.5][i % 6];
    demo.plots[i].moisture = 0.5;
  }
  world.plots = demo.plots;
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(canvas, event);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
  canvas.style.cursor = world.screen === 'play' ? 'none' : 'default';
});
canvas.addEventListener('mouseleave', () => {
  mouse.inside = false;
});
canvas.addEventListener('click', (event) => {
  const p = canvasPoint(canvas, event);
  handleClick(world, sounds, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  handleKey(world, sounds, event.key);
});

// Status untuk pembaca layar: koin, skor, musim, hari.
function announce() {
  if (!statusEl) return;
  const seasonNames = ['Semi', 'Panas', 'Gugur', 'Dingin'];
  statusEl.textContent = world.screen === 'over'
    ? `Tahun selesai. Koin akhir ${world.coins}, skor ${world.score}.`
    : `Taman Embun: ${world.coins} koin, skor ${world.score}, musim ${seasonNames[world.seasonIndex]}, hari ${world.day}.`;
}
setInterval(announce, 2000);

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName) {
    // Langkah simulasi kecil-kecil supaya pertumbuhan stabil di frame rate apa pun.
    acc += dt;
    while (acc >= 0.05) {
      updateWorld(world, 0.05, sounds);
      acc -= 0.05;
    }
  }
  render(ctx, world, mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
