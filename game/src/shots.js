// shots.js — susunan deterministik untuk screenshot.
// ?shot=cover|plant|busy|harvest&seed=1 membekukan permainan pada satu
// keadaan tetap (waktu tidak berjalan), supaya screenshot selalu sama.
// Dipakai hanya oleh pembuat entry; pemain biasa tidak pernah melihatnya.
import { CROP_ORDER } from './config.js';
import { createWorld } from './world.js';

// Tanam tanaman di petak dengan tahap tumbuh tertentu (0..1).
function setCrop(world, index, crop, growth, moisture = 0.6) {
  const plot = world.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
}

export function applyShot(world, name, seed) {
  // Semua shot mulai dari dunia segar dengan seed tetap.
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.screen = 'play';
  world.elapsed = 30;
  world.seasonTime = 30;
  // Waktu dibekukan oleh main.js saat ?shot= ada (updateWorld tidak jalan),
  // jadi screenshot stabil tanpa overlay Jeda.

  if (name === 'cover') {
    // Judul di atas kebun yang sudah ramai.
    fillBusyGarden(world);
    world.screen = 'title';
    world.coins = 86;
    world.score = 420;
  } else if (name === 'plant') {
    // Awal permainan: beberapa benih baru ditanam.
    setCrop(world, 1, 'tomat', 0.05, 0.8);
    setCrop(world, 2, 'wortel', 0.15, 0.8);
    setCrop(world, 7, 'tomat', 0.65, 0.5);
    setCrop(world, 8, 'bunga', 0.55, 0.7);
    world.selectedSeed = 'wortel';
    world.water = 9;
    world.toasts = [{ text: 'Wortel ditanam — siram supaya cepat tumbuh!', at: 30 }];
  } else if (name === 'busy') {
    // Kebun ramai: semua tahap tumbuh + ulat + kalender musim tengah jalan.
    fillBusyGarden(world);
    world.seasonIndex = 1; // Panas
    world.seasonTime = 32;
    world.coins = 132;
    world.score = 1240;
    world.seeds = { tomat: 3, wortel: 2, labu: 1, bunga: 2 };
    world.harvest = { tomat: 4, wortel: 6, labu: 1, bunga: 2 };
    world.harvestedValue = 118;
    world.harvested = 13;
    world.planted = 21;
    world.water = 6;
    world.plots[9].pest = true;
    world.plots[9].pestTimer = 8;
    world.toasts = [{ text: 'Ulat muncul! Klik ulatnya untuk mengusir.', at: 30 }];
  } else if (name === 'harvest') {
    // Layar selesai: 1 tahun berlalu, skor akhir tampil.
    fillBusyGarden(world);
    world.plots[3].growth = 1;
    world.plots[4].growth = 1;
    world.plots[10].growth = 1;
    world.coins = 248;
    world.score = 3120;
    world.harvest = { tomat: 9, wortel: 12, labu: 4, bunga: 6 };
    world.harvestedValue = 236;
    world.harvested = 31;
    world.planted = 34;
    world.pestShooed = 5;
    world.yearsDone = 1;
    world.screen = 'over';
  }
  return world;
}

function fillBusyGarden(world) {
  // 24 petak: campuran benih, tunas, tumbuh, dan siap panen.
  const plan = [
    ['tomat', 1], ['wortel', 0.35], ['labu', 0.7], ['bunga', 1], ['tomat', 0.1], ['wortel', 0.6],
    ['bunga', 0.45], ['tomat', 0.8], ['wortel', 1], ['labu', 0.2], ['bunga', 0.95], ['tomat', 0.5],
    ['wortel', 0.05], ['labu', 1], ['tomat', 0.65], ['bunga', 0.3], ['wortel', 0.85], ['labu', 0.55],
    ['tomat', 0.4], ['bunga', 0.75], ['wortel', 0.15], ['labu', 0.9], ['tomat', 1], ['bunga', 0.6],
  ];
  plan.forEach(([crop, growth], i) => setCrop(world, i, crop, growth, 0.3 + (i % 3) * 0.3));
  world.planted = 24;
}

export function shotNames() {
  return ['cover', 'plant', 'busy', 'harvest'];
}
