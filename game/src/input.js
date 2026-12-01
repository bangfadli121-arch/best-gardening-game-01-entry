// input.js — mouse dan keyboard Taman Embun.
// Satu klik = satu aksi: tanam, siram, panen, usir ulat, beli benih,
// isi air, atau tombol. Posisi mouse diubah ke koordinat canvas 1280x480.
import { CROP_ORDER } from './config.js';
import { hitAt } from './render.js';
import {
  buySeed, clearPlots, harvestPlot, plantSeed, refillWater, shooPest, toast, waterPlot,
} from './world.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 480,
  };
}

export function handleClick(world, sounds, x, y) {
  sounds.ensure();
  const hit = hitAt(world, x, y);
  if (hit.kind === 'help') {
    world.helpOpen = false;
    return;
  }
  if (hit.kind === 'button') {
    if (hit.id === 'start') {
      // Kebun judul hanyalah latar demo — permainan selalu mulai dari kebun kosong.
      clearPlots(world);
      world.screen = 'play';
      world.startedAt = world.elapsed;
      toast(world, 'Selamat berkebun! Pilih benih, lalu klik petak kosong.');
      sounds.plant();
    } else if (hit.id === 'restart') {
      restartWorld(world);
    } else if (hit.id === 'sound') {
      world.muted = sounds.toggleMute();
    } else if (hit.id === 'pause') {
      if (world.screen === 'play') world.paused = !world.paused;
    } else if (hit.id === 'help') {
      world.helpOpen = true;
    }
    return;
  }
  if (world.screen !== 'play' || world.paused) return;
  if (hit.kind === 'seed') {
    world.selectedSeed = hit.id;
    sounds.plant();
  } else if (hit.kind === 'shop') {
    buySeed(world, hit.id, sounds);
  } else if (hit.kind === 'well') {
    refillWater(world, sounds);
  } else if (hit.kind === 'plot') {
    const plot = world.plots[hit.index];
    if (plot.pest) {
      shooPest(world, hit.index, sounds);
    } else if (!plot.crop) {
      plantSeed(world, hit.index, sounds);
    } else if (plot.growth >= 1) {
      harvestPlot(world, hit.index, sounds);
    } else {
      waterPlot(world, hit.index, sounds);
    }
  }
}

export function handleKey(world, sounds, key) {
  const k = key.toLowerCase();
  if (k >= '1' && k <= '4') {
    world.selectedSeed = CROP_ORDER[Number(k) - 1];
    return;
  }
  if (k === 'm') {
    world.muted = sounds.toggleMute();
  } else if (k === 'p' || k === ' ') {
    if (world.screen === 'play') world.paused = !world.paused;
  } else if (k === 'r') {
    restartWorld(world);
  } else if (k === 'enter' && world.screen === 'title') {
    clearPlots(world);
    world.screen = 'play';
    toast(world, 'Selamat berkebun! Pilih benih, lalu klik petak kosong.');
  }
}

function restartWorld(world) {
  // Mulai tahun baru dengan keadaan segar, tanpa membuat objek baru.
  const fresh = {
    coins: 40, score: 0,
    seeds: { tomat: 2, wortel: 3, labu: 1, bunga: 1 },
    harvest: { tomat: 0, wortel: 0, labu: 0, bunga: 0 },
    harvestedValue: 0, water: 10, selectedSeed: 'tomat',
    seasonIndex: 0, seasonTime: 0, day: 1, year: 1, yearsDone: 0,
    elapsed: 0, pestTimer: 20, pestEaten: 0, pestShooed: 0,
    planted: 0, harvested: 0, screen: 'play', paused: false,
    toasts: [], muted: world.muted,
  };
  Object.assign(world, fresh);
  for (const plot of world.plots) {
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0;
    plot.pest = null;
    plot.pestTimer = 0;
  }
  toast(world, 'Tahun baru dimulai — selamat berkebun!');
}
