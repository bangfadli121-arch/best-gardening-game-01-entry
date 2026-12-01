// world.js — keadaan kebun dan semua aturan mainnya:
// menanam, menyiram, tumbuh per musim, panen, ulat, toko benih, sumur,
// kalender musim, dan akhir tahun. Tidak menggambar apa pun (lihat render.js).
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, DAYS_PER_SEASON, DAY_SECONDS,
  PEST_EAT_SECONDS, PEST_MAX_DELAY, PEST_MIN_DELAY, PEST_SHOO_SCORE,
  SEASONS, SEASONS_PER_YEAR, SEASON_SECONDS, WATER_PER_WATERING,
} from './config.js';
import { makeRng, rangeRandom } from './random.js';

export function createWorld(seed = 20261202) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < 24; i++) {
    plots.push({ crop: null, growth: 0, moisture: 0, pest: null, pestTimer: 0, wiggle: rng() * 6.28 });
  }
  return {
    rng,
    plots,
    coins: 40,
    score: 0,
    seeds: { tomat: 2, wortel: 3, labu: 1, bunga: 1 },
    harvest: { tomat: 0, wortel: 0, labu: 0, bunga: 0 },
    harvestedValue: 0,
    water: CAN_CAPACITY,
    selectedSeed: 'tomat',
    seasonIndex: 0,
    seasonTime: 0,
    day: 1,
    year: 1,
    yearsDone: 0,
    elapsed: 0,
    pestTimer: rangeRandom(rng, PEST_MIN_DELAY, PEST_MAX_DELAY),
    pestEaten: 0,
    pestShooed: 0,
    planted: 0,
    harvested: 0,
    screen: 'title', // title | play | over
    paused: false,
    toasts: [],
    muted: false,
    startedAt: 0,
  };
}

export function clearPlots(world) {
  for (const plot of world.plots) {
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0;
    plot.pest = null;
    plot.pestTimer = 0;
  }
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonDay(world) {
  return Math.min(DAYS_PER_SEASON, 1 + Math.floor(world.seasonTime / DAY_SECONDS));
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth < 0.25) return 0;
  if (plot.growth < 0.55) return 1;
  if (plot.growth < 0.9) return 2;
  return 3;
}

export function isReady(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

export function toast(world, text) {
  world.toasts.push({ text, at: world.elapsed });
  if (world.toasts.length > 3) world.toasts.shift();
}

export function plantSeed(world, index, sounds) {
  const plot = world.plots[index];
  if (plot.crop) return false;
  const crop = CROPS[world.selectedSeed];
  if ((world.seeds[crop.id] ?? 0) <= 0) {
    toast(world, `Benih ${crop.name} habis — beli di Toko Benih bawah!`);
    sounds?.error();
    return false;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = 0.35;
  world.planted += 1;
  toast(world, `${crop.name} ditanam — siram supaya cepat tumbuh!`);
  sounds?.plant();
  return true;
}

export function waterPlot(world, index, sounds) {
  const plot = world.plots[index];
  if (!plot.crop) return false;
  if (isReady(plot)) return false;
  if (world.water < WATER_PER_WATERING) {
    toast(world, 'Penyiram kosong — klik sumur di pojok kebun!');
    sounds?.error();
    return false;
  }
  world.water -= WATER_PER_WATERING;
  plot.moisture = 1;
  toast(world, 'Disiram! Tanah lembap, tanaman tumbuh lebih cepat.');
  sounds?.water();
  return true;
}

export function harvestPlot(world, index, sounds) {
  const plot = world.plots[index];
  if (!isReady(plot)) return false;
  const crop = CROPS[plot.crop];
  const season = seasonOf(world);
  let value = Math.round(crop.harvestValue * season.value);
  if (crop.favoriteSeason === season.id) value = Math.round(value * 1.5);
  world.coins += value;
  world.score += value * 10;
  world.harvest[crop.id] += 1;
  world.harvestedValue += value;
  world.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0.4;
  toast(world, `Panen ${crop.name}! +${value} koin${crop.favoriteSeason === season.id ? ' (bonus musim favorit!)' : ''}`);
  sounds?.harvest();
  sounds?.coin();
  return true;
}

export function buySeed(world, cropId, sounds) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedPrice) {
    toast(world, `Koin kurang untuk benih ${crop.name} (${crop.seedPrice} koin). Panen dulu!`);
    sounds?.error();
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  world.selectedSeed = cropId;
  toast(world, `Beli 1 benih ${crop.name} — ${crop.seedPrice} koin.`);
  sounds?.coin();
  return true;
}

export function refillWater(world, sounds) {
  if (world.water >= CAN_CAPACITY) {
    toast(world, 'Penyiram sudah penuh.');
    return false;
  }
  world.water = CAN_CAPACITY;
  toast(world, 'Air diisi penuh dari sumur!');
  sounds?.water();
  return true;
}

export function shooPest(world, index, sounds) {
  const plot = world.plots[index];
  if (!plot.pest) return false;
  plot.pest = null;
  plot.pestTimer = 0;
  world.pestShooed += 1;
  world.score += PEST_SHOO_SCORE;
  toast(world, `Ulat diusir! +${PEST_SHOO_SCORE} skor.`);
  sounds?.shoo();
  return true;
}

function spawnPest(world, sounds) {
  const candidates = [];
  world.plots.forEach((plot, i) => {
    if (plot.crop && !plot.pest) candidates.push(i);
  });
  if (candidates.length === 0) return;
  const index = candidates[Math.floor(world.rng() * candidates.length)];
  world.plots[index].pest = true;
  world.plots[index].pestTimer = PEST_EAT_SECONDS;
  toast(world, 'Ulat muncul! Klik ulatnya untuk mengusir.');
  sounds?.pest();
}

function advanceSeason(world, sounds) {
  world.seasonIndex += 1;
  world.seasonTime = 0;
  if (world.seasonIndex >= SEASONS_PER_YEAR) {
    world.seasonIndex = 0;
    world.year += 1;
    world.yearsDone += 1;
    endYear(world, sounds);
    return;
  }
  const season = seasonOf(world);
  toast(world, `Musim ${season.name} tiba — tumbuh x${season.growth}, panen x${season.value}.`);
  sounds?.season();
}

function endYear(world, sounds) {
  world.screen = 'over';
  sounds?.win();
}

// Satu langkah simulasi. dt dalam detik; dipanggil tiap frame saat screen==='play'.
export function updateWorld(world, dt, sounds) {
  if (world.screen !== 'play' || world.paused) return;
  world.elapsed += dt;
  world.seasonTime += dt;
  if (world.seasonTime >= SEASON_SECONDS) advanceSeason(world, sounds);
  if (world.screen !== 'play') return;
  world.day = (world.year - 1) * DAYS_PER_SEASON * SEASONS_PER_YEAR
    + world.seasonIndex * DAYS_PER_SEASON + seasonDay(world);

  const season = seasonOf(world);
  for (const plot of world.plots) {
    plot.wiggle += dt * 3;
    if (plot.moisture > 0) plot.moisture = Math.max(0, plot.moisture - dt / 24);
    if (plot.crop && plot.growth < 1) {
      const wetBoost = plot.moisture > 0.25 ? 1.8 : 0.7;
      const crop = CROPS[plot.crop];
      plot.growth = Math.min(1, plot.growth + (dt * season.growth * wetBoost) / crop.growSeconds);
    }
    if (plot.pest) {
      plot.pestTimer -= dt;
      if (plot.pestTimer <= 0) {
        plot.pest = null;
        world.pestEaten += 1;
        if (plot.crop) {
          if (plot.growth < 0.55) {
            plot.crop = null;
            plot.growth = 0;
            toast(world, 'Ulat memakan tanaman sampai habis!');
          } else {
            plot.growth = Math.max(0, plot.growth - 0.35);
            toast(world, 'Ulat menggigit tanaman — tahap tumbuhnya mundur!');
          }
        }
      }
    }
  }

  world.pestTimer -= dt;
  if (world.pestTimer <= 0) {
    world.pestTimer = rangeRandom(world.rng, PEST_MIN_DELAY, PEST_MAX_DELAY);
    spawnPest(world, sounds);
  }
}

// Nilai panen yang akan didapat sekarang (untuk tampilan di kartu benih).
export function previewValue(world, cropId) {
  const crop = CROPS[cropId];
  const season = seasonOf(world);
  let value = Math.round(crop.harvestValue * season.value);
  if (crop.favoriteSeason === season.id) value = Math.round(value * 1.5);
  return value;
}

export function totalHarvestCount(world) {
  return CROP_ORDER.reduce((sum, id) => sum + (world.harvest[id] ?? 0), 0);
}
