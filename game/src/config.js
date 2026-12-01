// Taman Embun — Kebun 4 Musim: semua angka penyeimbang dan palet musim.
// Satu tempat untuk harga benih, waktu tumbuh, nilai panen, dan warna tiap musim,
// supaya penyeimbang game bisa diubah tanpa menyentuh logika di world.js.

export const VIEW_W = 1280;
export const VIEW_H = 480;

// Satu musim = 60 detik nyata, satu musim = 15 hari, satu tahun = 4 musim.
export const SEASON_SECONDS = 60;
export const DAYS_PER_SEASON = 15;
export const SEASONS_PER_YEAR = 4;
export const DAY_SECONDS = SEASON_SECONDS / DAYS_PER_SEASON;

// Air: penyiram menampung 10 unit, sekali siram memakai 1 unit.
export const CAN_CAPACITY = 10;
export const WATER_PER_WATERING = 1;

// Hama ulat: muncul acak tiap 18-30 detik, merusak tanaman bila dibiarkan 12 detik.
export const PEST_MIN_DELAY = 18;
export const PEST_MAX_DELAY = 30;
export const PEST_EAT_SECONDS = 12;
export const PEST_SHOO_SCORE = 5;

// Tanaman tumbuh 4 tahap: benih -> tunas -> tumbuh -> siap panen.
// growSeconds = waktu dari tanam sampai siap bila tanah selalu lembap.
export const CROPS = {
  tomat: {
    id: 'tomat', name: 'Tomat', short: 'Tomat', seedPrice: 5, harvestValue: 12, growSeconds: 34,
    favoriteSeason: 'panas', color: '#e23b2e', leaf: '#2f8f3a', blurb: 'Suka musim Panas',
  },
  wortel: {
    id: 'wortel', name: 'Wortel', short: 'Wortel', seedPrice: 3, harvestValue: 8, growSeconds: 22,
    favoriteSeason: 'dingin', color: '#ff7f1f', leaf: '#3aa655', blurb: 'Suka musim Dingin',
  },
  labu: {
    id: 'labu', name: 'Labu', short: 'Labu', seedPrice: 8, harvestValue: 20, growSeconds: 52,
    favoriteSeason: 'gugur', color: '#ff9d00', leaf: '#2e7d32', blurb: 'Suka musim Gugur',
  },
  bunga: {
    id: 'bunga', name: 'Bunga Matahari', short: 'Bunga', seedPrice: 6, harvestValue: 15, growSeconds: 44,
    favoriteSeason: 'semi', color: '#ffd21f', leaf: '#2f8f3a', blurb: 'Suka musim Semi',
  },
};
export const CROP_ORDER = ['tomat', 'wortel', 'labu', 'bunga'];

// Tiap musim mengubah kecepatan tumbuh dan nilai panen.
export const SEASONS = [
  { id: 'semi', name: 'Semi', growth: 1.25, value: 1.0, sky: '#b7e6c2', grass: '#79c94f', soil: '#8a5a33', accent: '#ff8fb3' },
  { id: 'panas', name: 'Panas', growth: 1.0, value: 1.3, sky: '#ffe9a3', grass: '#5da93c', soil: '#9c6b3a', accent: '#ffcf3d' },
  { id: 'gugur', name: 'Gugur', growth: 0.9, value: 1.1, sky: '#ffd9a0', grass: '#c98f3d', soil: '#7d5230', accent: '#ff7f1f' },
  { id: 'dingin', name: 'Dingin', growth: 0.6, value: 0.8, sky: '#dfe9f5', grass: '#9fb08f', soil: '#6b4a2f', accent: '#7fb3e8' },
];

// Tata letak layar 1280x480.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 54 },
  leftPanel: { x: 8, y: 62, w: 168, h: 336 },
  rightPanel: { x: 1104, y: 62, w: 168, h: 336 },
  garden: { x: 188, y: 62, w: 908, h: 336 },
  bottomBar: { x: 0, y: 406, w: 1280, h: 74 },
  cols: 6,
  rows: 4,
  plotGap: 8,
};

// Posisi sumur (pojok kanan atas kebun, di luar petak) dihitung dari garden.
export function wellRect() {
  const g = LAYOUT.garden;
  return { x: g.x + g.w - 66, y: g.y + 4, w: 60, h: 60, cx: g.x + g.w - 36, cy: g.y + 34, r: 28 };
}

// Petak ke-i (0..23) -> persegi di layar.
export function plotRect(index) {
  const g = LAYOUT.garden;
  const col = index % LAYOUT.cols;
  const row = Math.floor(index / LAYOUT.cols);
  const plotW = (g.w - 78 - (LAYOUT.cols - 1) * LAYOUT.plotGap) / LAYOUT.cols;
  const plotH = (g.h - (LAYOUT.rows - 1) * LAYOUT.plotGap) / LAYOUT.rows;
  return {
    x: g.x + 4 + col * (plotW + LAYOUT.plotGap),
    y: g.y + 4 + row * (plotH + LAYOUT.plotGap),
    w: plotW,
    h: plotH,
  };
}
